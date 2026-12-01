/**
 * Gözleg görnüşi: ýazylýan ýerde dessine süzülýän
 * aýdym/albom/aýdymçy netijeleri. Doly ýerli — tor ýok.
 */
import { useMemo } from "react";
import { Keyboard, MicVocal, SearchX } from "lucide-react";
import { useAlbums, useLibraryStore } from "../store/library";
import { useUiStore } from "../store/ui";
import { AlbumCard, Section } from "../components/Cards";
import { TrackList } from "../components/TrackList";
import { useT } from "../lib/i18n";

const MAX_SONGS = 12;
const MAX_CARDS = 8;

export function SearchView() {
  const t = useT();
  const query = useUiStore((s) => s.searchQuery).trim().toLowerCase();
  const tracks = useLibraryStore((s) => s.tracks);
  const albums = useAlbums();
  const navigate = useUiStore((s) => s.navigate);

  const songMatches = useMemo(() => {
    if (!query) return [];
    return tracks
      .filter(
        (x) =>
          x.title.toLowerCase().includes(query) ||
          x.artist.toLowerCase().includes(query) ||
          x.album.toLowerCase().includes(query)
      )
      .slice(0, MAX_SONGS);
  }, [tracks, query]);

  const albumMatches = useMemo(() => {
    if (!query) return [];
    return albums
      .filter(
        (a) =>
          a.name.toLowerCase().includes(query) || a.artist.toLowerCase().includes(query)
      )
      .slice(0, MAX_CARDS);
  }, [albums, query]);

  const artistMatches = useMemo(() => {
    if (!query) return [];
    const set = new Set(
      tracks.filter((x) => x.artist.toLowerCase().includes(query)).map((x) => x.artist)
    );
    return [...set].slice(0, MAX_CARDS);
  }, [tracks, query]);

  if (!query) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
        <Keyboard size={28} className="text-dust/70" strokeWidth={1.5} />
        <p className="max-w-xs text-[13px] leading-relaxed text-dust">
          {t("search.hint")}
          <br />
          {t("search.tipPrefix")} <kbd className="kbd">/</kbd> {t("search.tipSuffix")}
        </p>
      </div>
    );
  }

  const nothing =
    songMatches.length === 0 && albumMatches.length === 0 && artistMatches.length === 0;

  if (nothing) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
        <SearchX size={28} className="text-dust/70" strokeWidth={1.5} />
        <p className="text-[13px] text-dust">{t("search.noResults", { q: query })}</p>
      </div>
    );
  }

  return (
    <div className="animate-fade-up space-y-8 px-6 pb-10 pt-5">
      {songMatches.length > 0 && (
        <Section title={t("search.songs", { count: songMatches.length })}>
          <TrackList
            trackIds={songMatches.map((x) => x.id)}
            context={{ kind: "queue" }}
            header={false}
          />
        </Section>
      )}

      {albumMatches.length > 0 && (
        <Section title={t("lib.tabAlbums")}>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(148px,1fr))] gap-2.5">
            {albumMatches.map((a) => (
              <AlbumCard key={a.key} album={a} />
            ))}
          </div>
        </Section>
      )}

      {artistMatches.length > 0 && (
        <Section title={t("lib.tabArtists")}>
          <div className="flex flex-wrap gap-2">
            {artistMatches.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => navigate({ kind: "artist", artistName: name })}
                className="flex items-center gap-2 rounded-full border border-line bg-elev/60 px-4 py-2 text-[12.5px] font-semibold text-mist transition-colors hover:border-fog/25 hover:text-fog"
              >
                <MicVocal size={14} className="text-dust" />
                {name}
              </button>
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}
