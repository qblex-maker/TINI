/**
 * Medya tuşları (Media Session API) entegrasyonu.
 * Klavyedeki play/pause/sonraki/önceki tuşları ve Windows'un
 * sistem medya penceresi (SMTC) bu API üzerinden beslenir —
 * Electron'da da ekstra kod gerekmeden çalışır.
 */
import { usePlayerStore } from "../store/player";
import { useLibraryStore } from "../store/library";
import { getCoverUrl } from "../lib/covers";
import { engine } from "./engine";

/** StrictMode'un çift effect çağrısına karşı tek-seferlik koruma */
let initialized = false;

export function initMediaSession(): void {
  if (initialized || !("mediaSession" in navigator)) return;
  initialized = true;
  const ms = navigator.mediaSession;
  const player = () => usePlayerStore.getState();

  // ---- Eylem işleyicileri (donanım medya tuşları) ----
  try {
    ms.setActionHandler("play", () => player().togglePlay());
    ms.setActionHandler("pause", () => player().pause());
    ms.setActionHandler("previoustrack", () => player().prev(true));
    ms.setActionHandler("nexttrack", () => player().next(true));
    ms.setActionHandler("seekbackward", () => player().seekBy(-10));
    ms.setActionHandler("seekforward", () => player().seekBy(10));
    ms.setActionHandler("seekto", (d) => {
      if (typeof d.seekTime === "number") player().seekTo(d.seekTime);
    });
  } catch {
    /* bazı platformlarda bazı eylemler desteklenmez */
  }

  // ---- Parça değişiminde metadata güncelle ----
  let lastTrackId: string | null = null;
  let lastCoverUrl: string | null = null;

  // Telefonyň gulp ekranyndaky ilerleme zolagy üçin pozisiýa habary
  let lastPositionReport = 0;

  usePlayerStore.subscribe((state) => {
    ms.playbackState = state.isPlaying ? "playing" : "paused";

    const duration = engine.duration;
    const now = Date.now();
    if (duration > 0 && now - lastPositionReport > 900 && "setPositionState" in ms) {
      lastPositionReport = now;
      try {
        ms.setPositionState({
          duration,
          playbackRate: 1,
          position: Math.min(Math.max(0, state.position), duration),
        });
      } catch {
        /* käbir brauzerler goldamaýar */
      }
    }

    const trackId = state.queue[state.queueIndex];
    if (!trackId || trackId === lastTrackId) return;
    lastTrackId = trackId;

    const track = useLibraryStore.getState().tracks.find((t) => t.id === trackId);
    if (!track) return;

    void (async () => {
      let artwork: MediaImage[] = [];
      if (track.hasCover) {
        const url = await getCoverUrl(track.id);
        if (url) {
          lastCoverUrl = url;
          artwork = [{ src: url, sizes: "256x256", type: "image/jpeg" }];
        }
      } else if (lastCoverUrl) {
        artwork = [{ src: lastCoverUrl, sizes: "256x256", type: "image/jpeg" }];
      }
      try {
        ms.metadata = new MediaMetadata({
          title: track.title,
          artist: track.artist,
          album: track.album,
          artwork,
        });
      } catch {
        /* metadata atanamazsa yoksay */
      }
    })();
  });
}
