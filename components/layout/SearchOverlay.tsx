"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  X,
  Loader2,
  Clock,
  TrendingUp,
  Star,
  Zap,
  Rocket,
  Laugh,
  Swords,
  ChevronDown,
} from "lucide-react";
import { useUIStore } from "@/lib/store";
import {
  cn,
  getTitle,
  getReleaseDate,
  formatYear,
  getMediaType,
} from "@/lib/utils";
import { type MediaItem, posterSizes } from "@/lib/types";

interface SearchApiResponse {
  movies: MediaItem[];
  tvShows: MediaItem[];
  people: { id: number; name: string; profile_path: string | null }[];
  results: MediaItem[];
  query_understanding?: {
    humanReadable?: string;
  };
}

const QUICK_CHIPS = [
  { label: "Trending", query: "trending popular", icon: TrendingUp },
  { label: "Top Rated", query: "best highest rated", icon: Star },
  { label: "New Releases", query: "newest latest 2020s", icon: Zap },
  { label: "Sci-Fi", query: "sci-fi movies", icon: Rocket },
  { label: "Comedy", query: "comedy movies", icon: Laugh },
  { label: "Action", query: "action movies", icon: Swords },
];

const RECENT_SEARCHES_KEY = "filmshelf_recent_searches";

function getRecentSearches(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveRecentSearch(query: string) {
  if (typeof window === "undefined") return;
  try {
    const existing = getRecentSearches();
    const filtered = existing.filter(
      (s) => s.toLowerCase() !== query.toLowerCase()
    );
    const updated = [query, ...filtered].slice(0, 5);
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage errors
  }
}

function removeRecentSearch(query: string) {
  if (typeof window === "undefined") return;
  try {
    const existing = getRecentSearches();
    const updated = existing.filter(
      (s) => s.toLowerCase() !== query.toLowerCase()
    );
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage errors
  }
}

export function SearchOverlay() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const searchOpen = useUIStore((s) => s.searchOpen);
  const closeSearch = useUIStore((s) => s.closeSearch);
  const toggleSearch = useUIStore((s) => s.toggleSearch);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<MediaItem[]>([]);
  const [interpretation, setInterpretation] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [showDetails, setShowDetails] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestIdRef = useRef(0);

  // Keyboard shortcut to open
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        toggleSearch();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [toggleSearch]);

  // Focus input when opened, load recent searches
  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      document.body.style.overflow = "hidden";
      setRecentSearches(getRecentSearches());
    } else {
      document.body.style.overflow = "";
      setQuery("");
      setResults([]);
      setInterpretation("");
      setSelectedIndex(0);
      setShowDetails(false);
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [searchOpen]);

  // Fast typeahead search.
  const fetchResults = useCallback(async (q: string) => {
    const requestId = ++requestIdRef.current;
    if (!q.trim()) {
      setResults([]);
      setInterpretation("");
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const params = new URLSearchParams({
        q: q.trim(),
        mode: "typeahead",
        semantic: "off",
      });
      const res = await fetch(`/api/search?${params.toString()}`);
      if (res.ok) {
        const data: SearchApiResponse = await res.json();
        if (requestId !== requestIdRef.current) return;
        const combined = [...(data.movies || []), ...(data.tvShows || [])];
        setResults(combined);
        setInterpretation(data.query_understanding?.humanReadable || "");
      }
    } catch {
      // Silently fail search
    } finally {
      if (requestId !== requestIdRef.current) return;
      setLoading(false);
    }
  }, []);

  // Debounced search
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!query.trim()) {
      setResults([]);
      setInterpretation("");
      return;
    }
    setLoading(true);
    debounceRef.current = setTimeout(() => fetchResults(query), 250);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, fetchResults]);

  // Scroll selected item into view
  useEffect(() => {
    if (resultsRef.current) {
      const selected = resultsRef.current.querySelector(
        `[data-index="${selectedIndex}"]`
      );
      selected?.scrollIntoView({ block: "nearest" });
    }
  }, [selectedIndex]);

  const visibleResults = results.slice(0, 12);

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      closeSearch();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(i + 1, visibleResults.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      if (visibleResults[selectedIndex]) {
        navigateToResult(visibleResults[selectedIndex]);
      } else if (query.trim()) {
        saveRecentSearch(query.trim());
        router.push(`/search?q=${encodeURIComponent(query.trim())}`);
        closeSearch();
      }
    }
  }

  function navigateToResult(item: MediaItem) {
    saveRecentSearch(query.trim());
    const mediaType = getMediaType(item);
    router.push(`/${mediaType}/${item.id}`);
    closeSearch();
  }

  function handleChipClick(chipQuery: string) {
    setQuery(chipQuery);
    setSelectedIndex(0);
  }

  function handleRecentClick(term: string) {
    setQuery(term);
    setSelectedIndex(0);
  }

  function handleRemoveRecent(e: React.MouseEvent, term: string) {
    e.stopPropagation();
    removeRecentSearch(term);
    setRecentSearches((prev) =>
      prev.filter((s) => s.toLowerCase() !== term.toLowerCase())
    );
  }

  const hasResults = results.length > 0;
  const showEmptyState = query.trim() && !loading && !hasResults;
  const showIdleState = !query.trim();

  return (
    <AnimatePresence>
      {searchOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-[100] flex items-start justify-center pt-[10vh]"
          onClick={closeSearch}
        >
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/80 backdrop-blur-md" />

          {/* Search panel */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl mx-4 bg-[#141416] border border-zinc-800/60 rounded-2xl shadow-2xl shadow-black/60 overflow-hidden"
          >
            {/* Input */}
            <div className="flex items-center gap-3 px-5 h-14 border-b border-zinc-800/40">
              <Search className="h-5 w-5 text-zinc-500 shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedIndex(0);
                }}
                onKeyDown={handleKeyDown}
                placeholder="Type to search, press Enter for full search..."
                className="flex-1 bg-transparent text-zinc-100 text-base placeholder:text-zinc-600 outline-none"
              />
              {loading && (
                <Loader2 className="h-4 w-4 text-zinc-500 animate-spin shrink-0" />
              )}
              <button
                onClick={closeSearch}
                className="p-1 rounded-md text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Quick-access chips (when idle) */}
            {showIdleState && (
              <div className="px-5 pt-4 pb-2">
                <p className="text-[11px] font-medium text-zinc-600 uppercase tracking-wider mb-2.5">
                  Quick search
                </p>
                <div className="flex flex-wrap gap-2">
                  {QUICK_CHIPS.map((chip) => {
                    const Icon = chip.icon;
                    return (
                      <button
                        key={chip.label}
                        onClick={() => handleChipClick(chip.query)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-zinc-400 bg-zinc-800/60 hover:bg-zinc-700/60 hover:text-zinc-200 transition-all duration-150 cursor-pointer"
                      >
                        <Icon className="h-3 w-3" />
                        {chip.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Recent searches (when idle) */}
            {showIdleState && recentSearches.length > 0 && (
              <div className="px-5 pt-3 pb-3">
                <p className="text-[11px] font-medium text-zinc-600 uppercase tracking-wider mb-2">
                  Recent
                </p>
                <div className="space-y-0.5">
                  {recentSearches.map((term) => (
                    <button
                      key={term}
                      onClick={() => handleRecentClick(term)}
                      className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-sm text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40 transition-colors cursor-pointer group"
                    >
                      <Clock className="h-3.5 w-3.5 text-zinc-600 shrink-0" />
                      <span className="flex-1 text-left truncate">
                        {term}
                      </span>
                      <button
                        onClick={(e) => handleRemoveRecent(e, term)}
                        className="p-0.5 rounded opacity-0 group-hover:opacity-100 hover:bg-zinc-700 transition-all cursor-pointer"
                      >
                        <X className="h-3 w-3 text-zinc-500" />
                      </button>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Poster grid results */}
            {hasResults && (
              <div ref={resultsRef} className="max-h-[420px] overflow-y-auto p-4">
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
                  {visibleResults.map((item, idx) => {
                    const title = getTitle(item);
                    const year = formatYear(getReleaseDate(item));
                    const mediaType = getMediaType(item);
                    return (
                      <Link
                        key={`${mediaType}-${item.id}`}
                        href={`/${mediaType}/${item.id}`}
                        data-index={idx}
                        onClick={() => {
                          saveRecentSearch(query.trim());
                          closeSearch();
                        }}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        className={cn(
                          "group block rounded-lg overflow-hidden transition-all duration-150",
                          idx === selectedIndex
                            ? "ring-2 ring-amber-500/60 scale-[1.03]"
                            : "hover:ring-1 hover:ring-zinc-700"
                        )}
                      >
                        <div className="relative aspect-[2/3] bg-zinc-900">
                          {item.poster_path ? (
                            <img
                              src={`${posterSizes.small}${item.poster_path}`}
                              alt={title}
                              className="w-full h-full object-cover"
                              loading="lazy"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-zinc-700">
                              <Search className="h-4 w-4" />
                            </div>
                          )}
                          {/* Title on hover */}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                            <div className="absolute bottom-0 inset-x-0 p-1.5">
                              <p className="text-[10px] text-white font-medium leading-tight line-clamp-2">
                                {title}
                              </p>
                              {year && (
                                <p className="text-[9px] text-zinc-400">
                                  {year}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>

                {/* View all results link */}
                {query.trim() && (
                  <button
                    onClick={() => {
                      saveRecentSearch(query.trim());
                      router.push(
                        `/search?q=${encodeURIComponent(query.trim())}`
                      );
                      closeSearch();
                    }}
                    className="w-full mt-3 py-2.5 rounded-lg text-sm font-medium text-amber-400 hover:bg-amber-500/10 transition-colors cursor-pointer text-center"
                  >
                    View all results for &ldquo;{query}&rdquo;
                  </button>
                )}

                {/* Collapsible search details */}
                {interpretation && (
                  <div className="mt-2">
                    <button
                      onClick={() => setShowDetails(!showDetails)}
                      className="flex items-center gap-1.5 text-[11px] text-zinc-600 hover:text-zinc-400 transition-colors cursor-pointer"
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
                      <p className="mt-1 text-[11px] text-zinc-600 pl-4">
                        {interpretation}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Empty state */}
            {showEmptyState && (
              <div className="px-5 py-10 text-center">
                <p className="text-sm text-zinc-500">
                  No results for &ldquo;{query}&rdquo;
                </p>
                <p className="text-xs text-zinc-600 mt-2">
                  Try a different term, genre, or mood
                </p>
              </div>
            )}

            {/* Footer */}
            <div className="flex items-center justify-between px-5 py-2.5 border-t border-zinc-800/40 text-[11px] text-zinc-600">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <kbd className="px-1 py-0.5 rounded bg-zinc-800/60 text-zinc-500">
                    &#8593;&#8595;
                  </kbd>
                  navigate
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="px-1 py-0.5 rounded bg-zinc-800/60 text-zinc-500">
                    &#9166;
                  </kbd>
                  full search
                </span>
              </div>
              <span className="flex items-center gap-1">
                <kbd className="px-1 py-0.5 rounded bg-zinc-800/60 text-zinc-500">
                  esc
                </kbd>
                close
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
