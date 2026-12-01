/**
 * Programma köýjügi.
 *  - Masaüstü: üç bölüm (çep menü + içerik + nobat paneli) we aşaky pleýer.
 *  - Telefon : üst zolak + içerik + mini-pleýer + 4 sekme; menü / nobat /
 *              “Häzir çalýar” doly ekran sahypalar hökmünde açylýar.
 * Iki görnüş hem şol bir mağazalary we görnüş komponentlerini ulanýar.
 */
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useUiStore } from "./store/ui";
import { useSettingsStore } from "./store/settings";
import { initMediaSession } from "./audio/mediaSession";
import { bootstrapApp } from "./lib/bootstrap";
import { useKeyboardShortcuts } from "./hooks/useKeyboard";
import { useIsMobile } from "./hooks/useMedia";
import { Sidebar } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
import { PlayerBar } from "./components/PlayerBar";
import { QueuePanel } from "./components/QueuePanel";
import { Toasts } from "./components/Toasts";
import { BottomNav, MiniPlayer, MobileDrawer, NowPlayingSheet } from "./components/MobileChrome";
import { HomeView } from "./views/Home";
import { LibraryView } from "./views/Library";
import { SearchView } from "./views/SearchView";
import { SettingsView } from "./views/Settings";
import { PlaylistView } from "./views/PlaylistView";
import { AlbumView, ArtistView, FavoritesView } from "./views/DetailViews";
import type { View } from "./types";

/** Görnüş → içerik deňleşdirilmesi */
function ViewSwitch({ view }: { view: View }) {
  switch (view.kind) {
    case "library":
      return <LibraryView tab={view.tab ?? "songs"} />;
    case "search":
      return <SearchView />;
    case "settings":
      return <SettingsView />;
    case "playlist":
      return <PlaylistView playlistId={view.playlistId} />;
    case "favorites":
      return <FavoritesView />;
    case "album":
      return <AlbumView albumKey={view.albumKey} />;
    case "artist":
      return <ArtistView artistName={view.artistName} />;
    case "home":
    default:
      return <HomeView />;
  }
}

export default function App() {
  const view = useUiStore((s) => s.view);
  const queueOpen = useUiStore((s) => s.queueOpen);
  const theme = useSettingsStore((s) => s.theme);
  const isMobile = useIsMobile();

  // Telefon sahypalary üçin ýerli ýagdaý (mağaza gerek däl)
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [nowPlayingOpen, setNowPlayingOpen] = useState(false);

  useKeyboardShortcuts();

  useEffect(() => {
    void bootstrapApp();
    initMediaSession();
  }, []);

  // Tema: CSS tokenleri çalşyr + telefon status zolagynyň reňkini täzele
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute("content", theme === "light" ? "#ffffff" : "#09090c");
  }, [theme]);

  // Bir sahypa saýlananda çekmejäni awtomatiki ýap
  useEffect(() => {
    setDrawerOpen(false);
  }, [view]);

  const viewKey = useMemo(() => {
    switch (view.kind) {
      case "playlist":
        return `playlist-${view.playlistId}`;
      case "album":
        return `album-${view.albumKey}`;
      case "artist":
        return `artist-${view.artistName}`;
      case "library":
        return `library-${view.tab ?? "songs"}`;
      default:
        return view.kind;
    }
  }, [view]);

  /** Içerik sütuny (iki görnüş üçin umumy) */
  const content = (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={viewKey}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.14, ease: "easeOut" }}
      >
        <ViewSwitch view={view} />
      </motion.div>
    </AnimatePresence>
  );

  /* ---------------- Telefon görnüşi ---------------- */
  if (isMobile) {
    return (
      <div
        className="flex h-full flex-col overflow-hidden bg-ink"
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <TopBar compact onMenu={() => setDrawerOpen(true)} />
        <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{content}</main>
        <MiniPlayer onOpen={() => setNowPlayingOpen(true)} />
        <BottomNav />

        <AnimatePresence>
          {drawerOpen && <MobileDrawer key="drawer" onClose={() => setDrawerOpen(false)} />}
        </AnimatePresence>
        <AnimatePresence>
          {queueOpen && <QueuePanel key="queue" mobile />}
        </AnimatePresence>
        <AnimatePresence>
          {nowPlayingOpen && (
            <NowPlayingSheet key="now-playing" onClose={() => setNowPlayingOpen(false)} />
          )}
        </AnimatePresence>
        <Toasts />
      </div>
    );
  }

  /* ---------------- Masaüstü görnüşi ---------------- */
  return (
    <div className="flex h-full flex-col gap-2 overflow-hidden p-2">
      <div className="flex min-h-0 flex-1 gap-2">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl bg-panel">
          <TopBar />
          <main className="min-h-0 flex-1 overflow-y-auto">{content}</main>
        </div>
        <AnimatePresence>{queueOpen && <QueuePanel key="queue" />}</AnimatePresence>
      </div>
      <PlayerBar />
      <Toasts />
    </div>
  );
}
