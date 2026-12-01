/**
 * Detal görnüşleri: Albom, Aýdymçy we Halan aýdymlar.
 * Üçesi hem şol bir sözbaşy + tablisa gurluşyny paýlaşýar.
 */
import { useMemo, type ReactNode } from "react";
import { Heart, MicVocal } from "lucide-react";
import { useAlbums, useLibraryStore, useTrackMap } from "../store/library";
import { usePlayerStore } from "../store/player";
import { CoverArt } from "../components/CoverArt";
import { TrackList } from "../components/TrackList";
import { PlayFab } from "../components/ui";
import { useT } from "../lib/i18n";
import { formatTime } from "../lib/utils";

/** Umumy detal sözbaşy */
function DetailHeader({
  art,
  kindLabel,
  title,
  meta,
  onPlay,
  canPlay,
}: {
  art: ReactNode;
  kindLabel: string;
  title: string;
  meta: string;
  onPlay: () => void;
  canPlay: boolean;
}) {
  const t = useT();
  return (
    <div className="flex flex-col items-start gap-4 bg-gradient-to-b from-elev/60 to-panel px-5 pb-6 pt-6 sm:flex-row sm:items-end sm:gap-6 sm:px-6 sm:pt-8">
      {art}
      <div className="min-w-0 w-full pb-1 sm:w-auto">
        <div className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-dust">
          {kindLabel}
        </div>
        <h1 className="mt-1 truncate text-[23px] font-extrabold leading-tight tracking-tight sm:text-[30px]">
          {title}
        </h1>
        <div className="tnum mt-1.5 text-[12px] text-mist">{meta}</div>
        <div className="mt-4">
          <PlayFab
            size={48}
            title={t("act.play")}
            onClick={onPlay}
            className={!canPlay ? "pointer-events-none opacity-40" : undefined}
          />
        </div>
      </div>
    </div>
  );
}

/** Albom detaly */
export function AlbumView({ albumKey }: { albumKey: string }) {
  const t = useT();
  const albums = useAlbums();
  const trackMap = useTrackMap();
  const album = albums.find((a) => a.key === albumKey);

  if (!album) {
    return (
      <div className="flex h-full items-center justify-center text-[13px] text-dust">
        {t("detail.albumMissing")}
      </div>
    );
  }

  const coverTrack = trackMap.get(album.coverTrackId ?? album.trackIds[0]);
  const total = album.yearlessDuration;

  return (
    <div className="animate-fade-up pb-10">
      <DetailHeader
        art={
          <CoverArt
            track={coverTrack}
            className="h-32 w-32 shrink-0 rounded-xl shadow-lg shadow-black/25 ring-1 ring-line sm:h-44 sm:w-44"
          />
        }
        kindLabel={t("view.album")}
        title={album.name}
        meta={`${album.artist} · ${t("count.tracks", { count: album.trackIds.length })}${
          total > 0 ? ` · ${formatTime(total)}` : ""
        }`}
        canPlay={album.trackIds.length > 0}
        onPlay={() =>
          usePlayerStore.getState().playIds(album.trackIds, 0, { kind: "album", id: album.key })
        }
      />
      <div className="px-3 pt-3">
        <TrackList
          trackIds={album.trackIds}
          context={{ kind: "album", id: album.key }}
          showAlbum={false}
        />
      </div>
    </div>
  );
}

/** Aýdymçy detaly */
export function ArtistView({ artistName }: { artistName: string }) {
  const t = useT();
  const tracks = useLibraryStore((s) => s.tracks);

  const ids = useMemo(
    () => tracks.filter((x) => x.artist === artistName).map((x) => x.id),
    [tracks, artistName]
  );

  if (!ids.length) {
    return (
      <div className="flex h-full items-center justify-center text-[13px] text-dust">
        {t("detail.artistMissing")}
      </div>
    );
  }

  return (
    <div className="animate-fade-up pb-10">
      <DetailHeader
        art={
          <div className="flex h-32 w-32 shrink-0 items-center justify-center rounded-full bg-elev shadow-lg ring-1 ring-line sm:h-44 sm:w-44">
            <MicVocal size={56} className="text-mist" strokeWidth={1.2} />
          </div>
        }
        kindLabel={t("view.artist")}
        title={artistName}
        meta={t("count.tracks", { count: ids.length })}
        canPlay
        onPlay={() => usePlayerStore.getState().playIds(ids, 0, { kind: "artist", id: artistName })}
      />
      <div className="px-3 pt-3">
        <TrackList trackIds={ids} context={{ kind: "artist", id: artistName }} />
      </div>
    </div>
  );
}

/** Halan aýdymlar (awto sanaw) */
export function FavoritesView() {
  const t = useT();
  const favorites = useLibraryStore((s) => s.favorites);
  const toggleFavorite = useLibraryStore((s) => s.toggleFavorite);

  return (
    <div className="animate-fade-up pb-10">
      <DetailHeader
        art={
          <div className="flex h-32 w-32 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 via-indigo-600 to-indigo-950 shadow-lg ring-1 ring-line sm:h-44 sm:w-44">
            <Heart size={56} fill="currentColor" className="text-white/90" strokeWidth={1} />
          </div>
        }
        kindLabel={t("fav.label")}
        title={t("view.favorites")}
        meta={t("count.tracks", { count: favorites.length })}
        canPlay={favorites.length > 0}
        onPlay={() => usePlayerStore.getState().playIds(favorites, 0, { kind: "favorites" })}
      />
      <div className="px-3 pt-3">
        <TrackList
          trackIds={favorites}
          context={{ kind: "favorites" }}
          onRemoveAt={(i) => toggleFavorite(favorites[i])}
          emptyHint={t("fav.empty")}
        />
      </div>
    </div>
  );
}
