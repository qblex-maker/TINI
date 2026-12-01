/**
 * Oynatıcı mağazası: kuyruk, karıştır/tekrar, ses ve konum.
 * Ses işi engine'e devredilir; mağaza yalnızca durum + koordinasyon.
 * Oturum anlık görüntüsü (snapshot) localStorage'a yazılır ve
 * uygulama açıldığında kaldığı yerden devam edilir.
 */
import { create } from "zustand";
import type { PlayContext, RepeatMode } from "../types";
import { engine } from "../audio/engine";
import { shuffled } from "../lib/utils";
import { tx } from "../lib/i18n";
import { useLibraryStore } from "./library";
import { useUiStore } from "./ui";

const SESSION_KEY = "tini.session.v1";

/** Kaldığı yerden devam için saklanan anlık görüntü */
export interface SessionSnapshot {
  queue: string[];
  queueIndex: number;
  position: number;
  volume: number;
  muted: boolean;
  repeat: RepeatMode;
  shuffle: boolean;
  context: PlayContext | null;
  savedAt: number;
}

interface PlayerState {
  queue: string[];
  /** Karıştırma öncesi sıra (karıştırmayı kapatınca geri yüklenir) */
  originalQueue: string[] | null;
  queueIndex: number;
  context: PlayContext | null;
  isPlaying: boolean;
  /** Saniye — engine timeupdate ile güncellenir */
  position: number;
  repeat: RepeatMode;
  shuffle: boolean;
  volume: number;
  muted: boolean;
  /** Açılışta geri yüklenen konum; ilk çalmada bir kez tüketilir */
  pendingResumePosition: number | null;

  playIds: (ids: string[], startIndex: number, context: PlayContext) => void;
  playAt: (index: number) => void;
  togglePlay: () => void;
  pause: () => void;
  next: (manual?: boolean) => void;
  prev: (manual?: boolean) => void;
  seekTo: (seconds: number) => void;
  seekBy: (delta: number) => void;
  setVolume: (v: number) => void;
  toggleMute: () => void;
  cycleRepeat: () => void;
  toggleShuffle: () => void;
  enqueueNext: (ids: string[]) => void;
  enqueueLast: (ids: string[]) => void;
  removeFromQueue: (index: number) => void;
  moveInQueue: (from: number, to: number) => void;
  clearQueue: () => void;
  restoreSession: (snap: SessionSnapshot) => void;
  advanceAfterEnd: () => void;
}

/** Geçerli parçayı engine'e yükler (gerekiyorsa) ve oynatır */
async function loadCurrentTrack(
  state: Pick<PlayerState, "queue" | "queueIndex" | "pendingResumePosition">,
  autoplay: boolean
): Promise<void> {
  const id = state.queue[state.queueIndex];
  if (!id) return;
  const startPos =
    state.pendingResumePosition != null && state.pendingResumePosition > 0
      ? state.pendingResumePosition
      : 0;
  if (state.pendingResumePosition != null) {
    usePlayerStore.setState({ pendingResumePosition: null });
  }
  const ok = await engine.load(id, { autoplay, startPosition: startPos });
  if (!ok) {
    useUiStore.getState().toast(tx("t.fileMissing"), "error");
  }
}

export const usePlayerStore = create<PlayerState>()((set, get) => ({
  queue: [],
  originalQueue: null,
  queueIndex: -1,
  context: null,
  isPlaying: false,
  position: 0,
  repeat: "off",
  shuffle: false,
  volume: 0.8,
  muted: false,
  pendingResumePosition: null,

  playIds: (ids, startIndex, context) => {
    const valid = ids.filter(Boolean);
    if (!valid.length) return;
    let queue = valid;
    let index = Math.max(0, Math.min(startIndex, valid.length - 1));
    let originalQueue: string[] | null = null;

    // Karıştırma açıksa seçilen parça başa alınır, kalanlar karıştırılır
    if (get().shuffle) {
      originalQueue = valid;
      const chosen = valid[index];
      const rest = valid.filter((_, i) => i !== index);
      queue = [chosen, ...shuffled(rest)];
      index = 0;
    }
    set({ queue, originalQueue, queueIndex: index, context, position: 0 });
    useLibraryStore.getState().pushRecent(queue[index]);
    void loadCurrentTrack(get(), true);
  },

  playAt: (index) => {
    const { queue } = get();
    if (index < 0 || index >= queue.length) return;
    set({ queueIndex: index, position: 0 });
    useLibraryStore.getState().pushRecent(queue[index]);
    void loadCurrentTrack(get(), true);
  },

  togglePlay: () => {
    const { queue, queueIndex, isPlaying } = get();
    const id = queue[queueIndex];
    if (!id) return;
    if (engine.loadedTrackId !== id) {
      void loadCurrentTrack(get(), true);
      return;
    }
    if (isPlaying) engine.pause();
    else void engine.play();
  },

  pause: () => engine.pause(),

  next: (manual = false) => {
    const { queue, queueIndex, repeat } = get();
    if (!queue.length) return;
    // Otomatik ilerlemede tek-şarkı tekrarı aynı parçayı başa sarar
    if (!manual && repeat === "one") {
      get().seekTo(0);
      void engine.play();
      return;
    }
    if (queueIndex + 1 < queue.length) {
      get().playAt(queueIndex + 1);
    } else if (repeat === "all" || manual) {
      get().playAt(0);
    } else {
      // Listenin sonu — dur ve başa dön
      engine.pause();
      engine.seek(0);
      set({ isPlaying: false, position: 0 });
      saveSessionSnapshot();
    }
  },

  prev: () => {
    const { queueIndex, position } = get();
    // 3 saniyeden fazlaysa başa sar (alışıldık davranış)
    if (position > 3 || queueIndex <= 0) {
      get().seekTo(0);
      return;
    }
    get().playAt(queueIndex - 1);
  },

  seekTo: (seconds) => {
    engine.seek(seconds);
    set({ position: Math.max(0, seconds) });
  },

  seekBy: (delta) => {
    const target = Math.max(0, Math.min(engine.duration || 0, engine.position + delta));
    get().seekTo(target);
  },

  setVolume: (v) => {
    const clamped = Math.min(1, Math.max(0, v));
    engine.setVolume(clamped);
    if (clamped > 0 && get().muted) {
      engine.setMuted(false);
      set({ volume: clamped, muted: false });
      return;
    }
    set({ volume: clamped });
  },

  toggleMute: () => {
    const muted = !get().muted;
    engine.setMuted(muted);
    set({ muted });
  },

  cycleRepeat: () => {
    const order: RepeatMode[] = ["off", "all", "one"];
    const next = order[(order.indexOf(get().repeat) + 1) % order.length];
    set({ repeat: next });
  },

  toggleShuffle: () => {
    const { shuffle, queue, originalQueue, queueIndex } = get();
    if (!queue.length) {
      set({ shuffle: !shuffle });
      return;
    }
    const currentId = queue[queueIndex];
    if (!shuffle) {
      // Aç: geçerli parça başta, kalanı karışık
      const rest = queue.filter((_, i) => i !== queueIndex);
      set({
        shuffle: true,
        originalQueue: queue,
        queue: [currentId, ...shuffled(rest)],
        queueIndex: 0,
      });
    } else {
      // Kapat: özgün sıraya dön
      const restored = originalQueue ?? queue;
      const newIndex = Math.max(0, restored.indexOf(currentId));
      set({ shuffle: false, originalQueue: null, queue: restored, queueIndex: newIndex });
    }
  },

  enqueueNext: (ids) => {
    const { queue, queueIndex } = get();
    const fresh = ids.filter(Boolean);
    if (!fresh.length) return;
    if (!queue.length) return get().playIds(fresh, 0, { kind: "queue" });
    const next = queue.slice();
    next.splice(queueIndex + 1, 0, ...fresh);
    set({ queue: next });
    useUiStore
      .getState()
      .toast(fresh.length > 1 ? tx("t.enqueuedMany", { count: fresh.length }) : tx("t.enqueued"));
  },

  enqueueLast: (ids) => {
    const { queue } = get();
    const fresh = ids.filter(Boolean);
    if (!fresh.length) return;
    if (!queue.length) return get().playIds(fresh, 0, { kind: "queue" });
    set({ queue: [...queue, ...fresh] });
    useUiStore
      .getState()
      .toast(fresh.length > 1 ? tx("t.enqueuedLastMany", { count: fresh.length }) : tx("t.enqueued"));
  },

  removeFromQueue: (index) => {
    const { queue, queueIndex } = get();
    if (index < 0 || index >= queue.length) return;
    const next = queue.filter((_, i) => i !== index);
    if (index === queueIndex) {
      // Çalan parça kaldırıldı — sıradakine geç, yoksa dur
      if (next.length === 0) return get().clearQueue();
      const target = Math.min(index, next.length - 1);
      set({ queue: next, queueIndex: target, originalQueue: null });
      useLibraryStore.getState().pushRecent(next[target]);
      void loadCurrentTrack({ ...get(), queue: next, queueIndex: target }, get().isPlaying);
      return;
    }
    set({
      queue: next,
      queueIndex: index < queueIndex ? queueIndex - 1 : queueIndex,
      originalQueue: null,
    });
  },

  moveInQueue: (from, to) => {
    const { queue, queueIndex } = get();
    if (from === to || from < 0 || to < 0 || from >= queue.length || to >= queue.length) return;
    const arr = queue.slice();
    const [item] = arr.splice(from, 1);
    arr.splice(to, 0, item);
    let index = queueIndex;
    if (from === queueIndex) index = to;
    else if (from < queueIndex && to >= queueIndex) index--;
    else if (from > queueIndex && to <= queueIndex) index++;
    set({ queue: arr, queueIndex: index, originalQueue: null });
  },

  clearQueue: () => {
    engine.pause();
    set({ queue: [], originalQueue: null, queueIndex: -1, isPlaying: false, position: 0, context: null });
  },

  restoreSession: (snap) => {
    // Motor ayarları anında uygulanır; ses yüklemesi ilk çalmada tembel olarak yapılır
    engine.setVolume(snap.volume);
    engine.setMuted(snap.muted);
    set({
      queue: snap.queue ?? [],
      queueIndex: typeof snap.queueIndex === "number" ? snap.queueIndex : -1,
      position: snap.position ?? 0,
      volume: snap.volume ?? 0.8,
      muted: snap.muted ?? false,
      repeat: snap.repeat ?? "off",
      shuffle: snap.shuffle ?? false,
      context: snap.context ?? null,
      pendingResumePosition: snap.position ?? null,
      originalQueue: null,
    });
  },

  advanceAfterEnd: () => get().next(false),
}));

// ---- Engine olaylarını mağazaya bağla ----
engine.setHandlers({
  onEnded: () => usePlayerStore.getState().advanceAfterEnd(),
  onTimeUpdate: (position) => usePlayerStore.setState({ position }),
  onPlay: () => usePlayerStore.setState({ isPlaying: true }),
  onPause: () => usePlayerStore.setState({ isPlaying: false }),
  onDuration: (duration) => {
    // Süresi metadata'dan okunamayan parçaları ilk çalmada güncelle
    const { queue, queueIndex } = usePlayerStore.getState();
    const id = queue[queueIndex];
    if (!id) return;
    const track = useLibraryStore.getState().tracks.find((t) => t.id === id);
    if (track && (!track.duration || Math.abs(track.duration - duration) > 2)) {
      useLibraryStore.getState().setTrackDuration(id, duration);
    }
  },
  onError: () => useUiStore.getState().toast(tx("t.playError"), "error"),
});

/** Oturum anlık görüntüsünü diske yazar */
export function saveSessionSnapshot(): void {
  const s = usePlayerStore.getState();
  const snap: SessionSnapshot = {
    queue: s.queue,
    queueIndex: s.queueIndex,
    position: engine.loadedTrackId === s.queue[s.queueIndex] ? engine.position : s.position,
    volume: s.volume,
    muted: s.muted,
    repeat: s.repeat,
    shuffle: s.shuffle,
    context: s.context,
    savedAt: Date.now(),
  };
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(snap));
  } catch {
    /* depolama doluysa sessizce geç */
  }
}

/** Saklanan oturum anlık görüntüsünü okur */
export function loadSessionSnapshot(): SessionSnapshot | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SessionSnapshot;
    if (!Array.isArray(parsed.queue)) return null;
    return parsed;
  } catch {
    return null;
  }
}
