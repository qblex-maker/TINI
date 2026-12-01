/**
 * Sanaw görnüşi: gapak kollajy, at üýtgedip bolýan sözbaşy,
 * oýnat/garyşdyr/pos hereketleri we süýşürip tertipleýin tablisa.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { ListMusic, Pencil, Shuffle, Trash2 } from "lucide-react";
import { useLibraryStore, useTrackMap } from "../store/library";
import { usePlayerStore } from "../store/player";
import { useUiStore } from "../store/ui";
import { TrackList } from "../components/TrackList";
import { CoverArt } from "../components/CoverArt";
import { IconBtn, PlayFab } from "../components/ui";
import { localeCode, useT } from "../lib/i18n";
import { useSettingsStore } from "../store/settings";
import { cx, formatTime } from "../lib/utils";

/** Ilkinji 4 aýdymyň gapagyndan 2x2 kollaj; ýetenok bolsa ýeke gapak/nyşan */
function PlaylistCollage({ trackIds }: { trackIds: string[] }) {
  const trackMap = useTrackMap();
  const covers = trackIds
    .slice(0, 4)
    .map((id) => trackMap.get(id))
    .filter(Boolean);

  if (!covers.length) {
    return (
      <div className="flex h-32 w-32 shrink-0 items-center justify-center rounded-xl bg-elev shadow-lg ring-1 ring-line sm:h-40 sm:w-40">
        <ListMusic size={48} className="text-dust" strokeWidth={1.4} />
      </div>
    );
  }
  if (covers.length < 4) {
    return (
      <CoverArt
        track={covers[0]}
        className="h-32 w-32 shrink-0 rounded-xl shadow-lg ring-1 ring-line sm:h-40 sm:w-40"
      />
    );
  }
  return (
    <div className="grid h-32 w-32 shrink-0 grid-cols-2 grid-rows-2 overflow-hidden rounded-xl shadow-lg ring-1 ring-line sm:h-40 sm:w-40">
      {covers.map((c) => (
        <CoverArt key={c!.id} track={c} className="h-full w-full" />
      ))}
    </div>
  );
}

export function PlaylistView({ playlistId }: { playlistId: string }) {
  const t = useT();
  const lang = useSettingsStore((s) => s.language);
  const playlist = useLibraryStore((s) => s.playlists.find((p) => p.id === playlistId));
  const renamePlaylist = useLibraryStore((s) => s.renamePlaylist);
  const deletePlaylist = useLibraryStore((s) => s.deletePlaylist);
  const moveTrack = useLibraryStore((s) => s.moveTrack);
  const removeTrackAt = useLibraryStore((s) => s.removeTrackAt);
  const tracksAll = useLibraryStore((s) => s.tracks);
  const navigate = useUiStore((s) => s.navigate);
  const toast = useUiStore((s) => s.toast);

  const [editing, setEditing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  const totalDuration = useMemo(() => {
    if (!playlist) return 0;
    const map = new Map(tracksAll.map((x) => [x.id, x.duration]));
    return playlist.trackIds.reduce((sum, id) => sum + (map.get(id) ?? 0), 0);
  }, [playlist, tracksAll]);

  if (!playlist) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3">
        <p className="text-[13px] text-dust">{t("pl.notFound")}</p>
        <button
          type="button"
          onClick={() => navigate({ kind: "home" })}
          className="rounded-full bg-elev px-4 py-2 text-[12.5px] font-semibold text-mist transition-colors hover:text-fog"
        >
          {t("pl.backHome")}
        </button>
      </div>
    );
  }

  const playAll = (shuffle: boolean) => {
    if (!playlist.trackIds.length) return;
    const player = usePlayerStore.getState();
    if (shuffle !== player.shuffle) usePlayerStore.setState({ shuffle });
    player.playIds(playlist.trackIds, 0, { kind: "playlist", id: playlist.id });
  };

  const commitRename = () => {
    renamePlaylist(playlist.id, inputRef.current?.value ?? playlist.name);
    setEditing(false);
  };

  return (
    <div className="animate-fade-up pb-10">
      {/* Sözbaşy bloky */}
      <div className="flex flex-col items-start gap-4 bg-gradient-to-b from-elev/60 to-panel px-5 pb-6 pt-6 sm:flex-row sm:items-end sm:gap-6 sm:px-6 sm:pt-8">
        <PlaylistCollage trackIds={playlist.trackIds} />
        <div className="min-w-0 w-full pb-1 sm:w-auto">
          <div className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-dust">
            {t("pl.label")}
          </div>
          {editing ? (
            <input
              ref={inputRef}
              defaultValue={playlist.name}
              maxLength={60}
              onBlur={commitRename}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitRename();
                if (e.key === "Escape") setEditing(false);
              }}
              className="mt-1 w-full max-w-md rounded-lg border border-accent/40 bg-ink/60 px-3 py-1.5 text-[24px] font-extrabold tracking-tight outline-none"
            />
          ) : (
            <button
              type="button"
              onClick={() => setEditing(true)}
              title={t("pl.rename")}
              className="group mt-1 flex items-center gap-2 text-left"
            >
              <h1 className="truncate text-[23px] font-extrabold leading-tight tracking-tight sm:text-[30px]">
                {playlist.name}
              </h1>
              <Pencil
                size={16}
                className="shrink-0 text-dust opacity-0 transition-opacity group-hover:opacity-100"
              />
            </button>
          )}
          <div className="tnum mt-1.5 text-[12px] text-mist">
            {t("count.tracks", { count: playlist.trackIds.length })}
            {totalDuration > 0 && <> · {formatTime(totalDuration)}</>}
            {" · "}
            {t("pl.updated", { date: new Date(playlist.updatedAt).toLocaleDateString(localeCode(lang)) })}
          </div>
          <div className="mt-4 flex items-center gap-2">
            <PlayFab
              size={48}
              title={t("pl.play")}
              onClick={() => playAll(false)}
              className={cx(!playlist.trackIds.length && "pointer-events-none opacity-40")}
            />
            <IconBtn title={t("pl.shuffle")} onClick={() => playAll(true)}>
              <Shuffle size={18} />
            </IconBtn>
            <IconBtn
              title={t("pl.delete")}
              onClick={() => {
                deletePlaylist(playlist.id);
                toast(t("pl.deleted", { name: playlist.name }));
                navigate({ kind: "home" });
              }}
            >
              <Trash2 size={17} />
            </IconBtn>
          </div>
        </div>
      </div>

      {/* Aýdym tablisi */}
      <div className="px-3 pt-3">
        <TrackList
          trackIds={playlist.trackIds}
          context={{ kind: "playlist", id: playlist.id }}
          sortable
          onMove={(from, to) => moveTrack(playlist.id, from, to)}
          onRemoveAt={(i) => removeTrackAt(playlist.id, i)}
          emptyHint={t("pl.empty")}
        />
      </div>
    </div>
  );
}
