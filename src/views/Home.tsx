/**
 * Baş sahypa: salam, çalt elýeterlik (soňky diňlenenler),
 * halanlar we albom witrini. Kitaphana boş bolsa çakylyk ekran.
 */
import { useMemo } from "react";
import { FolderPlus, Music, ShieldCheck } from "lucide-react";
import { useAlbums, useLibraryStore, useTrackMap } from "../store/library";
import { addFilesFlow, addFolderFlow } from "../lib/libraryActions";
import { AlbumCard, Section, TrackCard } from "../components/Cards";
import { usePlayerStore } from "../store/player";
import { CoverArt } from "../components/CoverArt";
import { PlayFab } from "../components/ui";
import { TiniLogo } from "../components/Logo";
import { useDeviceInside, useT } from "../lib/i18n";
import type { MsgKey } from "../lib/i18n-dict";

/** Sagada görä salam */
function greetingKey(): MsgKey {
  const h = new Date().getHours();
  if (h < 6) return "home.night";
  if (h < 12) return "home.morning";
  if (h < 18) return "home.day";
  return "home.evening";
}

/** Boş kitaphana üçin giriş ekrany */
function EmptyLibrary() {
  const t = useT();
  const deviceInside = useDeviceInside();
  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 px-8 py-16 text-center">
      <div className="relative">
        <div className="absolute inset-0 -z-10 rounded-full bg-accent/10 blur-3xl" />
        <TiniLogo className="h-24 w-24 rounded-3xl" title="TINI" />
      </div>
      <div className="max-w-md">
        <h1 className="text-[26px] font-extrabold tracking-tight">{t("home.emptyTitle", { deviceInside })}</h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-mist">{t("home.emptySub", { deviceInside })}</p>
      </div>
      <button
        type="button"
        onClick={() => void addFolderFlow()}
        className="flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-[14px] font-bold text-ink shadow-lg shadow-black/20 transition-[filter] hover:brightness-110"
      >
        <FolderPlus size={17} />
        {t("home.emptyCta")}
      </button>
      {/* Telefonda klassyk papka saýlawy işlemeýär — göni faýl saýlawy */}
      <button
        type="button"
        onClick={() => void addFilesFlow()}
        className="flex items-center gap-2 rounded-full border border-line bg-elev/60 px-5 py-2.5 text-[13px] font-semibold text-mist transition-colors hover:border-accent/50 hover:text-accent"
      >
        <Music size={16} />
        {t("m.addFiles")}
      </button>
      <p className="text-[11.5px] text-dust">{t("home.formats")}</p>
      <p className="flex items-center gap-1.5 text-[11.5px] text-dust">
        <ShieldCheck size={13} className="text-accent/80" />
        {t("home.privacy")}
      </p>
    </div>
  );
}

/** Çalt elýeterlik kartoçkasy (kompakt, gösleýyn) */
function QuickCard({ trackId, playList }: { trackId: string; playList: string[] }) {
  const trackMap = useTrackMap();
  const track = trackMap.get(trackId);
  if (!track) return null;
  return (
    <div className="group relative flex items-center gap-3 overflow-hidden rounded-lg bg-elev/50 pr-3 transition-colors hover:bg-hover">
      <CoverArt track={track} className="h-12 w-12 shrink-0" />
      <div className="min-w-0 flex-1 py-2">
        <div className="truncate text-[13px] font-semibold">{track.title}</div>
        <div className="truncate text-[11px] text-mist">{track.artist}</div>
      </div>
      <PlayFab
        size={34}
        onClick={() =>
          usePlayerStore
            .getState()
            .playIds(playList, Math.max(0, playList.indexOf(trackId)), { kind: "queue" })
        }
        className="opacity-0 transition-opacity group-hover:opacity-100"
      />
    </div>
  );
}

export function HomeView() {
  const t = useT();
  const tracks = useLibraryStore((s) => s.tracks);
  const recent = useLibraryStore((s) => s.recent);
  const favorites = useLibraryStore((s) => s.favorites);
  const albums = useAlbums();

  const recentIds = useMemo(() => {
    const seen = new Set<string>();
    const ids: string[] = [];
    for (const r of recent) {
      if (seen.has(r.trackId)) continue;
      seen.add(r.trackId);
      ids.push(r.trackId);
    }
    return ids;
  }, [recent]);

  const quick = recentIds.slice(0, 6);
  const favSlice = favorites.slice(0, 8);
  const albumSlice = albums.slice(0, 10);

  if (!tracks.length) return <EmptyLibrary />;

  return (
    <div className="animate-fade-up space-y-9 px-6 pb-10 pt-6">
      <h1 className="text-[24px] font-extrabold tracking-tight">{t(greetingKey())}</h1>

      {quick.length > 0 && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {quick.map((id) => (
            <QuickCard key={id} trackId={id} playList={recentIds} />
          ))}
        </div>
      )}

      {favSlice.length > 0 && (
        <Section title={t("home.liked")}>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(148px,1fr))] gap-2.5">
            {favSlice.map((id) => (
              <TrackCard key={id} trackId={id} playList={favorites} />
            ))}
          </div>
        </Section>
      )}

      {recentIds.length > 0 && (
        <Section title={t("home.recent")}>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(148px,1fr))] gap-2.5">
            {recentIds.slice(0, 8).map((id) => (
              <TrackCard key={id} trackId={id} playList={recentIds} />
            ))}
          </div>
        </Section>
      )}

      {albumSlice.length > 0 && (
        <Section title={t("home.albums")}>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(148px,1fr))] gap-2.5">
            {albumSlice.map((a) => (
              <AlbumCard key={a.key} album={a} />
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}
