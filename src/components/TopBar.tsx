/**
 * Üst zolak: kontekst boýunça at + dessine gözleg öýjügi.
 * Electron'da penjire süýşürme sebiti hökmünde hem bellenilýär.
 */
import { Menu as MenuIcon, Search, X } from "lucide-react";
import { useUiStore } from "../store/ui";
import { useLibraryStore } from "../store/library";
import { useT } from "../lib/i18n";
import { cx } from "../lib/utils";

export function TopBar({
  compact = false,
  onMenu,
}: {
  compact?: boolean;
  onMenu?: () => void;
}) {
  const t = useT();
  const view = useUiStore((s) => s.view);
  const searchQuery = useUiStore((s) => s.searchQuery);
  const setSearchQuery = useUiStore((s) => s.setSearchQuery);
  const navigate = useUiStore((s) => s.navigate);
  const playlists = useLibraryStore((s) => s.playlists);
  const tracks = useLibraryStore((s) => s.tracks);

  // Görnüşe görä at
  let title = t("view.home");
  if (view.kind === "library") title = t("view.library");
  else if (view.kind === "search") title = t("view.search");
  else if (view.kind === "settings") title = t("view.settings");
  else if (view.kind === "favorites") title = t("view.favorites");
  else if (view.kind === "album") title = t("view.album");
  else if (view.kind === "artist") title = t("view.artist");
  else if (view.kind === "playlist") {
    title = playlists.find((p) => p.id === view.playlistId)?.name ?? t("view.playlist");
  }

  return (
    <header
      className={cx(
        "drag-region flex h-[52px] shrink-0 items-center gap-2 border-b border-line",
        compact ? "pl-1 pr-3" : "pl-5 pr-4"
      )}
    >
      {/* Mobil: çekmeje menýuny açýan duwme */}
      {onMenu && (
        <button
          type="button"
          aria-label={t("m.menu")}
          title={t("m.menu")}
          onClick={onMenu}
          className="no-drag flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-mist transition-colors hover:bg-hover hover:text-fog"
        >
          <MenuIcon size={19} />
        </button>
      )}

      {!compact && (
        <div className="flex min-w-0 flex-1 items-baseline gap-2.5">
          <h1 className="truncate text-[13px] font-bold uppercase tracking-[0.18em] text-dust">
            {title}
          </h1>
          {view.kind === "library" && (
            <span className="tnum text-[11.5px] font-medium text-dust/70">
              {t("count.tracks", { count: tracks.length })}
            </span>
          )}
        </div>
      )}

      <div className={cx("no-drag relative", compact ? "min-w-0 flex-1" : "w-64")}>
        <Search
          size={14}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-dust"
        />
        <input
          id="tini-search"
          type="text"
          value={searchQuery}
          spellCheck={false}
          placeholder={t("topbar.placeholder")}
          onFocus={() => navigate({ kind: "search" })}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            if (view.kind !== "search") navigate({ kind: "search" });
          }}
          className="w-full rounded-full border border-line bg-elev/70 py-[7px] pl-9 pr-8 text-[13px] text-fog outline-none transition-colors placeholder:text-dust focus:border-accent/50 focus:bg-elev"
        />
        {searchQuery && (
          <button
            type="button"
            aria-label={t("topbar.clear")}
            onClick={() => setSearchQuery("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-dust transition-colors hover:text-fog"
          >
            <X size={13} />
          </button>
        )}
      </div>
    </header>
  );
}
