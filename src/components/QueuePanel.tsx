/**
 * Sag gapdal panel: “Nobatdakylar”.
 * Häzir çalýany ýokarda görkezilýär; galyňlary süýşürip tertiple,
 * tyklaň geç ýa-da poz. Hereketler ýuwaş — zyňylyk ýok.
 */
import {
  DndContext,
  PointerSensor,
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
import { GripVertical, Inbox, Trash2, X } from "lucide-react";
import { motion } from "framer-motion";
import { useLibraryStore, useTrackMap } from "../store/library";
import { usePlayerStore } from "../store/player";
import { useUiStore } from "../store/ui";
import { CoverArt } from "./CoverArt";
import { EqBars, IconBtn } from "./ui";
import { useT } from "../lib/i18n";
import { cx } from "../lib/utils";

/** Nobatdaky bir setir (tertiplenip bilinýär) */
function QueueRow({ id, offset }: { id: string; offset: number }) {
  const t = useT();
  const trackMap = useTrackMap();
  const queueIndex = usePlayerStore((s) => s.queueIndex);
  const track = trackMap.get(id);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: `u${offset}`,
  });
  if (!track) return null;

  const absoluteIndex = queueIndex + 1 + offset;

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
        position: "relative",
      }}
      className={cx(
        "group flex items-center gap-2 rounded-lg px-2 py-[7px] transition-colors",
        isDragging ? "z-20 bg-hover shadow-lg shadow-black/25" : "hover:bg-hover/70"
      )}
    >
      <button
        type="button"
        aria-label={t("q.drag")}
        {...attributes}
        {...listeners}
        className="cursor-grab touch-none rounded p-0.5 text-dust opacity-0 transition-colors hover:text-fog group-hover:opacity-100 active:cursor-grabbing"
      >
        <GripVertical size={13} />
      </button>
      <button
        type="button"
        onClick={() => usePlayerStore.getState().playAt(absoluteIndex)}
        className="min-w-0 flex-1 text-left"
      >
        <div className="truncate text-[12.5px] font-medium text-fog">{track.title}</div>
        <div className="truncate text-[11px] text-dust">{track.artist}</div>
      </button>
      <IconBtn
        title={t("q.remove")}
        onClick={() => usePlayerStore.getState().removeFromQueue(absoluteIndex)}
        className="!p-1 opacity-0 hover:text-red-400 group-hover:opacity-100"
      >
        <X size={13} />
      </IconBtn>
    </div>
  );
}

export function QueuePanel({ mobile = false }: { mobile?: boolean }) {
  const t = useT();
  const queue = usePlayerStore((s) => s.queue);
  const queueIndex = usePlayerStore((s) => s.queueIndex);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const context = usePlayerStore((s) => s.context);
  const clearQueue = usePlayerStore((s) => s.clearQueue);
  const moveInQueue = usePlayerStore((s) => s.moveInQueue);
  const playlists = useLibraryStore((s) => s.playlists);
  const trackMap = useTrackMap();
  const toast = useUiStore((s) => s.toast);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const currentId = queueIndex >= 0 ? queue[queueIndex] : null;
  const current = currentId ? trackMap.get(currentId) : undefined;
  const upNext = queue.slice(queueIndex + 1);
  const upNextKeys = upNext.map((_, i) => `u${i}`);

  // Nobatyň çeşmesini okaly görnüşde
  let contextLabel = t("q.ctxQueue");
  if (context?.kind === "all") contextLabel = t("q.ctxAll");
  else if (context?.kind === "playlist")
    contextLabel = playlists.find((p) => p.id === context.id)?.name ?? t("view.playlist");
  else if (context?.kind === "favorites") contextLabel = t("q.ctxFav");
  else if (context?.kind === "album") contextLabel = t("q.ctxAlbum");
  else if (context?.kind === "artist") contextLabel = t("q.ctxArtist");

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const from = upNextKeys.indexOf(String(active.id));
    const to = upNextKeys.indexOf(String(over.id));
    if (from < 0 || to < 0) return;
    moveInQueue(queueIndex + 1 + from, queueIndex + 1 + to);
  };

  const panel = (
    <motion.aside
      initial={mobile ? { y: "100%" } : { x: 14, opacity: 0 }}
      animate={mobile ? { y: 0 } : { x: 0, opacity: 1 }}
      exit={mobile ? { y: "100%" } : { x: 14, opacity: 0 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className={
        mobile
          ? "fixed inset-x-0 bottom-0 z-[61] flex max-h-[84vh] flex-col rounded-t-2xl border-t border-line bg-panel shadow-2xl"
          : "flex w-[296px] shrink-0 flex-col overflow-hidden rounded-2xl bg-panel"
      }
      style={mobile ? { paddingBottom: "env(safe-area-inset-bottom)" } : undefined}
    >
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h2 className="text-[13px] font-bold">{t("q.title")}</h2>
        <IconBtn
          title={t("q.clear")}
          disabled={!queue.length}
          onClick={() => {
            clearQueue();
            toast(t("q.cleared"));
          }}
        >
          <Trash2 size={14} />
        </IconBtn>
      </div>

      <div className="px-4 pt-3 text-[11px] font-medium text-dust">
        {t("q.source", { name: contextLabel })}
      </div>

      {/* Häzir çalýan */}
      <div className="px-2 pb-1 pt-2">
        {current ? (
          <div className="flex items-center gap-3 rounded-lg bg-hover/50 px-2 py-2">
            <CoverArt track={current} className="h-11 w-11 rounded-md" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px] font-semibold text-accent">{current.title}</div>
              <div className="truncate text-[11.5px] text-mist">{current.artist}</div>
            </div>
            {isPlaying && <EqBars className="mr-1" />}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <Inbox size={26} className="text-dust/60" strokeWidth={1.5} />
            <p className="px-6 text-[12px] leading-relaxed text-dust">{t("q.empty")}</p>
          </div>
        )}
      </div>

      {/* Indiki aýdymlar */}
      {upNext.length > 0 && (
        <>
          <div className="px-4 pb-1 pt-2 text-[11px] font-bold uppercase tracking-[0.14em] text-dust">
            {t("q.nextCount", { count: upNext.length })}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
              <SortableContext items={upNextKeys} strategy={verticalListSortingStrategy}>
                {upNext.map((id, i) => (
                  <QueueRow key={`${i}-${id}`} id={id} offset={i} />
                ))}
              </SortableContext>
            </DndContext>
          </div>
        </>
      )}
    </motion.aside>
  );

  // Telefonda: tutuş ekran fon + aşakdan süýşüp gelýän panel
  if (mobile) {
    return (
      <>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[60] bg-black/60"
          onClick={() => useUiStore.getState().toggleQueue()}
        />
        {panel}
      </>
    );
  }
  return panel;
}
