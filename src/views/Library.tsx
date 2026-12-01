/**
 * Kitaphana görnüşi: Aýdymlar / Albomlar / Aýdymçylar sahypalary.
 * Aýdymlar tablisi tertipleme dolandyryşlary bilen gelýär.
 */
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, MicVocal } from "lucide-react";
import type { LibraryTab, Track } from "../types";
import { useAlbums, useArtists, useLibraryStore } from "../store/library";
import { useUiStore } from "../store/ui";
import { AlbumCard } from "../components/Cards";
import { TrackList } from "../components/TrackList";
import { useT } from "../lib/i18n";
import type { MsgKey } from "../lib/i18n-dict";
import { cx } from "../lib/utils";

type SortKey = "addedAt" | "title" | "artist" | "album" | "duration";

const SORT_LABELS: Array<{ key: SortKey; msg: MsgKey }> = [
  { key: "addedAt", msg: "lib.sortAdded" },
  { key: "title", msg: "lib.sortTitle" },
  { key: "artist", msg: "lib.sortArtist" },
  { key: "album", msg: "lib.sortAlbum" },
  { key: "duration", msg: "lib.sortDuration" },
];

function compare(a: Track, b: Track, key: SortKey): number {
  switch (key) {
    case "duration":
      return a.duration - b.duration;
    case "addedAt":
      return a.addedAt - b.addedAt;
    case "title":
      return a.title.localeCompare(b.title);
    case "artist":
      return a.artist.localeCompare(b.artist);
    case "album":
      return a.album.localeCompare(b.album);
  }
}

export function LibraryView({ tab }: { tab: LibraryTab }) {
  const t = useT();
  const navigate = useUiStore((s) => s.navigate);
  const tracks = useLibraryStore((s) => s.tracks);
  const albums = useAlbums();
  const artists = useArtists();
  const [sortKey, setSortKey] = useState<SortKey>("addedAt");
  const [sortDir, setSortDir] = useState<1 | -1>(-1);

  const sortedIds = useMemo(() => {
    const copy = tracks.slice().sort((a, b) => compare(a, b, sortKey) * sortDir);
    return copy.map((x) => x.id);
  }, [tracks, sortKey, sortDir]);

  const tabs: Array<{ id: LibraryTab; label: string }> = [
    { id: "songs", label: t("lib.tabSongs") },
    { id: "albums", label: t("lib.tabAlbums") },
    { id: "artists", label: t("lib.tabArtists") },
  ];

  return (
    <div className="animate-fade-up px-6 pb-10 pt-5">
      {/* Sahypalar */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {tabs.map((tab2) => (
          <button
            key={tab2.id}
            type="button"
            onClick={() => navigate({ kind: "library", tab: tab2.id })}
            className={cx(
              "rounded-full px-4 py-1.5 text-[12.5px] font-semibold transition-colors",
              tab === tab2.id ? "bg-fog text-ink" : "bg-elev text-mist hover:bg-hover hover:text-fog"
            )}
          >
            {tab2.label}
          </button>
        ))}

        {/* Tertip dolandyryşlary (diňe aýdymlar sahypasynda) */}
        {tab === "songs" && (
          <div className="ml-auto hidden items-center gap-1 text-[12px] sm:flex">
            <span className="mr-1 text-dust">{t("lib.sort")}</span>
            {SORT_LABELS.map((s) => {
              const active = sortKey === s.key;
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => {
                    if (active) setSortDir((d) => (d === 1 ? -1 : 1));
                    else {
                      setSortKey(s.key);
                      setSortDir(s.key === "addedAt" ? -1 : 1);
                    }
                  }}
                  className={cx(
                    "flex items-center gap-1 rounded-full px-2.5 py-1 transition-colors",
                    active ? "bg-hover text-accent" : "text-dust hover:text-mist"
                  )}
                >
                  {t(s.msg)}
                  {active && (sortDir === 1 ? <ArrowUp size={11} /> : <ArrowDown size={11} />)}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {tab === "songs" && (
        <TrackList
          trackIds={sortedIds}
          context={{ kind: "all" }}
          emptyHint={t("lib.emptyHint")}
        />
      )}

      {tab === "albums" && (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-2.5">
          {albums.map((a) => (
            <AlbumCard key={a.key} album={a} />
          ))}
        </div>
      )}

      {tab === "artists" && (
        <div className="flex flex-col">
          {artists.map((name) => {
            const count = tracks.filter((x) => x.artist === name).length;
            return (
              <button
                key={name}
                type="button"
                onClick={() => navigate({ kind: "artist", artistName: name })}
                className="flex items-center gap-4 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-hover/70"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-elev ring-1 ring-line">
                  <MicVocal size={17} className="text-mist" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[13.5px] font-semibold">{name}</span>
                  <span className="block text-[11.5px] text-dust">
                    {t("count.tracks", { count })}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
