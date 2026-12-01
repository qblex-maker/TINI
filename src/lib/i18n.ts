/**
 * Terjime gatyşmasy.
 * - React komponentleri içinde: `const t = useT();` (dil üýtgese täzeden çyzylýar)
 * - Komponent dışarysnda (mağazalar, iş akışlary): `tx(key, vars)`
 */
import { useCallback } from "react";
import { useSettingsStore } from "../store/settings";
import { useIsMobile } from "../hooks/useMedia";
import { DICTS, type Lang, type MsgKey } from "./i18n-dict";

export type { MsgKey, Lang };

export type Vars = Record<string, string | number>;

/** {name} ýaly ýer tutujylary çalşyr */
function interpolate(template: string, vars?: Vars): string {
  if (!vars) return template;
  let out = template;
  for (const [k, v] of Object.entries(vars)) {
    // ES2020 maksadynda replaceAll ýok — split/join ýeterlik
    out = out.split(`{${k}}`).join(String(v));
  }
  return out;
}

/** Esasy terjime funksiýasy — tapylmazsa Türkmençä, soň açaryň özüne gaýdýar */
export function translate(lang: Lang, key: MsgKey, vars?: Vars): string {
  const dict = DICTS[lang] ?? DICTS.tk;
  const template = dict[key] ?? DICTS.tk[key] ?? key;
  return interpolate(template, vars);
}

/** Reaktif terjime funksiýasyny döredýän hook */
export function useT() {
  const language = useSettingsStore((s) => s.language);
  return useCallback(
    (key: MsgKey, vars?: Vars) => translate(language, key, vars),
    [language]
  );
}

/** Komponent dışarysnda bir gezeklik terjime (magazyn içinden çagyryşlar üçin) */
export function tx(key: MsgKey, vars?: Vars): string {
  return translate(useSettingsStore.getState().language, key, vars);
}

/**
 * Masaüstü görnüşinde “enjamynyňyzda” yerine “kompýuteriňizde” (computer)
 * diýip dil we görnüşe görä ýerine geçýär: telefon warianty “enjam/cihaz/
 * устройство/device”; masaüstü warianty “kompýuter/bilgisayar/компьютер/
 * computer”. {deviceInside} ýer tutujysy arkaly ulanylýar.
 */
export function deviceInside(lang: Lang, desktop: boolean): string {
  if (desktop) {
    switch (lang) {
      case "tr":
        return "bilgisayarınızda";
      case "ru":
        return "на вашем компьютере";
      case "en":
        return "on your computer";
      default:
        return "kompýuteriňizde";
    }
  }
  switch (lang) {
    case "tr":
      return "cihazınızda";
    case "ru":
      return "на вашем устройстве";
    case "en":
      return "on your device";
    default:
      return "enjamda";
  }
}

/** Reaktif: görnüş web ekran ölçegine görä üýtgeýär */
export function useDeviceInside(): string {
  const language = useSettingsStore((s) => s.language);
  const isMobile = useIsMobile();
  return deviceInside(language, !isMobile);
}

/** Tärik ýazgylary üçin BCP-47 kody */
export function localeCode(lang: Lang): string {
  switch (lang) {
    case "tr":
      return "tr-TR";
    case "ru":
      return "ru-RU";
    case "en":
      return "en-US";
    default:
      return "tk-TM";
  }
}

/** Dil saýlawarky görşetmek üçin: kod + öz dilinde ady */
export const LANG_OPTIONS: Array<{ code: Lang; native: string }> = [
  { code: "tk", native: "Türkmençe" },
  { code: "tr", native: "Türkçe" },
  { code: "ru", native: "Русский" },
  { code: "en", native: "English" },
];
