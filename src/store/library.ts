/**
 * Kütüphane mağazası: parçalar, klasörler, çalma listeleri,
 * favoriler ve son çalınanlar.
 * Her şey localStorage'a yazılır (IndexedDB: kapaklar + klasör tutamaçları).
 * İnternete hiçbir veri gönderilmez.
 */
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { useMemo } from "react";
import type { AlbumGroup, MusicFolder, Playlist, Track } from "../types";
import { uid } from "../lib/utils";
import { folderIdFromName } from "../lib/files";
import { idb } from "../lib/idb";
import { evictCover } from "../lib/covers";

export type FolderStatus = "ready" | "needs-permission" | "missing";

export interface RecentEntry {
  trackId: string;
  at: number;
}

interface ScanProgressState {
  done: number;
  total: number;
  name: string;
}

interface LibraryState {
  // ---- Kalıcı veriler ----
  tracks: Track[];
  folders: MusicFolder[];
  playlists: Playlist[];
  favorites: string[];
  recent: RecentEntry[];
  // ---- Yalnızca oturum içi durum ----
  folderStatus: Record<string, FolderStatus>;
  scanProgress: ScanProgressState | null;

  // ---- Eylemler ----
  upsertScan: (folderName: string, scanned: Track[]) => void;
  removeFolder: (folderId: string) => void;
  setFolderStatus: (folderId: string, status: FolderStatus) => void;
  setScanProgress: (p: ScanProgressState | null) => void;
  setTrackDuration: (trackId: string, duration: number) => void;

  createPlaylist: (name: string) => string;
  renamePlaylist: (id: string, name: string) => void;
  deletePlaylist: (id: string) => void;
  addToPlaylist: (id: string, trackIds: string[]) => void;
  removeTrackAt: (id: string, index: number) => void;
  moveTrack: (id: string, from: number, to: number) => void;

  toggleFavorite: (trackId: string) => void;
  pushRecent: (trackId: string) => void;
}

/** Kaybolan parça kimliklarını tüm listelerden arındırır */
function pruneOrphans(
  removedIds: Set<string>,
  playlists: Playlist[],
  favorites: string[],
  recent: RecentEntry[]
) {
  if (!removedIds.size) return { playlists, favorites, recent };
  return {
    playlists: playlists.map((p) => ({
      ...p,
      trackIds: p.trackIds.filter((id) => !removedIds.has(id)),
    })),
    favorites: favorites.filter((id) => !removedIds.has(id)),
    recent: recent.filter((r) => !removedIds.has(r.trackId)),
  };
}

export const useLibraryStore = create<LibraryState>()(
  persist(
    (set, get) => ({
      tracks: [],
      folders: [],
      playlists: [],
      favorites: [],
      recent: [],
      folderStatus: {},
      scanProgress: null,

      upsertScan: (folderName, scanned) => {
        const folderId = folderIdFromName(folderName);
        const state = get();
        const oldOfFolder = state.tracks.filter((t) => t.folderId === folderId);
        const newIds = new Set(scanned.map((t) => t.id));
        const removed = new Set(
          oldOfFolder.filter((t) => !newIds.has(t.id)).map((t) => t.id)
        );
        removed.forEach(evictCover);

        const pruned = pruneOrphans(removed, state.playlists, state.favorites, state.recent);
        const existingFolder = state.folders.find((f) => f.id === folderId);
        const folder: MusicFolder = {
          id: folderId,
          name: folderName,
          trackCount: scanned.length,
          addedAt: existingFolder?.addedAt ?? Date.now(),
        };

        set({
          tracks: [...state.tracks.filter((t) => t.folderId !== folderId), ...scanned],
          folders: [...state.folders.filter((f) => f.id !== folderId), folder],
          folderStatus: { ...state.folderStatus, [folderId]: "ready" },
          ...pruned,
        });
      },

      removeFolder: (folderId) => {
        const state = get();
        const removed = new Set(state.tracks.filter((t) => t.folderId === folderId).map((t) => t.id));
        removed.forEach(evictCover);
        const pruned = pruneOrphans(removed, state.playlists, state.favorites, state.recent);
        set({
          tracks: state.tracks.filter((t) => t.folderId !== folderId),
          folders: state.folders.filter((f) => f.id !== folderId),
          folderStatus: { ...state.folderStatus, [folderId]: "missing" },
          ...pruned,
        });
        void idb.deleteHandle(folderId).catch(() => undefined);
      },

      setFolderStatus: (folderId, status) =>
        set((s) => ({ folderStatus: { ...s.folderStatus, [folderId]: status } })),

      setScanProgress: (p) => set({ scanProgress: p }),

      setTrackDuration: (trackId, duration) =>
        set((s) => ({
          tracks: s.tracks.map((t) => (t.id === trackId ? { ...t, duration } : t)),
        })),

      createPlaylist: (name) => {
        const id = uid("pl");
        set((s) => ({
          playlists: [
            ...s.playlists,
            { id, name: name.trim() || "Yeni Çalma Listesi", trackIds: [], createdAt: Date.now(), updatedAt: Date.now() },
          ],
        }));
        return id;
      },

      renamePlaylist: (id, name) =>
        set((s) => ({
          playlists: s.playlists.map((p) =>
            p.id === id ? { ...p, name: name.trim() || p.name, updatedAt: Date.now() } : p
          ),
        })),

      deletePlaylist: (id) =>
        set((s) => ({ playlists: s.playlists.filter((p) => p.id !== id) })),

      addToPlaylist: (id, trackIds) =>
        set((s) => ({
          playlists: s.playlists.map((p) => {
            if (p.id !== id) return p;
            const have = new Set(p.trackIds);
            const fresh = trackIds.filter((t) => !have.has(t));
            return { ...p, trackIds: [...p.trackIds, ...fresh], updatedAt: Date.now() };
          }),
        })),

      removeTrackAt: (id, index) =>
        set((s) => ({
          playlists: s.playlists.map((p) =>
            p.id === id
              ? { ...p, trackIds: p.trackIds.filter((_, i) => i !== index), updatedAt: Date.now() }
              : p
          ),
        })),

      moveTrack: (id, from, to) =>
        set((s) => ({
          playlists: s.playlists.map((p) => {
            if (p.id !== id) return p;
            const arr = p.trackIds.slice();
            const [item] = arr.splice(from, 1);
            arr.splice(to, 0, item);
            return { ...p, trackIds: arr, updatedAt: Date.now() };
          }),
        })),

      toggleFavorite: (trackId) =>
        set((s) => ({
          favorites: s.favorites.includes(trackId)
            ? s.favorites.filter((f) => f !== trackId)
            : [trackId, ...s.favorites],
        })),

      pushRecent: (trackId) =>
        set((s) => ({
          recent: [
            { trackId, at: Date.now() },
            ...s.recent.filter((r) => r.trackId !== trackId),
          ].slice(0, 120),
        })),
    }),
    {
      name: "tini.library.v1",
      storage: createJSONStorage(() => localStorage),
      // Oturum-içi alanları diske yazma
      partialize: (s) => ({
        tracks: s.tracks,
        folders: s.folders,
        playlists: s.playlists,
        favorites: s.favorites,
        recent: s.recent,
      }),
      version: 1,
    }
  )
);

/** parça kimliği -> Track haritası (derlenmiş, memoize) */
export function useTrackMap(): Map<string, Track> {
  const tracks = useLibraryStore((s) => s.tracks);
  return useMemo(() => new Map(tracks.map((t) => [t.id, t])), [tracks]);
}

/** Albüm grupları (Albüm|Sanatçı anahtarı ile) */
export function useAlbums(): AlbumGroup[] {
  const tracks = useLibraryStore((s) => s.tracks);
  return useMemo(() => {
    const groups = new Map<string, AlbumGroup>();
    for (const t of tracks) {
      const key = `${t.album}||${t.artist}`;
      let g = groups.get(key);
      if (!g) {
        g = { key, name: t.album, artist: t.artist, coverTrackId: undefined, trackIds: [], yearlessDuration: 0 };
        groups.set(key, g);
      }
      g.trackIds.push(t.id);
      g.yearlessDuration += t.duration;
      if (!g.coverTrackId && t.hasCover) g.coverTrackId = t.id;
    }
    return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name, "tr"));
  }, [tracks]);
}

/** Sanatçı adlarının alfabetik listesi */
export function useArtists(): string[] {
  const tracks = useLibraryStore((s) => s.tracks);
  return useMemo(
    () => [...new Set(tracks.map((t) => t.artist))].sort((a, b) => a.localeCompare(b, "tr")),
    [tracks]
  );
}
