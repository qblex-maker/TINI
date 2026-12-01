/**
 * Arayüz mağazası: görünüm yönlendirme, arama sorgusu, sağ panel (kuyruk),
 * bildirimler. Kalıcı değildir; her açılışta Ana Sayfa'dan başlar.
 */
import { create } from "zustand";
import type { Toast, View } from "../types";

interface UiState {
  view: View;
  queueOpen: boolean;
  searchQuery: string;
  sidebarHidden: boolean;
  toasts: Toast[];

  navigate: (view: View) => void;
  toggleQueue: () => void;
  setSearchQuery: (q: string) => void;
  toast: (message: string, tone?: Toast["tone"]) => void;
  dismissToast: (id: number) => void;
}

let toastCounter = 0;

export const useUiStore = create<UiState>()((set, get) => ({
  view: { kind: "home" },
  queueOpen: false,
  searchQuery: "",
  sidebarHidden: false,
  toasts: [],

  navigate: (view) => set({ view }),
  toggleQueue: () => set((s) => ({ queueOpen: !s.queueOpen })),
  setSearchQuery: (q) => set({ searchQuery: q }),

  toast: (message, tone = "info") => {
    const id = ++toastCounter;
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, message, tone }] }));
    // 3.2 saniye sonra otomatik kapat
    window.setTimeout(() => get().dismissToast(id), 3200);
  },

  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
