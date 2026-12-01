/**
 * Telefon görnüşiniň esasy bölekleri:
 *  - BottomNav       : aşaky 4 sekme (Baş sahypa / Gözleg / Kitaphana / Sazlamalar)
 *  - MiniPlayer      : aşaky kiçi oýnadyjy (Şimdi çalýar sahypasyny açýar)
 *  - NowPlayingSheet : doly ekran oýnadyjy (ululyk, süýşürgüç, ses, tertip)
 *  - MobileDrawer    : çepden süýşüp gelýän doly menü (Sidebar gaýtadan ulanylýar)
 *
 * Duwme ölçegleri 40–44px — barmak bilen basmak üçin amatly.
 * Ähli sahypalar ýerli; hiç hili tor baglanyşygy ýok.
 */
import { motion } from "framer-motion";
import {
  ChevronDown,
  Heart,
  Home,
  LibraryBig,
  ListMusic,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Search,
  Settings,
  Shuffle,
  SkipBack,
  SkipForward,
  X,
} from "lucide-react";
import { useLibraryStore, useTrackMap } from "../store/library";
import { usePlayerStore } from "../store/player";
import { useUiStore } from "../store/ui";
import { CoverArt } from "./CoverArt";
import { SeekRow, VolumeRow } from "./PlayerBar";
import { IconBtn, PlayFab } from "./ui";
import { Sidebar } from "./Sidebar";
import { TiniLogo } from "./Logo";
import { useT } from "../lib/i18n";
import { cx } from "../lib/utils";
import type { View } from "../types";

/* ------------------------------------------------------------------ */
/* Aşaky nawigasiýa                                                    */
/* ------------------------------------------------------------------ */

export function BottomNav() {
  const t = useT();
  const view = useUiStore((s) => s.view);
  const navigate = useUiStore((s) => s.navigate);

  const items: Array<{ kind: View["kind"]; icon: React.ReactNode; label: string; view: View }> = [
    { kind: "home", icon: <Home size={20} />, label: t("nav.home"), view: { kind: "home" } },
    { kind: "search", icon: <Search size={20} />, label: t("nav.search"), view: { kind: "search" } },
    {
      kind: "library",
      icon: <LibraryBig size={20} />,
      label: t("nav.library"),
      view: { kind: "library", tab: "songs" },
    },
    {
      kind: "settings",
      icon: <Settings size={20} />,
      label: t("nav.settings"),
      view: { kind: "settings" },
    },
  ];

  return (
    <nav
      className="flex shrink-0 items-stretch justify-around border-t border-line bg-panel"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {items.map((item) => {
        const active = view.kind === item.kind;
        return (
          <button
            key={item.kind}
            type="button"
            onClick={() => navigate(item.view)}
            className={cx(
              "flex min-h-[56px] min-w-0 flex-1 flex-col items-center justify-center gap-1 transition-colors",
              active ? "text-accent" : "text-dust hover:text-mist"
            )}
          >
            {item.icon}
            <span className="max-w-full truncate px-1 text-[10px] font-semibold">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

/* ------------------------------------------------------------------ */
/* Kiçi oýnadyjy                                                       */
/* ------------------------------------------------------------------ */

export function MiniPlayer({ onOpen }: { onOpen: () => void }) {
  const t = useT();
  const trackMap = useTrackMap();
  const queue = usePlayerStore((s) => s.queue);
  const queueIndex = usePlayerStore((s) => s.queueIndex);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const next = usePlayerStore((s) => s.next);
  const toggleQueue = useUiStore((s) => s.toggleQueue);
  const queueOpen = useUiStore((s) => s.queueOpen);

  const track = queueIndex >= 0 ? trackMap.get(queue[queueIndex]) : undefined;

  return (
    <div className="mx-2 mb-1 flex h-14 shrink-0 items-center gap-1 rounded-xl border border-line bg-elev/70 pl-2 pr-1.5">
      <button
        type="button"
        onClick={onOpen}
        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
      >
        {track ? (
          <CoverArt track={track} className="h-10 w-10 rounded-md" />
        ) : (
          <TiniLogo className="h-10 w-10 rounded-md" />
        )}
        <span className="min-w-0">
          <span className="block truncate text-[12.5px] font-semibold text-fog">
            {track ? track.title : "TINI"}
          </span>
          <span className="block truncate text-[11px] text-dust">
            {track ? track.artist : t("player.hint")}
          </span>
        </span>
      </button>
      <IconBtn title={t("m.queue")} onClick={toggleQueue} active={queueOpen}>
        <ListMusic size={17} />
      </IconBtn>
      <IconBtn
        title={isPlaying ? t("act.pause") : t("act.play")}
        disabled={!track}
        onClick={togglePlay}
        className="!p-2"
      >
        {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
      </IconBtn>
      <IconBtn title={t("player.next")} disabled={!track} onClick={() => next(true)}>
        <SkipForward size={17} fill="currentColor" />
      </IconBtn>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Doly ekran “Häzir çalýar”                                           */
/* ------------------------------------------------------------------ */

export function NowPlayingSheet({ onClose }: { onClose: () => void }) {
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
  const favorites = useLibraryStore((s) => s.favorites);
  const toggleFavorite = useLibraryStore((s) => s.toggleFavorite);
  const toggleQueue = useUiStore((s) => s.toggleQueue);

  const track = queueIndex >= 0 ? trackMap.get(queue[queueIndex]) : undefined;
  const isFav = track ? favorites.includes(track.id) : false;

  return (
    <motion.div
      initial={{ y: "100%" }}
      animate={{ y: 0 }}
      exit={{ y: "100%" }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-50 flex flex-col bg-panel"
      style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {/* Sözbaşy */}
      <div className="flex h-14 shrink-0 items-center justify-between px-3">
        <button
          type="button"
          aria-label={t("m.close")}
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-full text-mist transition-colors hover:bg-hover"
        >
          <ChevronDown size={22} />
        </button>
        <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-dust">
          {t("m.nowPlaying")}
        </span>
        <button
          type="button"
          aria-label={t("m.queue")}
          onClick={toggleQueue}
          className="flex h-10 w-10 items-center justify-center rounded-full text-mist transition-colors hover:bg-hover"
        >
          <ListMusic size={19} />
        </button>
      </div>

      {track ? (
        <div className="flex min-h-0 flex-1 flex-col justify-center gap-6 px-6 pb-4">
          {/* Uly gapak */}
          <CoverArt
            track={track}
            className="mx-auto aspect-square w-full max-w-[min(76vw,340px)] rounded-2xl shadow-2xl shadow-black/40"
            iconClassName="text-white/20"
          />

          {/* At + halan */}
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <div className="truncate text-[19px] font-bold tracking-tight">{track.title}</div>
              <div className="truncate text-[13px] text-mist">{track.artist}</div>
            </div>
            <IconBtn
              title={isFav ? t("menu.unlike") : t("menu.like")}
              onClick={() => toggleFavorite(track.id)}
              className={cx("!p-2", isFav && "text-accent hover:text-accent")}
            >
              <Heart size={21} fill={isFav ? "currentColor" : "none"} />
            </IconBtn>
          </div>

          {/* Öňe-ýza */}
          <SeekRow track={track} />

          {/* Dolandyryşlar */}
          <div className="flex items-center justify-between gap-1">
            <IconBtn
              title={shuffle ? t("player.shufOn") : t("player.shufOff")}
              onClick={toggleShuffle}
              active={shuffle}
              className="!p-2"
            >
              <Shuffle size={19} />
            </IconBtn>
            <IconBtn title={t("player.prev")} onClick={() => prev(true)} className="!p-2">
              <SkipBack size={23} fill="currentColor" />
            </IconBtn>
            <PlayFab
              size={62}
              playing={isPlaying}
              title={isPlaying ? t("act.pause") : t("act.play")}
              onClick={togglePlay}
            />
            <IconBtn title={t("player.next")} onClick={() => next(true)} className="!p-2">
              <SkipForward size={23} fill="currentColor" />
            </IconBtn>
            <IconBtn
              title={repeat === "one" ? t("player.repOne") : t("player.repAll")}
              onClick={cycleRepeat}
              active={repeat !== "off"}
              className="!p-2"
            >
              {repeat === "one" ? <Repeat1 size={19} /> : <Repeat size={19} />}
            </IconBtn>
          </div>

          {/* Ses */}
          <div className="flex justify-center">
            <div className="w-full max-w-[320px]">
              <VolumeRow />
            </div>
          </div>
          <p className="text-center text-[11px] text-dust">{t("m.mobileNote")}</p>
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
          <TiniLogo className="h-20 w-20 rounded-3xl" />
          <p className="text-[13px] text-dust">{t("player.hint")}</p>
        </div>
      )}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Çekmeje menü                                                        */
/* ------------------------------------------------------------------ */

export function MobileDrawer({ onClose }: { onClose: () => void }) {
  const t = useT();
  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.16 }}
        onClick={onClose}
        className="fixed inset-0 z-40 bg-black/60"
      />
      <motion.div
        initial={{ x: "-100%" }}
        animate={{ x: 0 }}
        exit={{ x: "-100%" }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="fixed inset-y-0 left-0 z-50 w-[86%] max-w-[330px] p-2"
        style={{ paddingTop: "max(env(safe-area-inset-top), 8px)" }}
      >
        <div className="relative h-full">
          <Sidebar fluid />
          <button
            type="button"
            aria-label={t("m.close")}
            onClick={onClose}
            className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-elev text-mist transition-colors hover:text-fog"
          >
            <X size={17} />
          </button>
        </div>
      </motion.div>
    </>
  );
}

/* Ähli sahypalar App-de AnimatePresence bilen dolandyrylýar */
