/**
 * Ses motoru: tek bir HTMLAudioElement etrafında ince bir sarmalayıcı.
 * Mağaza (store) bu motoru çağırır; motor olayları geri bildirir.
 * Böylece mağaza <audio> detaylarından tamamen arındırılır.
 */
import { resolveFile } from "../lib/files";

export interface EngineHandlers {
  onEnded(): void;
  onTimeUpdate(position: number): void;
  onPlay(): void;
  onPause(): void;
  onDuration(duration: number): void;
  onError(trackId: string): void;
}

class AudioEngine {
  private audio: HTMLAudioElement;
  private objectUrl: string | null = null;
  private handlers: EngineHandlers | null = null;
  /** Yüklü parça kimliği — aynı parçayı tekrar yüklememek için */
  loadedTrackId: string | null = null;
  /** load() çağrısı tamamlanmadan önce istenen başlangıç konumu */
  private pendingSeek: number | null = null;

  constructor() {
    this.audio = new Audio();
    this.audio.preload = "auto";

    this.audio.addEventListener("ended", () => this.handlers?.onEnded());
    this.audio.addEventListener("timeupdate", () =>
      this.handlers?.onTimeUpdate(this.audio.currentTime)
    );
    this.audio.addEventListener("play", () => this.handlers?.onPlay());
    this.audio.addEventListener("pause", () => this.handlers?.onPause());
    this.audio.addEventListener("durationchange", () => {
      if (Number.isFinite(this.audio.duration)) this.handlers?.onDuration(this.audio.duration);
    });
    this.audio.addEventListener("error", () => {
      if (this.loadedTrackId) this.handlers?.onError(this.loadedTrackId);
    });
    this.audio.addEventListener("loadedmetadata", () => {
      if (this.pendingSeek != null) {
        this.audio.currentTime = this.pendingSeek;
        this.pendingSeek = null;
      }
    });
  }

  setHandlers(handlers: EngineHandlers): void {
    this.handlers = handlers;
  }

  /**
   * Parçayı yükler. Dosya çözülemezse false döner.
   * `startPosition` verilirse metadata yüklenince o konuma sarar.
   */
  async load(
    trackId: string,
    opts: { autoplay?: boolean; startPosition?: number } = {}
  ): Promise<boolean> {
    const file = await resolveFile(trackId);
    if (!file) return false;

    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
    this.objectUrl = URL.createObjectURL(file);
    this.loadedTrackId = trackId;
    this.audio.src = this.objectUrl;

    if (opts.startPosition && opts.startPosition > 0) {
      // metadata henüz yok — loadedmetadata olayında uygulanır
      this.pendingSeek = opts.startPosition;
      try {
        this.audio.currentTime = opts.startPosition;
      } catch {
        /* metadata yüklenince tekrar denenecek */
      }
    }
    if (opts.autoplay) {
      await this.play();
    }
    return true;
  }

  async play(): Promise<void> {
    try {
      await this.audio.play();
    } catch {
      /* kullanıcı etkileşimi gerekiyorsa sessizce yoksay */
    }
  }

  pause(): void {
    this.audio.pause();
  }

  seek(seconds: number): void {
    if (!Number.isFinite(seconds)) return;
    this.audio.currentTime = Math.max(0, seconds);
  }

  setVolume(volume0to1: number): void {
    this.audio.volume = Math.min(1, Math.max(0, volume0to1));
  }

  setMuted(muted: boolean): void {
    this.audio.muted = muted;
  }

  get position(): number {
    return this.audio.currentTime;
  }

  get duration(): number {
    return Number.isFinite(this.audio.duration) ? this.audio.duration : 0;
  }
}

/** Uygulama genelinde tek ses motoru */
export const engine = new AudioEngine();
