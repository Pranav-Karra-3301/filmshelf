"use client";

import { Suspense, useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Search, Film, Tv, Layers, ChevronDown } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { PosterCard } from "@/components/ui/PosterCard";
import { PosterCardSkeleton } from "@/components/ui/Skeleton";
import { getTitle, getReleaseDate, formatYear, getMediaType, cn } from "@/lib/utils";
import type { MediaItem, TMDBResponse } from "@/lib/types";

type FilterTab = "all" | "movie" | "tv";

const tabs: { key: FilterTab; label: string; icon: typeof Layers }[] = [
  { key: "all", label: "All", icon: Layers },
  { key: "movie", label: "Movies", icon: Film },
  { key: "tv", label: "TV Shows", icon: Tv },
];

const SMART_GENRE_CHIPS = [
  { label: "Action", genreId: 28 },
  { label: "Comedy", genreId: 35 },
  { label: "Drama", genreId: 18 },
  { label: "Horror", genreId: 27 },
  { label: "Sci-Fi", genreId: 878 },
  { label: "Romance", genreId: 10749 },
  { label: "Thriller", genreId: 53 },
  { label: "Animation", genreId: 16 },
  { label: "Documentary", genreId: 99 },
  { label: "Fantasy", genreId: 14 },
  { label: "Crime", genreId: 80 },
  { label: "Mystery", genreId: 9648 },
];

interface SearchApiResponse {
  movies: MediaItem[];
  tvShows: MediaItem[];
  results: MediaItem[];
  totalResults: number;
  query_understanding?: {
    humanReadable?: string;
  };
}

const container = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.04 },
  },
};

const item = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35 } },
};

function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialQuery = searchParams.get("q") || "";
  const initialGenre = searchParams.get("genre");

  const initialAI = searchParams.get("ai") === "true";

  const [query, setQuery] = useState(initialQuery);
  const [movies, setMovies] = useState<MediaItem[]>([]);
  const [tvShows, setTvShows] = useState<MediaItem[]>([]);
  const [trending, setTrending] = useState<MediaItem[]>([]);
  const [filter, setFilter] = useState<FilterTab>("all");
  const [loading, setLoading] = useState(!!initialQuery);
  const [hasSearched, setHasSearched] = useState(false);
  const [interpretation, setInterpretation] = useState("");
  const [showDetails, setShowDetails] = useState(false);
  const [activeGenres, setActiveGenres] = useState<Set<number>>(() => {
    const s = new Set<number>();
    if (initialGenre) s.add(Number(initialGenre));
    return s;
  });

  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    if (!initialQuery && inputRef.current) {
      inputRef.current.focus();
    }
  }, [initialQuery]);

  useEffect(() => {
    async function loadTrending() {
      try {
        const res = await fetch("/api/tmdb/trending?media_type=all&time_window=week");
        if (!res.ok) return;
        const data: TMDBResponse<MediaItem> = await res.json();
        setTrending(
          data.results
            .filter((r) => r.media_type === "movie" || r.media_type === "tv")
            .slice(0, 10)
        );
      } catch {
        /* ignore */
      }
    }
    loadTrending();
  }, []);

  const search = useCallback(
    async (q: string, opts?: { genreFilter?: Set<number>; useFull?: boolean }) => {
      const genreFilter = opts?.genreFilter;
      const useFull = opts?.useFull ?? false;
      const currentRequestId = ++requestIdRef.current;

      if (!q.trim() && (!genreFilter || genreFilter.size === 0)) {
        setMovies([]);
        setTvShows([]);
        setHasSearched(false);
        setInterpretation("");
        return;
      }

      setLoading(true);
      const genres = genreFilter || activeGenres;

      try {
        const params = new URLSearchParams();
        if (q.trim()) params.set("q", q.trim());
        if (genres.size > 0) params.set("genres", Array.from(genres).join(","));
        params.set("mode", useFull ? "full" : "typeahead");
        params.set("semantic", useFull ? "auto" : "off");
        const res = await fetch(`/api/search?${params.toString()}`);
        if (!res.ok) throw new Error();

        const data: SearchApiResponse = await res.json();
        if (currentRequestId !== requestIdRef.current) return;

        setMovies(data.movies || []);
        setTvShows(data.tvShows || []);
        setInterpretation(data.query_understanding?.humanReadable || "");
        setHasSearched(true);
      } catch {
        if (currentRequestId !== requestIdRef.current) return;
        setMovies([]);
        setTvShows([]);
      } finally {
        if (currentRequestId !== requestIdRef.current) return;
        setLoading(false);
      }
    },
    [activeGenres]
  );

  const handleInputChange = (value: string) => {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      const params = new URLSearchParams();
      if (value.trim()) params.set("q", value.trim());
      router.replace(`/search${value.trim() ? `?${params}` : ""}`);
      search(value);
    }, 300);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && query.trim()) {
      e.preventDefault();
      if (debounceRef.current) clearTimeout(debounceRef.current);
      // Don't router.replace here — it causes re-render that kills the fetch
      search(query, { useFull: true });
    }
  };

  const toggleGenreChip = (genreId: number) => {
    setActiveGenres((prev) => {
      const next = new Set(prev);
      if (next.has(genreId)) next.delete(genreId);
      else next.add(genreId);
      search(query, { genreFilter: next });
      return next;
    });
  };

  useEffect(() => {
    if (initialQuery || (initialGenre && activeGenres.size > 0)) {
      search(initialQuery, { genreFilter: activeGenres, useFull: initialAI });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Filter results by media type tab
  const allResults = [...movies, ...tvShows];
  const filtered =
    filter === "all"
      ? allResults
      : filter === "movie"
        ? movies
        : tvShows;

  return (
    <div className="px-4 md:px-8 pt-24 pb-12 max-w-7xl mx-auto">
      {/* Search input */}
      <div className="mb-4">
        <Input
          ref={inputRef}
          icon={<Search className="h-5 w-5" />}
          placeholder="Type to search, press Enter for full search..."
          value={query}
          onChange={(e) => handleInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          className="!rounded-2xl !py-3.5 !text-base !bg-[#141416] !border-zinc-800"
        />
      </div>

      {/* Smart genre filter chips */}
      <div className="mb-5 flex flex-wrap gap-2">
        {SMART_GENRE_CHIPS.map((chip) => {
          const active = activeGenres.has(chip.genreId);
          return (
            <button
              key={chip.genreId}
              onClick={() => toggleGenreChip(chip.genreId)}
              className={cn(
                "inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-medium transition-all duration-200 cursor-pointer",
                active
                  ? "bg-amber-500 text-black"
                  : "bg-zinc-800/80 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-700/80"
              )}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* Media type filter tabs */}
      {hasSearched && allResults.length > 0 && (
        <div className="flex gap-2 mb-6">
          {tabs.map((tab) => {
            const active = filter === tab.key;
            const Icon = tab.icon;
            const count =
              tab.key === "all"
                ? allResults.length
                : tab.key === "movie"
                  ? movies.length
                  : tvShows.length;
            return (
              <button
                key={tab.key}
                onClick={() => setFilter(tab.key)}
                className={cn(
                  "inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 cursor-pointer",
                  active
                    ? "bg-amber-500 text-black"
                    : "bg-zinc-800/80 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-700/80"
                )}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
                <span className="text-xs opacity-70">({count})</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Collapsible search details */}
      {!loading && hasSearched && interpretation && (
        <div className="mb-4">
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="flex items-center gap-1.5 text-xs text-zinc-600 hover:text-zinc-400 transition-colors cursor-pointer"
          >
            <ChevronDown
              className={cn(
                "h-3 w-3 transition-transform duration-200",
                showDetails && "rotate-180"
              )}
            />
            Search details
          </button>
          {showDetails && (
            <p className="mt-1.5 text-xs text-zinc-500 pl-4 border-l border-zinc-800">
              {interpretation}
            </p>
          )}
        </div>
      )}

      {/* Loading state */}
      {loading && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {Array.from({ length: 10 }).map((_, i) => (
            <PosterCardSkeleton key={i} className="!w-full" />
          ))}
        </div>
      )}

      {/* Main results grid */}
      {!loading && hasSearched && filtered.length > 0 && (
        <motion.div
          className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4"
          variants={container}
          initial="hidden"
          animate="show"
          key={`${query}-${filter}-${Array.from(activeGenres).join(",")}`}
        >
          {filtered.map((result) => (
            <motion.div key={`${result.media_type}-${result.id}`} variants={item}>
              <PosterCard
                id={result.id}
                title={getTitle(result)}
                posterPath={result.poster_path}
                rating={result.vote_average}
                mediaType={getMediaType(result)}
                year={formatYear(getReleaseDate(result))}
                className="!w-full"
              />
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* No results state */}
      {!loading && hasSearched && filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-20 h-20 rounded-full bg-zinc-800/50 flex items-center justify-center mb-6">
            <Search className="h-8 w-8 text-zinc-600" />
          </div>
          <p className="text-xl text-zinc-300 font-medium mb-2">
            No results found for &ldquo;{query}&rdquo;
          </p>
          <p className="text-sm text-zinc-500">
            Try a different search term, genre, or mood.
          </p>
        </div>
      )}

      {/* Idle state with trending */}
      {!loading && !hasSearched && activeGenres.size === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-20 h-20 rounded-full bg-zinc-800/50 flex items-center justify-center mb-6">
            <Search className="h-8 w-8 text-amber-500/60" />
          </div>
          <p className="text-xl text-zinc-300 font-medium mb-2">
            Search
          </p>
          <p className="text-sm text-zinc-500 mb-10">
            Search by title, genre, decade, mood, or describe what you want to watch.
          </p>

          {trending.length > 0 && (
            <div className="w-full max-w-4xl">
              <p className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-4">
                Trending this week
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                {trending.map((t) => (
                  <PosterCard
                    key={`${t.media_type}-${t.id}`}
                    id={t.id}
                    title={getTitle(t)}
                    posterPath={t.poster_path}
                    rating={t.vote_average}
                    mediaType={getMediaType(t)}
                    year={formatYear(getReleaseDate(t))}
                    className="!w-full"
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SearchFallback() {
  return (
    <div className="px-4 md:px-8 pt-24 pb-12 max-w-7xl mx-auto">
      <div className="mb-6 h-14 bg-zinc-800/50 rounded-2xl animate-pulse" />
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {Array.from({ length: 10 }).map((_, i) => (
          <PosterCardSkeleton key={i} className="!w-full" />
        ))}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<SearchFallback />}>
      <SearchContent />
    </Suspense>
  );
}
