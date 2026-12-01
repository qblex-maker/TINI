/**
 * Ekran ölçüsüne görä mobil görnüşi anyklaýan hook.
 * 820px-den kiçi ekranlar (telefon / kiçi planşet) üçin true.
 * Üýtgeşmeleri (dikine öwürmek, penjire ululygy) diňleýär.
 */
import { useEffect, useState } from "react";

const QUERY = "(max-width: 820px)";

export function useIsMobile(): boolean {
  const [mobile, setMobile] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia(QUERY).matches : false
  );

  useEffect(() => {
    const mq = window.matchMedia(QUERY);
    const onChange = (e: MediaQueryListEvent) => setMobile(e.matches);
    setMobile(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return mobile;
}
