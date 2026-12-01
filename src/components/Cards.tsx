/**
 * İçerik kartları: parça kartı ve albüm kartı.
 * Kart üzerine gelindiğinde sağ altta yeşil oynat düğmesi belirir.
 */
import type { AlbumGroup, PlayContext } from "../types";
import { useTrackMap } from "../store/library";
import { usePlayerStore } from "../store/player";
import { useUiStore } from "../store/ui";
import { CoverArt } from "./CoverArt";
import { PlayFab } from "./ui";

/** Bölüm başlığı */
export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-[15px] font-bold tracking-tight text-fog">{title}</h2>
      {children}
    </section>
  );
}

/** Kare kapaklı parça kartı (son çalınanlar / arama sonuçları) */
export function TrackCard({
  trackId,
  playList,
}: {
  trackId: string;
  /** Kart oynatıldığında kuyruk olacak liste (yoksa tek parça) */
  playList?: string[];
}) {
  const trackMap = useTrackMap();
  const track = trackMap.get(trackId);
  if (!track) return null;

  const play = () => {
    const ids = playList ?? [trackId];
    usePlayerStore.getState().playIds(ids, Math.max(0, ids.indexOf(trackId)), {
      kind: "queue",
    } satisfies PlayContext);
  };

  return (
    <div className="group flex flex-col gap-2.5 rounded-xl bg-elev/40 p-3 transition-colors hover:bg-hover">
      <div className="relative">
        <CoverArt track={track} className="aspect-square w-full rounded-lg shadow-md shadow-black/30" />
        <PlayFab
          onClick={play}
          size={38}
          className="absolute bottom-2 right-2 translate-y-1.5 opacity-0 transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100"
        />
      </div>
      <div className="min-w-0">
        <div className="truncate text-[13px] font-semibold text-fog" title={track.title}>
          {track.title}
        </div>
        <div className="truncate text-[11.5px] text-mist" title={track.artist}>
          {track.artist}
        </div>
      </div>
    </div>
  );
}

/** Albüm kartı — tık → albüm görünümü, düğme → albümü çal */
export function AlbumCard({ album }: { album: AlbumGroup }) {
  const trackMap = useTrackMap();
  const navigate = useUiStore((s) => s.navigate);

  const coverTrack = trackMap.get(album.coverTrackId ?? album.trackIds[0]);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => navigate({ kind: "album", albumKey: album.key })}
      onKeyDown={(e) => e.key === "Enter" && navigate({ kind: "album", albumKey: album.key })}
      className="group flex cursor-pointer flex-col gap-2.5 rounded-xl bg-elev/40 p-3 transition-colors hover:bg-hover"
    >
      <div className="relative">
        <CoverArt
          track={coverTrack}
          className="aspect-square w-full rounded-lg shadow-md shadow-black/30"
        />
        <PlayFab
          onClick={(e) => {
            e.stopPropagation();
            usePlayerStore.getState().playIds(album.trackIds, 0, {
              kind: "album",
              id: album.key,
            });
          }}
          size={38}
          className="absolute bottom-2 right-2 translate-y-1.5 opacity-0 transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100"
        />
      </div>
      <div className="min-w-0">
        <div className="truncate text-[13px] font-semibold text-fog" title={album.name}>
          {album.name}
        </div>
        <div className="truncate text-[11.5px] text-mist" title={album.artist}>
          {album.artist}
        </div>
      </div>
    </div>
  );
}
