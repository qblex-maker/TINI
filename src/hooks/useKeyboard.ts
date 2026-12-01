/**
 * Klavye kısayolları:
 *  Boşluk      oynat / duraklat
 *  ← / →       5 sn geri / ileri sar
 *  ↑ / ↓       ses aç / kıs
 *  M           sessize al / çıkar
 *  Ctrl + ←/→  önceki / sonraki parça
 *  /           aramaya odaklan
 * Girdi alanlarında yazı yazılırken kısayollar devre dışıdır.
 */
import { useEffect } from "react";
import { usePlayerStore } from "../store/player";
import { useUiStore } from "../store/ui";

export function useKeyboardShortcuts(): void {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        !!target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);

      if (typing) {
        if (e.key === "Escape") (target as HTMLInputElement).blur();
        return;
      }

      const player = usePlayerStore.getState();

      // Ctrl/Cmd + ok: parça değiştir (tarayıcı davranışını engelle)
      if ((e.ctrlKey || e.metaKey) && e.key === "ArrowRight") {
        e.preventDefault();
        player.next(true);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "ArrowLeft") {
        e.preventDefault();
        player.prev(true);
        return;
      }

      switch (e.key) {
        case " ":
          e.preventDefault();
          player.togglePlay();
          break;
        case "ArrowRight":
          e.preventDefault();
          player.seekBy(5);
          break;
        case "ArrowLeft":
          e.preventDefault();
          player.seekBy(-5);
          break;
        case "ArrowUp":
          e.preventDefault();
          player.setVolume(player.volume + 0.05);
          break;
        case "ArrowDown":
          e.preventDefault();
          player.setVolume(player.volume - 0.05);
          break;
        case "m":
        case "M":
          player.toggleMute();
          break;
        case "/": {
          e.preventDefault();
          useUiStore.getState().navigate({ kind: "search" });
          window.setTimeout(() => document.getElementById("tini-search")?.focus(), 50);
          break;
        }
        default:
          break;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}
