/**
 * Ortak mikro-bileşenler: Slider (sürüklenebilir), IconBtn, EqBars.
 * Kendi Slider'ımızı yazdık çünkü native <input type=range> hem stil
 * hem de akıcı sürükleme davranışı açısından sınırlıdır.
 */
import {
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { cx } from "../lib/utils";

interface SliderProps {
  value: number;
  max?: number;
  onChange: (v: number) => void;
  ariaLabel: string;
  className?: string;
  /** Vurgu rengi dolgu (varsayılan: beyaz, fare ile yeşil) */
  accent?: boolean;
}

/** Yatay sürüklenebilir çubuk — ilerleme ve ses kontrollerinde kullanılır */
export function Slider({ value, max = 1, onChange, ariaLabel, className, accent }: SliderProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);

  const clamp = (v: number) => Math.min(max, Math.max(0, v));
  const fromClientX = (clientX: number) => {
    const el = ref.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    return clamp(((clientX - rect.left) / Math.max(rect.width, 1)) * max);
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    onChange(fromClientX(e.clientX));
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragging) onChange(fromClientX(e.clientX));
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragging) {
      onChange(fromClientX(e.clientX));
      setDragging(false);
    }
  };
  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const step = max * 0.05;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      onChange(clamp(value + step));
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      onChange(clamp(value - step));
    }
  };

  const pct = max > 0 ? (clamp(value) / max) * 100 : 0;

  return (
    <div
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={Math.round(max)}
      aria-valuenow={Math.round(value)}
      className={cx("group relative h-4 w-full cursor-pointer touch-none select-none", className)}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onKeyDown={onKeyDown}
    >
      <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-fog/15 group-hover:bg-fog/20" />
      <div
        className={cx(
          "absolute left-0 top-1/2 h-1 -translate-y-1/2 rounded-full transition-colors",
          accent ? "bg-accent" : "bg-fog/80 group-hover:bg-accent",
          dragging && "bg-accent"
        )}
        style={{ width: `${pct}%` }}
      />
      <div
        className={cx(
          "pointer-events-none absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-fog opacity-0 shadow-md transition-opacity",
          "group-hover:opacity-100 group-focus-visible:opacity-100",
          dragging && "opacity-100"
        )}
        style={{ left: `${pct}%` }}
      />
    </div>
  );
}

interface IconBtnProps {
  children: ReactNode;
  title: string;
  onClick?: (e: ReactMouseEvent<HTMLElement>) => void;
  active?: boolean;
  disabled?: boolean;
  className?: string;
  size?: number;
}

/** Yuvarlak, şeffaf simge düğmesi */
export function IconBtn({ children, title, onClick, active, disabled, className }: IconBtnProps) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={onClick}
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-full p-1.5 transition-colors duration-150",
        "text-mist hover:text-fog",
        "disabled:pointer-events-none disabled:opacity-25",
        active && "text-accent hover:text-accent",
        className
      )}
    >
      {children}
    </button>
  );
}

/** Çalan parça için 3 çubuklu ekolayzer göstergesi */
export function EqBars({ className }: { className?: string }) {
  return (
    <div className={cx("flex h-3 items-end gap-[2.5px]", className)} aria-hidden>
      {[0, 1, 2].map((i) => (
        <span key={i} className="eq-bar" style={{ animationDelay: `${i * 0.18}s`, height: "100%" }} />
      ))}
    </div>
  );
}

/** Vurgulu yeşil oynat düğmesi (kartlarda ve liste başlıklarında) */
export function PlayFab({
  onClick,
  size = 44,
  playing,
  className,
  title,
}: {
  onClick: (e: React.MouseEvent) => void;
  size?: number;
  playing?: boolean;
  className?: string;
  title?: string;
}) {
  return (
    <button
      type="button"
      aria-label={title ?? "Play"}
      title={title}
      onClick={onClick}
      className={cx(
        "flex items-center justify-center rounded-full bg-accent text-ink shadow-lg shadow-black/40",
        "transition-[filter,transform] duration-150 hover:brightness-110",
        className
      )}
      style={{ width: size, height: size }}
    >
      {playing ? (
        <svg width={size * 0.42} height={size * 0.42} viewBox="0 0 24 24" fill="currentColor">
          <rect x="6" y="5" width="4" height="14" rx="1" />
          <rect x="14" y="5" width="4" height="14" rx="1" />
        </svg>
      ) : (
        <svg
          width={size * 0.42}
          height={size * 0.42}
          viewBox="0 0 24 24"
          fill="currentColor"
          style={{ transform: "translateX(1.5px)" }}
        >
          <path d="M7 4.5v15l13-7.5-13-7.5z" />
        </svg>
      )}
    </button>
  );
}
