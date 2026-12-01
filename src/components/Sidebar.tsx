/**
 * Çep gapdal panel: alamaty, nawigasiýa, halanlar, sanawlar,
 * birikdirilen papkalar we skanirleme ýagdaýy.
 * Ähli tekstler i18n arkaly gelýär.
 */
import {
  FolderPlus,
  HardDrive,
  Heart,
  Home,
  LibraryBig,
  Link2,
  ListMusic,
  Loader2,
  Music,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useLibraryStore, type FolderStatus } from "../store/library";
import { useUiStore } from "../store/ui";
import { addFilesFlow, addFolderFlow, reconnectFolderFlow, removeFolderFlow } from "../lib/libraryActions";
import { useDeviceInside, useT } from "../lib/i18n";
import { cx } from "../lib/utils";
import { TiniLogo } from "./Logo";

function NavItem({
  icon,
  label,
  active,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] font-semibold transition-colors",
        active ? "bg-hover text-fog" : "text-mist hover:text-fog"
      )}
    >
      {icon}
      {label}
    </button>
  );
}

function SectionLabel({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="mb-1.5 mt-5 flex items-center justify-between px-3">
      <span className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-dust">{children}</span>
      {right}
    </div>
  );
}

export function Sidebar({ fluid = false }: { fluid?: boolean }) {
  const t = useT();
  const deviceInside = useDeviceInside();
  const view = useUiStore((s) => s.view);
  const navigate = useUiStore((s) => s.navigate);
  const toast = useUiStore((s) => s.toast);
  const playlists = useLibraryStore((s) => s.playlists);
  const folders = useLibraryStore((s) => s.folders);
  const folderStatus = useLibraryStore((s) => s.folderStatus);
  const favorites = useLibraryStore((s) => s.favorites);
  const scanProgress = useLibraryStore((s) => s.scanProgress);
  const createPlaylist = useLibraryStore((s) => s.createPlaylist);
  const deletePlaylist = useLibraryStore((s) => s.deletePlaylist);

  const onCreatePlaylist = () => {
    const id = createPlaylist(t("sidebar.myPlaylist", { n: playlists.length + 1 }));
    navigate({ kind: "playlist", playlistId: id });
  };

  const statusDot = (status?: FolderStatus) =>
    cx(
      "h-1.5 w-1.5 shrink-0 rounded-full",
      status === "ready" && "bg-accent",
      status === "needs-permission" && "bg-amber-400",
      (status === "missing" || !status) && "bg-red-400/70"
    );

  return (
    <aside
      className={cx(
        "flex shrink-0 flex-col overflow-hidden rounded-2xl bg-panel",
        fluid ? "h-full w-full" : "w-[264px]"
      )}
    >
      {/* Alamaty */}
      <div className="flex items-center gap-2.5 px-4 pb-2 pt-4">
        <TiniLogo className="h-9 w-9 rounded-xl" title="TINI" />
        <div>
          <div className="text-[15px] font-extrabold tracking-tight">TINI</div>
          <div className="text-[9.5px] font-semibold uppercase tracking-[0.18em] text-dust">
            {t("brand.tagline")}
          </div>
        </div>
      </div>

      {/* Esasy nawigasiýa */}
      <nav className="flex flex-col gap-0.5 px-2">
        <NavItem
          icon={<Home size={17} />}
          label={t("nav.home")}
          active={view.kind === "home"}
          onClick={() => navigate({ kind: "home" })}
        />
        <NavItem
          icon={<Search size={17} />}
          label={t("nav.search")}
          active={view.kind === "search"}
          onClick={() => navigate({ kind: "search" })}
        />
        <NavItem
          icon={<LibraryBig size={17} />}
          label={t("nav.library")}
          active={view.kind === "library"}
          onClick={() => navigate({ kind: "library", tab: "songs" })}
        />
        <NavItem
          icon={<Settings size={17} />}
          label={t("nav.settings")}
          active={view.kind === "settings"}
          onClick={() => navigate({ kind: "settings" })}
        />
      </nav>

      <div className="mx-4 my-3 h-px bg-line" />

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-2 pb-2">
        {/* Halanlar */}
        <button
          type="button"
          onClick={() => navigate({ kind: "favorites" })}
          className={cx(
            "flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors",
            view.kind === "favorites" ? "bg-hover text-fog" : "text-mist hover:text-fog"
          )}
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-violet-600 via-indigo-600 to-indigo-900">
            <Heart size={16} fill="currentColor" className="text-white/90" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[13px] font-semibold">{t("sidebar.favorites")}</span>
            <span className="block text-[11px] text-dust">
              {t("count.tracks", { count: favorites.length })}
            </span>
          </span>
        </button>

        {/* Sanawlar */}
        <SectionLabel
          right={
            <button
              type="button"
              title={t("sidebar.newPlaylist")}
              aria-label={t("sidebar.newPlaylist")}
              onClick={onCreatePlaylist}
              className="rounded-full p-1 text-dust transition-colors hover:bg-hover hover:text-fog"
            >
              <Plus size={15} />
            </button>
          }
        >
          {t("sidebar.playlists")}
        </SectionLabel>
        {playlists.length === 0 && (
          <button
            type="button"
            onClick={onCreatePlaylist}
            className="mx-1 rounded-lg border border-dashed border-line px-3 py-2.5 text-left text-[12px] text-dust transition-colors hover:border-fog/25 hover:text-mist"
          >
            {t("sidebar.firstPlaylist")}
          </button>
        )}
        {playlists.map((p) => (
          <div
            key={p.id}
            className={cx(
              "group flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors",
              view.kind === "playlist" && view.playlistId === p.id
                ? "bg-hover text-fog"
                : "text-mist hover:text-fog"
            )}
          >
            <button
              type="button"
              onClick={() => navigate({ kind: "playlist", playlistId: p.id })}
              className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-elev">
                <ListMusic size={15} className="text-dust" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-medium">{p.name}</span>
                <span className="block text-[11px] text-dust">
                  {t("count.tracks", { count: p.trackIds.length })}
                </span>
              </span>
            </button>
            <button
              type="button"
              title={t("pl.delete")}
              aria-label={t("pl.delete")}
              onClick={() => {
                deletePlaylist(p.id);
                toast(t("pl.deleted", { name: p.name }));
                if (view.kind === "playlist" && view.playlistId === p.id) navigate({ kind: "home" });
              }}
              className="rounded-full p-1.5 text-dust opacity-0 transition-colors hover:text-red-400 group-hover:opacity-100"
            >
              <Trash2 size={13} />
            </button>
          </div>
        ))}

        {/* Papkalar */}
        <SectionLabel>{t("sidebar.folders")}</SectionLabel>
        {folders.map((f) => (
          <div
            key={f.id}
            className="group flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-mist transition-colors hover:text-fog"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-elev">
              <HardDrive size={14} className="text-dust" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5">
                <span className={statusDot(folderStatus[f.id])} />
                <span className="truncate text-[12.5px] font-medium">{f.name}</span>
              </span>
              <span className="block text-[10.5px] text-dust">
                {t("count.tracks", { count: f.trackCount })}
              </span>
            </span>
            <span className="flex shrink-0 items-center opacity-0 transition-opacity group-hover:opacity-100">
              {folderStatus[f.id] === "needs-permission" ? (
                <button
                  type="button"
                  title={t("sidebar.reconnect")}
                  aria-label={t("sidebar.reconnect")}
                  onClick={() => void reconnectFolderFlow(f.id)}
                  className="rounded-full p-1.5 text-amber-400 transition-colors hover:bg-hover"
                >
                  <Link2 size={13} />
                </button>
              ) : (
                <button
                  type="button"
                  title={t("sidebar.rescan")}
                  aria-label={t("sidebar.rescan")}
                  onClick={() => void reconnectFolderFlow(f.id)}
                  className="rounded-full p-1.5 text-dust transition-colors hover:bg-hover hover:text-fog"
                >
                  <RefreshCw size={13} />
                </button>
              )}
              <button
                type="button"
                title={t("sidebar.removeFolder")}
                aria-label={t("sidebar.removeFolder")}
                onClick={() => {
                  removeFolderFlow(f.id);
                  toast(t("t.removedFolder", { name: f.name }));
                }}
                className="rounded-full p-1.5 text-dust transition-colors hover:bg-hover hover:text-red-400"
              >
                <Trash2 size={13} />
              </button>
            </span>
          </div>
        ))}
        <button
          type="button"
          onClick={() => void addFolderFlow()}
          className="mt-1.5 flex w-full items-center gap-2.5 rounded-lg border border-dashed border-line px-3 py-2.5 text-[12.5px] font-semibold text-mist transition-colors hover:border-accent/50 hover:text-accent"
        >
          <FolderPlus size={15} />
          {t("sidebar.addFolder")}
        </button>
        {/* Telefon üçin esasy usul: birnäçe ses faýlyny saýla */}
        <button
          type="button"
          onClick={() => void addFilesFlow()}
          title={t("m.addFilesTitle")}
          className="mt-1.5 flex w-full items-center gap-2.5 rounded-lg border border-dashed border-line px-3 py-2.5 text-[12.5px] font-semibold text-mist transition-colors hover:border-accent/50 hover:text-accent"
        >
          <Music size={15} />
          {t("m.addFiles")}
        </button>
      </div>

      {/* Aşaky ýagdaý sebiti */}
      <div className="border-t border-line px-4 py-3">
        {scanProgress ? (
          <div>
            <div className="mb-1.5 flex items-center justify-between text-[11px] text-mist">
              <span className="flex items-center gap-1.5">
                <Loader2 size={12} className="animate-spin text-accent" />
                {t("sidebar.scanning")}
              </span>
              <span className="tnum">
                {scanProgress.done}/{scanProgress.total}
              </span>
            </div>
            <div className="h-1 overflow-hidden rounded-full bg-fog/10">
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-300"
                style={{
                  width: `${
                    scanProgress.total > 0
                      ? Math.round((scanProgress.done / scanProgress.total) * 100)
                      : 20
                  }%`,
                }}
              />
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-[11px] text-dust">
            <ShieldCheck size={13} className="text-accent/80" />
            {t("sidebar.offlineNote", { deviceInside })}
          </div>
        )}
      </div>
    </aside>
  );
}
