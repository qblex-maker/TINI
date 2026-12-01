/**
 * Parça kapağı bileşeni.
 * Gömülü kapak varsa (bellek/IndexedDB üzerinden) onu gösterir;
 * yoksa parça kimliğinden türetilen zarif bir degrade + nota simgesi.
 */
import { useEffect, useState } from "react";
import { Music } from "lucide-react";
import { getCoverUrl } from "../lib/covers";
import { cx } from "../lib/utils";

interface CoverLike {
  id: string;
  hasCover: boolean;
}

/** Kimlikten kararlı bir renk tonu üret (0-360) */
function hueFrom(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 360;
  return h;
}

export function CoverArt({
  track,
  className,
  iconClassName,
}: {
  track?: CoverLike | null;
  className?: string;
  iconClassName?: string;
}) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setUrl(null);
    if (track?.hasCover) {
      void getCoverUrl(track.id).then((u) => {
        if (alive && u) setUrl(u);
      });
    }
    return () => {
      alive = false;
    };
  }, [track?.id, track?.hasCover]);

  if (track?.hasCover && url) {
    return (
      <img
        src={url}
        alt=""
        draggable={false}
        className={cx("shrink-0 select-none bg-elev object-cover", className)}
      />
    );
  }

  const hue = track ? hueFrom(track.id) : 215;
  return (
    <div
      className={cx("flex shrink-0 select-none items-center justify-center bg-elev", className)}
      style={{
        background: `linear-gradient(135deg, hsl(${hue} 32% 20%) 0%, hsl(${(hue + 45) % 360} 38% 11%) 100%)`,
      }}
    >
      <Music className={cx("h-2/5 w-2/5 text-white/25", iconClassName)} strokeWidth={1.5} />
    </div>
  );
}
