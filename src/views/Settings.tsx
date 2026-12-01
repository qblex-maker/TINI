/**
 * Sazlamalar sahypasy: dil, tema, habarlaşmak (Telegram),
 * klawiatura gysga ýollary we programma hakynda.
 * Hemmesi ýerli — hiç zat internete gitmeýär.
 */
import {
  ArrowUpRight,
  Info,
  Keyboard,
  Languages,
  Moon,
  Palette,
  Send,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { useSettingsStore, type Theme } from "../store/settings";
import { LANG_OPTIONS, useDeviceInside, useT } from "../lib/i18n";
import { cx } from "../lib/utils";
import { TiniLogo } from "../components/Logo";

/** Bölüm gabygy: nyşan + at + içerki okard */
function SettingsCard({
  icon,
  title,
  sub,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  sub?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-line bg-elev/30 p-5">
      <div className="mb-4 flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-elev text-mist">
          {icon}
        </span>
        <div className="min-w-0">
          <h2 className="text-[14px] font-bold">{title}</h2>
          {sub && <p className="mt-0.5 text-[12px] text-dust">{sub}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

export function SettingsView() {
  const t = useT();
  const deviceInside = useDeviceInside();
  const language = useSettingsStore((s) => s.language);
  const theme = useSettingsStore((s) => s.theme);
  const setLanguage = useSettingsStore((s) => s.setLanguage);
  const setTheme = useSettingsStore((s) => s.setTheme);

  const themeOptions: Array<{ id: Theme; icon: React.ReactNode; label: string }> = [
    { id: "light", icon: <Sun size={16} />, label: t("theme.light") },
    { id: "dark", icon: <Moon size={16} />, label: t("theme.dark") },
  ];

  const shortcuts: Array<{ keys: string[]; label: string }> = [
    { keys: ["Boşluk"], label: t("kbd.play") },
    { keys: ["←", "→"], label: t("kbd.seek") },
    { keys: ["↑", "↓"], label: t("kbd.volume") },
    { keys: ["M"], label: t("kbd.mute") },
    { keys: ["Ctrl", "←/→"], label: t("kbd.track") },
    { keys: ["/"], label: t("kbd.search") },
  ];

  return (
    <div className="animate-fade-up mx-auto w-full max-w-[720px] space-y-4 px-6 pb-12 pt-6">
      {/* Telefon: baş ekrana goşmak barada maglumat (diňe kiçi ekranda) */}
      <div className="rounded-2xl border border-line bg-elev/30 p-4 sm:hidden">
        <h2 className="text-[13px] font-bold">{t("m.addToHome")}</h2>
        <p className="mt-1 text-[12px] leading-relaxed text-mist">{t("m.mobileNote")}</p>
      </div>

      {/* Dil */}
      <SettingsCard icon={<Languages size={16} />} title={t("set.lang")} sub={t("set.langSub")}>
        <div className="flex flex-wrap gap-2">
          {LANG_OPTIONS.map((opt) => (
            <button
              key={opt.code}
              type="button"
              onClick={() => setLanguage(opt.code)}
              className={cx(
                "rounded-full border px-4 py-2 text-[13px] font-semibold transition-colors",
                language === opt.code
                  ? "border-accent/60 bg-accent/10 text-accent"
                  : "border-line bg-elev/60 text-mist hover:border-white/20 hover:text-fog"
              )}
            >
              {opt.native}
            </button>
          ))}
        </div>
      </SettingsCard>

      {/* Tema */}
      <SettingsCard icon={<Palette size={16} />} title={t("set.theme")} sub={t("set.themeSub")}>
        <div className="grid grid-cols-2 gap-3">
          {themeOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setTheme(opt.id)}
              className={cx(
                "flex items-center gap-3 rounded-xl border p-3 text-left transition-colors",
                theme === opt.id
                  ? "border-accent/60 bg-accent/10"
                  : "border-line bg-elev/60 hover:border-white/20"
              )}
            >
              {/* Kiçi önden görnüş tübäki */}
              <span
                className={cx(
                  "flex h-10 w-14 shrink-0 items-center justify-center rounded-lg ring-1",
                  opt.id === "light" ? "bg-white ring-black/10" : "bg-[#121216] ring-white/10"
                )}
              >
                <span className={cx(opt.id === "light" ? "text-neutral-500" : "text-[#1ed760]")}>
                  {opt.icon}
                </span>
              </span>
              <span
                className={cx(
                  "text-[13px] font-semibold",
                  theme === opt.id ? "text-fog" : "text-mist"
                )}
              >
                {opt.label}
              </span>
            </button>
          ))}
        </div>
      </SettingsCard>

      {/* Habarlaşmak — Telegram */}
      <SettingsCard icon={<Send size={16} />} title={t("set.contact")} sub={t("set.contactSub")}>
        <a
          href="https://t.me/qblex"
          target="_blank"
          rel="noopener noreferrer"
          className="group flex items-center gap-3 rounded-xl border border-line bg-elev/60 p-3.5 transition-colors hover:border-accent/40"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#229ED9]/15 text-[#229ED9]">
            <Send size={17} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13.5px] font-bold">@qblex</span>
            <span className="block text-[11.5px] text-dust">t.me/qblex</span>
          </span>
          <span className="flex items-center gap-1.5 text-[12px] font-semibold text-mist transition-colors group-hover:text-accent">
            {t("set.open")}
            <ArrowUpRight size={14} />
          </span>
        </a>
      </SettingsCard>

      {/* Klawiatura gysga ýollary */}
      <SettingsCard icon={<Keyboard size={16} />} title={t("set.keys")}>
        <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {shortcuts.map((s, i) => (
            <li
              key={i}
              className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-[12.5px]"
            >
              <span className="text-mist">{s.label}</span>
              <span className="flex items-center gap-1">
                {s.keys.map((k) => (
                  <kbd key={k} className="kbd">
                    {k}
                  </kbd>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </SettingsCard>

      {/* Hakynda */}
      <SettingsCard icon={<Info size={16} />} title={t("set.about")}>
        <div className="flex items-center gap-3">
          <TiniLogo className="h-11 w-11 rounded-xl" title="TINI" />
          <div>
            <div className="text-[14px] font-extrabold tracking-tight">TINI</div>
            <div className="text-[12px] text-dust">{t("set.version")}</div>
          </div>
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-[12px] leading-relaxed text-mist">
          <ShieldCheck size={13} className="shrink-0 text-accent/80" />
          {t("set.aboutSub", { deviceInside })}
        </p>
      </SettingsCard>
    </div>
  );
}
