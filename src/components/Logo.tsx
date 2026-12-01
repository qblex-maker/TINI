/**
 * TINI nyşany — dalga formasy.
 * public/favicon.svg bilen birmeňzeş wektor; arayüzde we favicon-da
 * şol bir görnüş ulanylýar. Ähli zat içerki (daşarky surat ýok).
 */
import { cx } from "../lib/utils";

/** Tek dalga çyzygy (backgroundsyz wersiýa üçin hem ulanylýar) */
const WAVE_PATH =
  "M124 268 C144 268 152 248 152 212 L152 180 A28 28 0 0 1 208 180 " +
  "L208 368 A28 28 0 0 0 264 368 L264 140 A28 28 0 0 1 320 140 " +
  "L320 332 A28 28 0 0 0 376 332 L376 252 C376 230 384 232 396 240";

export function TiniLogo({
  className,
  /** Ýaşyl fon goşulsynmy (adaty: hawa) */
  background = true,
  title,
}: {
  className?: string;
  background?: boolean;
  title?: string;
}) {
  return (
    <svg
      viewBox="0 0 512 512"
      xmlns="http://www.w3.org/2000/svg"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={cx("shrink-0 select-none", className)}
    >
      {background && <rect width="512" height="512" rx="32" fill="#0CDD5B" />}
      {title && <title>{title}</title>}
      <path
        d={WAVE_PATH}
        fill="none"
        stroke="#0B0B0B"
        strokeWidth="36"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
