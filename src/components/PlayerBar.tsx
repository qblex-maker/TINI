/**
 * Aşaky oýnadyjy zolagy: aýdym maglumaty + dolandyryşlar + öňe-ýza + ses.
 * Öňe-ýza zolak requestAnimationFrame bilen engine'den okalýar;
 * mağaza diňe 4hz-de täzelenýär (süýşgiç 60fps akar).
 */
import { useEffect, useState } from "react";
import {
  Heart,
  ListMusic,
  Music,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume1,
  Volume2,
  VolumeX,
} from "lucide-react";
import { engine } from "../audio/engine";
import { useLibraryStore, useTrackMap } from "../store/library";
import { usePlayerStore } from "../store/player";
import { useUiStore } from "../store/ui";
import { CoverArt } from "./CoverArt";
import { IconBtn, Slider } from "./ui";
import { cx, formatTime } from "../lib/utils";
import { useT } from "../lib/i18n";
import type { Track } from "../types";

/** Öňe-ýza süýşürgüç + wagt görkezijileri (60fps akar) */
export function SeekRow({ track }: { track?: Track }) {
  const t = useT();
  const [pos, setPos] = useState(0);
  const [dur, setDur] = useState(0);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      if (track && engine.loadedTrackId === track.id) {
        setPos(engine.position);
        setDur(engine.duration || track.duration || 0);
      } else {
        setPos(usePlayerStore.getState().position || 0);
        setDur(track?.duration ?? 0);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [track?.id, track?.duration]);

  return (
    <div className="flex w-full items-center gap-2">
      <span className="tnum w-9 text-right text-[11px] text-dust">{formatTime(pos)}</span>
      <Slider
        ariaLabel={t("player.seek")}
        value={Math.min(pos, dur || 0)}
        max={Math.max(dur, 0.01)}
        onChange={(v) => track && usePlayerStore.getState().seekTo(v)}
        className={cx("flex-1", !track && "pointer-events-none opacity-40")}
      />
      <span className="tnum w-9 text-[11px] text-dust">{formatTime(dur)}</span>
    </div>
  );
}

/** Ses dolandyryşy: nyşan + ýuka süýşürgüç */
export function VolumeRow() {
  const t = useT();
  const volume = usePlayerStore((s) => s.volume);
  const muted = usePlayerStore((s) => s.muted);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const toggleMute = usePlayerStore((s) => s.toggleMute);

  const effective = muted ? 0 : volume;
  const Icon = effective === 0 ? VolumeX : effective < 0.5 ? Volume1 : Volume2;

  return (
    <div className="flex items-center gap-1">
      <IconBtn title={muted ? t("player.unmute") : t("player.mute")} onClick={toggleMute} active={muted}>
        <Icon size={17} />
      </IconBtn>
      <Slider ariaLabel={t("player.volume")} value={effective} max={1} onChange={setVolume} className="w-24" />
    </div>
  );
}

export function PlayerBar() {
  const t = useT();
  const trackMap = useTrackMap();
  const queue = usePlayerStore((s) => s.queue);
  const queueIndex = usePlayerStore((s) => s.queueIndex);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const repeat = usePlayerStore((s) => s.repeat);
  const shuffle = usePlayerStore((s) => s.shuffle);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const next = usePlayerStore((s) => s.next);
  const prev = usePlayerStore((s) => s.prev);
  const cycleRepeat = usePlayerStore((s) => s.cycleRepeat);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const queueOpen = useUiStore((s) => s.queueOpen);
  const toggleQueue = useUiStore((s) => s.toggleQueue);
  const navigate = useUiStore((s) => s.navigate);
  const favorites = useLibraryStore((s) => s.favorites);
  const toggleFavorite = useLibraryStore((s) => s.toggleFavorite);

  const track = queueIndex >= 0 ? trackMap.get(queue[queueIndex]) : undefined;
  const isFav = track ? favorites.includes(track.id) : false;

  const repeatTitle =
    repeat === "off" ? t("player.repOff") : repeat === "all" ? t("player.repAll") : t("player.repOne");

  return (
    <footer className="flex h-[84px] shrink-0 items-center gap-4 rounded-2xl bg-panel px-4">
      {/* Çep: aýdym maglumaty */}
      <div className="flex w-[30%] min-w-0 items-center gap-3">
        {track ? (
          <>
            <CoverArt track={track} className="h-14 w-14 rounded-lg shadow-md shadow-black/20" />
            <div className="min-w-0">
              <button
                type="button"
                onClick={() => navigate({ kind: "album", albumKey: `${track.album}||${track.artist}` })}
                className="block max-w-full truncate text-left text-[13.5px] font-semibold text-fog hover:underline"
              >
                {track.title}
              </button>
              <button
                type="button"
                onClick={() => navigate({ kind: "artist", artistName: track.artist })}
                className="block max-w-full truncate text-left text-[12px] text-mist hover:text-fog hover:underline"
              >
                {track.artist}
              </button>
            </div>
            <IconBtn
              title={isFav ? t("menu.unlike") : t("menu.like")}
              onClick={() => toggleFavorite(track.id)}
              className={cx(isFav && "text-accent hover:text-accent")}
            >
              <Heart size={15} fill={isFav ? "currentColor" : "none"} />
            </IconBtn>
          </>
        ) : (
          <div className="flex items-center gap-3 opacity-40">
            <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-elev">
              <Music size={20} className="text-dust" strokeWidth={1.5} />
            </div>
            <div className="text-[12.5px] text-dust">{t("player.hint")}</div>
          </div>
        )}
      </div>

      {/* Orta: dolandyryşlar + öňe-ýza */}
      <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
        <div className="flex items-center gap-1">
          <div className="relative">
            <IconBtn
              title={shuffle ? t("player.shufOn") : t("player.shufOff")}
              onClick={toggleShuffle}
              active={shuffle}
            >
              <Shuffle size={16} />
            </IconBtn>
            {shuffle && (
              <span className="absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-accent" />
            )}
          </div>
          <IconBtn title={t("player.prev")} onClick={() => prev(true)} disabled={!track}>
            <SkipBack size={17} fill="currentColor" />
          </IconBtn>
          <button
            type="button"
            aria-label={isPlaying ? t("act.pause") : t("act.play")}
            title={isPlaying ? t("act.pause") : t("act.play")}
            disabled={!track}
            onClick={togglePlay}
            className={cx(
              "mx-1.5 flex h-9 w-9 items-center justify-center rounded-full bg-fog text-ink shadow-md",
              "transition-colors duration-150 hover:bg-fog/85",
              "disabled:pointer-events-none disabled:opacity-30"
            )}
          >
            {isPlaying ? (
              <Pause size={17} fill="currentColor" />
            ) : (
              <Play size={17} fill="currentColor" className="translate-x-[1px]" />
            )}
          </button>
          <IconBtn title={t("player.next")} onClick={() => next(true)} disabled={!track}>
            <SkipForward size={17} fill="currentColor" />
          </IconBtn>
          <div className="relative">
            <IconBtn title={repeatTitle} onClick={cycleRepeat} active={repeat !== "off"}>
              {repeat === "one" ? <Repeat1 size={16} /> : <Repeat size={16} />}
            </IconBtn>
            {repeat !== "off" && (
              <span className="absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-accent" />
            )}
          </div>
        </div>
        <div className="w-full max-w-[540px] px-2">
          <SeekRow track={track} />
        </div>
      </div>

      {/* Sag: nobat + ses */}
      <div className="flex w-[30%] items-center justify-end gap-1">
        <IconBtn
          title={queueOpen ? t("player.hideQ") : t("player.showQ")}
          onClick={toggleQueue}
          active={queueOpen}
        >
          <ListMusic size={17} />
        </IconBtn>
        <VolumeRow />
      </div>
    </footer>
  );
}
