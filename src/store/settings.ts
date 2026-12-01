/**
 * Sazlamalar mağazasy: dil (tk/tr/ru/en) we tema (ýagty/garaňky).
 * localStorage'de saklanýar — her açylyşda sagt galyndyrylýar.
 * Esasy dil: Türkmençe (tk).
 */
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Lang } from "../lib/i18n-dict";

export type Theme = "dark" | "light";

interface SettingsState {
  language: Lang;
  theme: Theme;
  setLanguage: (language: Lang) => void;
  setTheme: (theme: Theme) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      language: "tk", // esasy dil — Türkmençe
      theme: "dark",
      setLanguage: (language) => set({ language }),
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: "tini.settings.v1",
      storage: createJSONStorage(() => localStorage),
    }
  )
);
