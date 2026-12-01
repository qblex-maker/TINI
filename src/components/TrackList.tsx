/**
 * Aýdym sanawyndaky tablisa.
 * - Dessine oýnatma (goşa tyk / oýnat duwmesi)
 * - Halan, nobata goşmak, “…” menýusy (sanawa goşmak dahyl)
 * - Islege görä süýşürip tertiplemek (dnd-kit)
 * - Islege görä setirden pozmak
 */
import { useMemo, useState, type CSSProperties, type ReactNode, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import {
  DndContext,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowRightToLine,
  Clock3,
  Disc3,
  GripVertical,
  Heart,
  ListMusic,
  ListPlus,
  MicVocal,
  MoreHorizontal,
  Music,
  Pause,
  Play,
  X,
} from "lucide-react";
import type { PlayContext, Track } from "../types";
import { useLibraryStore, useTrackMap } from "../store/library";
import { usePlayerStore } from "../store/player";
import { useUiStore } from "../store/ui";
import { CoverArt } from "./CoverArt";
import { EqBars, IconBtn } from "./ui";
import { useT } from "../lib/i18n";
import { useIsMobile } from "../hooks/useMedia";
import { cx, formatTime } from "../lib/utils";

/* ------------------------------------------------------------------ */
/* Setir “…” menýusy (portal bilen gövde çykarylýar)                   */
/* ------------------------------------------------------------------ */

function MenuRow({
  icon,
  label,
  onClick,
  danger,
}: {
  icon?: ReactNode;
  label: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        "flex w-full items-center gap-2.5 px-3 py-2 text-left text-[12.5px] transition-colors",
        danger ? "text-red-400 hover:bg-hover" : "text-mist hover:bg-hover hover:text-fog"
      )}
    >
      {icon}
      <span className="truncate">{label}</span>
    </button>
  );
}

function TrackMenu({
  track,
  x,
  y,
  onClose,
}: {
  track: Track;
  x: number;
  y: number;
  onClose: () => void;
}) {
  const t = useT();
  const playlists = useLibraryStore((s) => s.playlists);
  const isFav = useLibraryStore((s) => s.favorites.includes(track.id));
  const toggleFavorite = useLibraryStore((s) => s.toggleFavorite);
  const addToPlaylist = useLibraryStore((s) => s.addToPlaylist);
  const navigate = useUiStore((s) => s.navigate);
  const toast = useUiStore((s) => s.toast);
  const player = usePlayerStore.getState;

  const MENU_H = 96 + Math.min(playlists.length, 4) * 32 + 96;
  const top = y + MENU_H > window.innerHeight - 12 ? Math.max(8, y - MENU_H) : y;
  const left = Math.max(8, Math.min(x, window.innerWidth - 240));

  return createPortal(
    <>
      {/* Daşary tyklanda ýapylýar */}
      <div
        className="fixed inset-0 z-40"
        onClick={onClose}
        onContextMenu={(e) => {
          e.preventDefault();
          onClose();
        }}
      />
      <div
        className="z-50 w-56 overflow-hidden rounded-xl border border-line bg-elev py-1 shadow-2xl shadow-black/40"
        style={{ position: "fixed", top, left }}
      >
        <MenuRow
          icon={<ArrowRightToLine size={14} />}
          label={t("menu.playNext")}
          onClick={() => {
            player().enqueueNext([track.id]);
            onClose();
          }}
        />
        <MenuRow
          icon={<ListPlus size={14} />}
          label={t("menu.queueEnd")}
          onClick={() => {
            player().enqueueLast([track.id]);
            onClose();
          }}
        />
        <MenuRow
          icon={<Heart size={14} fill={isFav ? "currentColor" : "none"} />}
          label={isFav ? t("menu.unlike") : t("menu.like")}
          onClick={() => {
            toggleFavorite(track.id);
            onClose();
          }}
        />
        <div className="mx-3 my-1 h-px bg-line" />
        <div className="px-3 pb-0.5 pt-1 text-[10px] font-bold uppercase tracking-[0.14em] text-dust">
          {t("menu.addToPl")}
        </div>
        <div className="max-h-32 overflow-y-auto">
          {playlists.length === 0 && (
            <div className="px-3 py-1.5 text-[12px] text-dust">{t("menu.noPl")}</div>
          )}
          {playlists.map((p) => (
            <MenuRow
              key={p.id}
              icon={<ListMusic size={14} className="text-dust" />}
              label={p.name}
              onClick={() => {
                addToPlaylist(p.id, [track.id]);
                toast(t("t.toPlaylist", { name: p.name }));
                onClose();
              }}
            />
          ))}
        </div>
        <div className="mx-3 my-1 h-px bg-line" />
        <MenuRow
          icon={<Disc3 size={14} />}
          label={t("menu.album")}
          onClick={() => {
            navigate({ kind: "album", albumKey: `${track.album}||${track.artist}` });
            onClose();
          }}
        />
        <MenuRow
          icon={<MicVocal size={14} />}
          label={t("menu.artist")}
          onClick={() => {
            navigate({ kind: "artist", artistName: track.artist });
            onClose();
          }}
        />
      </div>
    </>,
    document.body
  );
}

/* ------------------------------------------------------------------ */
/* Setir                                                               */
/* ------------------------------------------------------------------ */

interface RowProps {
  track: Track;
  index: number;
  gridCols: string;
  showAlbum: boolean;
  isCurrent: boolean;
  isPlaying: boolean;
  sortable?: boolean;
  onPlay: () => void;
  onMenu: (trackId: string, e: MouseEvent<HTMLElement>) => void;
  onRemoveAt?: (index: number) => void;
  dragRef?: (el: HTMLElement | null) => void;
  dragStyle?: CSSProperties;
  dragHandleProps?: Record<string, unknown>;
  isDragging?: boolean;
  /** Telefon üçin ýeke setirli, uly duwme ölçegli görnüş */
  compact?: boolean;
}

function TrackRow({
  track,
  index,
  gridCols,
  showAlbum,
  isCurrent,
  isPlaying,
  sortable,
  onPlay,
  onMenu,
  onRemoveAt,
  dragRef,
  dragStyle,
  dragHandleProps,
  isDragging,
  compact,
}: RowProps) {
  const t = useT();
  const isFav = useLibraryStore((s) => s.favorites.includes(track.id));
  const toggleFavorite = useLibraryStore((s) => s.toggleFavorite);
  const enqueueNext = usePlayerStore((s) => s.enqueueNext);
  const navigate = useUiStore((s) => s.navigate);

  /* ---- Telefon: ýeke setir, uly basylýan meýdan ---- */
  if (compact) {
    return (
      <div
        ref={dragRef as React.Ref<HTMLDivElement>}
        style={dragStyle}
        className={cx(
          "group flex items-center gap-2.5 rounded-xl px-2 py-2 transition-colors",
          isDragging ? "z-20 bg-hover shadow-lg shadow-black/25" : "active:bg-hover/70",
          isCurrent && "bg-fog/[0.04]"
        )}
      >
        <button
          type="button"
          onClick={onPlay}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <CoverArt track={track} className="h-12 w-12 rounded-md" />
          <span className="min-w-0 flex-1">
            <span
              className={cx(
                "block truncate text-[13.5px] font-medium",
                isCurrent ? "text-accent" : "text-fog"
              )}
            >
              {track.title}
            </span>
            <span className="tnum block truncate text-[11.5px] text-mist">
              {track.artist} · {track.duration > 0 ? formatTime(track.duration) : "--:--"}
            </span>
          </span>
        </button>
        {isCurrent && isPlaying && <EqBars className="shrink-0" />}
        {sortable && (
          <button
            type="button"
            aria-label={t("q.drag")}
            {...dragHandleProps}
            className="shrink-0 touch-none rounded-lg p-2 text-dust active:text-fog"
          >
            <GripVertical size={16} />
          </button>
        )}
        <IconBtn
          title={isFav ? t("menu.unlike") : t("menu.like")}
          onClick={() => toggleFavorite(track.id)}
          className={cx("!p-2", isFav && "text-accent hover:text-accent")}
        >
          <Heart size={16} fill={isFav ? "currentColor" : "none"} />
        </IconBtn>
        <IconBtn
          title={t("menu.more")}
          onClick={(e) => onMenu(track.id, e)}
          className="!p-2"
        >
          <MoreHorizontal size={18} />
        </IconBtn>
        {onRemoveAt && (
          <IconBtn
            title={t("menu.fromList")}
            onClick={() => onRemoveAt(index)}
            className="!p-2 hover:text-red-400"
          >
            <X size={16} />
          </IconBtn>
        )}
      </div>
    );
  }

  return (
    <div
      ref={dragRef as React.Ref<HTMLDivElement>}
      style={dragStyle}
      onDoubleClick={onPlay}
      className={cx(
        "group relative grid items-center gap-3 rounded-lg px-3 py-[7px] transition-colors",
        gridCols,
        isDragging ? "z-20 bg-hover shadow-lg shadow-black/25" : "hover:bg-hover/70",
        isCurrent && "bg-fog/[0.04]"
      )}
    >
      {/* 1: tertip no / oýnat */}
      <div className="relative flex h-5 items-center justify-center">
        {isCurrent && isPlaying ? (
          <span className="group-hover:hidden">
            <EqBars />
          </span>
        ) : (
          <span
            className={cx(
              "tnum text-[12.5px] group-hover:hidden",
              isCurrent ? "text-accent" : "text-dust"
            )}
          >
            {index + 1}
          </span>
        )}
        <button
          type="button"
          aria-label={isCurrent && isPlaying ? t("act.pause") : t("act.play")}
          onClick={onPlay}
          className="absolute inset-0 hidden items-center justify-center text-fog group-hover:flex"
        >
          {isCurrent && isPlaying ? (
            <Pause size={13} fill="currentColor" />
          ) : (
            <Play size={13} fill="currentColor" />
          )}
        </button>
      </div>

      {/* 2: gapak + at/aýdymçy */}
      <div className="flex min-w-0 items-center gap-3">
        <CoverArt track={track} className="h-10 w-10 rounded-md" />
        <div className="min-w-0">
          <div
            className={cx(
              "truncate text-[13.5px] font-medium",
              isCurrent ? "text-accent" : "text-fog"
            )}
          >
            {track.title}
          </div>
          <button
            type="button"
            onClick={() => navigate({ kind: "artist", artistName: track.artist })}
            className="block max-w-full truncate text-left text-[12px] text-mist transition-colors hover:text-fog hover:underline"
          >
            {track.artist}
          </button>
        </div>
      </div>

      {/* 3: albom */}
      {showAlbum && (
        <button
          type="button"
          onClick={() => navigate({ kind: "album", albumKey: `${track.album}||${track.artist}` })}
          className="min-w-0 truncate text-left text-[12.5px] text-mist transition-colors hover:text-fog hover:underline"
          title={track.album}
        >
          {track.album}
        </button>
      )}

      {/* 4: dowamlylyk */}
      <div className="tnum text-right text-[12px] text-dust">
        {track.duration > 0 ? formatTime(track.duration) : "--:--"}
      </div>

      {/* 5: hereketler */}
      <div className="flex items-center justify-end">
        {sortable && (
          <button
            type="button"
            aria-label={t("q.drag")}
            {...dragHandleProps}
            className="cursor-grab touch-none rounded p-1 text-dust opacity-0 transition-colors hover:text-fog group-hover:opacity-100 active:cursor-grabbing"
          >
            <GripVertical size={14} />
          </button>
        )}
        <IconBtn
          title={isFav ? t("menu.unlike") : t("menu.like")}
          onClick={() => toggleFavorite(track.id)}
          className={cx(
            "!p-1",
            isFav ? "text-accent hover:text-accent" : "opacity-0 group-hover:opacity-100"
          )}
        >
          <Heart size={14} fill={isFav ? "currentColor" : "none"} />
        </IconBtn>
        <IconBtn
          title={t("menu.playNext")}
          onClick={() => enqueueNext([track.id])}
          className="!p-1 opacity-0 group-hover:opacity-100"
        >
          <ArrowRightToLine size={14} />
        </IconBtn>
        <IconBtn
          title={t("menu.more")}
          onClick={(e) => onMenu(track.id, e)}
          className="!p-1 opacity-0 group-hover:opacity-100"
        >
          <MoreHorizontal size={15} />
        </IconBtn>
        {onRemoveAt && (
          <IconBtn
            title={t("menu.fromList")}
            onClick={() => onRemoveAt(index)}
            className="!p-1 opacity-0 hover:text-red-400 group-hover:opacity-100"
          >
            <X size={14} />
          </IconBtn>
        )}
      </div>
    </div>
  );
}

/** dnd-kit bilen tertiplenip bilinýän setir */
function SortableTrackRow(props: RowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: props.track.id,
  });
  return (
    <TrackRow
      {...props}
      dragRef={setNodeRef}
      dragStyle={{
        transform: CSS.Translate.toString(transform),
        transition,
        position: "relative",
      }}
      dragHandleProps={{ ...attributes, ...listeners }}
      isDragging={isDragging}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Tablisa                                                             */
/* ------------------------------------------------------------------ */

export interface TrackListProps {
  trackIds: string[];
  context: PlayContext;
  showAlbum?: boolean;
  sortable?: boolean;
  onMove?: (from: number, to: number) => void;
  onRemoveAt?: (index: number) => void;
  header?: boolean;
  emptyHint?: ReactNode;
}

export function TrackList({
  trackIds,
  context,
  showAlbum = true,
  sortable = false,
  onMove,
  onRemoveAt,
  header = true,
  emptyHint,
}: TrackListProps) {
  const t = useT();
  const compact = useIsMobile();
  const trackMap = useTrackMap();
  const tracks = useMemo(
    () =>
      trackIds
        .map((id) => trackMap.get(id))
        .filter((tr): tr is Track => typeof tr !== "undefined"),
    [trackIds, trackMap]
  );
  const currentId = usePlayerStore((s) => (s.queueIndex >= 0 ? s.queue[s.queueIndex] : null));
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const [menu, setMenu] = useState<{ trackId: string; x: number; y: number } | null>(null);

  // Telefonda sensor gijikdirmeli — ýogsa süýşürip tertiplemek skrolly bökdär
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } })
  );

  const gridCols = showAlbum
    ? "grid-cols-[22px_minmax(180px,1.4fr)_minmax(120px,1fr)_48px_124px]"
    : "grid-cols-[22px_minmax(180px,1.4fr)_48px_124px]";

  const onMenu = (trackId: string, e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMenu({ trackId, x: rect.right - 224, y: rect.bottom + 6 });
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id || !onMove) return;
    onMove(trackIds.indexOf(String(active.id)), trackIds.indexOf(String(over.id)));
  };

  if (!tracks.length) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
        <Music size={30} className="text-dust/60" strokeWidth={1.5} />
        <div className="text-[13px] text-dust">{emptyHint ?? "—"}</div>
      </div>
    );
  }

  const headerRow = header && !compact ? (
    <div
      className={cx(
        "mb-1 grid items-center gap-3 border-b border-line px-3 pb-2 text-[10.5px] font-bold uppercase tracking-[0.14em] text-dust",
        gridCols
      )}
    >
      <span className="text-center">#</span>
      <span>{t("col.title")}</span>
      {showAlbum && <span>{t("col.album")}</span>}
      <span className="flex justify-end">
        <Clock3 size={12} />
      </span>
      <span />
    </div>
  ) : null;

  const rows = tracks.map((track, index) => {
    const rowProps: RowProps = {
      track,
      index,
      gridCols,
      showAlbum,
      sortable,
      isCurrent: currentId === track.id,
      isPlaying,
      compact,
      // Oýnalýan setirde duwme duraltsyn; beýleki setirler ol aýdymdan başlatsyn
      onPlay: () =>
        currentId === track.id
          ? usePlayerStore.getState().togglePlay()
          : usePlayerStore.getState().playIds(trackIds, index, context),
      onMenu,
      onRemoveAt,
    };
    return sortable ? (
      <SortableTrackRow key={track.id} {...rowProps} />
    ) : (
      <TrackRow key={track.id} {...rowProps} />
    );
  });

  const menuTrack = menu ? trackMap.get(menu.trackId) : undefined;

  return (
    <div className="px-1">
      {sortable && onMove ? (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={trackIds} strategy={verticalListSortingStrategy}>
            {headerRow}
            <div className="flex flex-col">{rows}</div>
          </SortableContext>
        </DndContext>
      ) : (
        <>
          {headerRow}
          <div className="flex flex-col">{rows}</div>
        </>
      )}
      {menu && menuTrack && (
        <TrackMenu track={menuTrack} x={menu.x} y={menu.y} onClose={() => setMenu(null)} />
      )}
    </div>
  );
}
