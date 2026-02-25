"use client";

import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import type { StreamingSource } from "@/lib/types";

interface StreamingProvidersProps {
  tmdbId: number;
  mediaType: "movie" | "tv";
}

const PROVIDER_BRANDS: Record<
  string,
  { bg: string; border: string; dot: string }
> = {
  Netflix:            { bg: "bg-red-50 dark:bg-red-950/30",    border: "border-red-200/60 dark:border-red-800/30 hover:border-red-300 dark:hover:border-red-700/50",     dot: "bg-[#E50914]" },
  Hulu:               { bg: "bg-green-50 dark:bg-green-950/30", border: "border-green-200/60 dark:border-green-800/30 hover:border-green-300 dark:hover:border-green-700/50", dot: "bg-[#1CE783]" },
  "Disney+":          { bg: "bg-blue-50 dark:bg-blue-950/30",   border: "border-blue-200/60 dark:border-blue-800/30 hover:border-blue-300 dark:hover:border-blue-700/50",   dot: "bg-[#113CCF]" },
  "Disney Plus":      { bg: "bg-blue-50 dark:bg-blue-950/30",   border: "border-blue-200/60 dark:border-blue-800/30 hover:border-blue-300 dark:hover:border-blue-700/50",   dot: "bg-[#113CCF]" },
  "HBO Max":          { bg: "bg-purple-50 dark:bg-purple-950/30", border: "border-purple-200/60 dark:border-purple-800/30 hover:border-purple-300 dark:hover:border-purple-700/50", dot: "bg-[#B537F2]" },
  Max:                { bg: "bg-blue-50 dark:bg-blue-950/30",   border: "border-blue-200/60 dark:border-blue-800/30 hover:border-blue-300 dark:hover:border-blue-700/50",   dot: "bg-[#002BE7]" },
  "Amazon Prime Video": { bg: "bg-cyan-50 dark:bg-cyan-950/30", border: "border-cyan-200/60 dark:border-cyan-800/30 hover:border-cyan-300 dark:hover:border-cyan-700/50", dot: "bg-[#00A8E1]" },
  "Prime Video":      { bg: "bg-cyan-50 dark:bg-cyan-950/30",   border: "border-cyan-200/60 dark:border-cyan-800/30 hover:border-cyan-300 dark:hover:border-cyan-700/50", dot: "bg-[#00A8E1]" },
  "Apple TV+":        { bg: "bg-zinc-100 dark:bg-zinc-800/30",  border: "border-zinc-200/60 dark:border-zinc-700/30 hover:border-zinc-300 dark:hover:border-zinc-600/50",  dot: "bg-zinc-800 dark:bg-zinc-300" },
  "Apple TV Plus":    { bg: "bg-zinc-100 dark:bg-zinc-800/30",  border: "border-zinc-200/60 dark:border-zinc-700/30 hover:border-zinc-300 dark:hover:border-zinc-600/50",  dot: "bg-zinc-800 dark:bg-zinc-300" },
  Peacock:            { bg: "bg-yellow-50 dark:bg-yellow-950/30", border: "border-yellow-200/60 dark:border-yellow-800/30 hover:border-yellow-300 dark:hover:border-yellow-700/50", dot: "bg-[#F4C724]" },
  "Paramount+":       { bg: "bg-blue-50 dark:bg-blue-950/30",   border: "border-blue-200/60 dark:border-blue-800/30 hover:border-blue-300 dark:hover:border-blue-700/50",   dot: "bg-[#0064FF]" },
  "Paramount Plus":   { bg: "bg-blue-50 dark:bg-blue-950/30",   border: "border-blue-200/60 dark:border-blue-800/30 hover:border-blue-300 dark:hover:border-blue-700/50",   dot: "bg-[#0064FF]" },
  Tubi:               { bg: "bg-orange-50 dark:bg-orange-950/30", border: "border-orange-200/60 dark:border-orange-800/30 hover:border-orange-300 dark:hover:border-orange-700/50", dot: "bg-[#FA382F]" },
  Crunchyroll:        { bg: "bg-orange-50 dark:bg-orange-950/30", border: "border-orange-200/60 dark:border-orange-800/30 hover:border-orange-300 dark:hover:border-orange-700/50", dot: "bg-[#F47521]" },
  "Fubo TV":          { bg: "bg-red-50 dark:bg-red-950/30",     border: "border-red-200/60 dark:border-red-800/30 hover:border-red-300 dark:hover:border-red-700/50",      dot: "bg-[#C5393A]" },
  Starz:              { bg: "bg-amber-50 dark:bg-amber-950/30",  border: "border-amber-200/60 dark:border-amber-800/30 hover:border-amber-300 dark:hover:border-amber-700/50", dot: "bg-[#D4A017]" },
  Showtime:           { bg: "bg-red-50 dark:bg-red-950/30",     border: "border-red-200/60 dark:border-red-800/30 hover:border-red-300 dark:hover:border-red-700/50",      dot: "bg-[#B7152B]" },
  MUBI:               { bg: "bg-rose-50 dark:bg-rose-950/30",   border: "border-rose-200/60 dark:border-rose-800/30 hover:border-rose-300 dark:hover:border-rose-700/50",   dot: "bg-[#DE1E3D]" },
};

const DEFAULT_BRAND = {
  bg: "bg-zinc-100 dark:bg-zinc-800/80",
  border: "border-zinc-200/60 dark:border-zinc-700/50 hover:border-zinc-300 dark:hover:border-zinc-600",
  dot: "bg-zinc-400 dark:bg-zinc-500",
};

function getBrand(service: string) {
  return PROVIDER_BRANDS[service] || DEFAULT_BRAND;
}

function groupByType(results: StreamingSource[]) {
  const groups: Record<string, StreamingSource[]> = {};
  for (const item of results) {
    const label =
      item.streamingType === "subscription"
        ? "Stream"
        : item.streamingType === "rent"
        ? "Rent"
        : item.streamingType === "buy"
        ? "Buy"
        : item.streamingType === "free"
        ? "Free"
        : "Other";
    if (!groups[label]) groups[label] = [];
    groups[label].push(item);
  }
  return groups;
}

function StreamingProviders({ tmdbId, mediaType }: StreamingProvidersProps) {
  const [results, setResults] = useState<StreamingSource[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch(
          `/api/streaming?tmdb_id=${tmdbId}&media_type=${mediaType}`
        );
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (!cancelled) setResults(data.results || []);
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [tmdbId, mediaType]);

  if (loading) {
    return (
      <div>
        <h3 className="font-serif text-2xl text-zinc-900 dark:text-zinc-100 mb-4">
          Where to Watch
        </h3>
        <div className="flex gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-10 w-28 rounded-lg bg-zinc-200/50 dark:bg-zinc-800/50 animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div>
        <h3 className="font-serif text-2xl text-zinc-900 dark:text-zinc-100 mb-4">
          Where to Watch
        </h3>
        <p className="text-sm text-zinc-500">
          Streaming info not available. Check your local providers for
          availability.
        </p>
      </div>
    );
  }

  const grouped = groupByType(results);
  const order = ["Free", "Stream", "Rent", "Buy", "Other"];

  return (
    <div>
      <h3 className="font-serif text-2xl text-zinc-900 dark:text-zinc-100 mb-4">
        Where to Watch
      </h3>
      <div className="space-y-4">
        {order.map((type) => {
          const items = grouped[type];
          if (!items || items.length === 0) return null;
          return (
            <div key={type}>
              <p className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-2">
                {type}
              </p>
              <div className="flex flex-wrap gap-2">
                {items.map((item, i) => {
                  const brand = getBrand(item.service);
                  return (
                    <a
                      key={`${item.service}-${i}`}
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        "inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm font-medium transition-all duration-200",
                        "text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100",
                        brand.bg,
                        brand.border
                      )}
                    >
                      <span
                        className={cn(
                          "w-2 h-2 rounded-full shrink-0",
                          brand.dot
                        )}
                      />
                      {item.service}
                      {item.price && (
                        <span className="text-zinc-500 text-xs">
                          {item.price}
                        </span>
                      )}
                      <ExternalLink className="h-3 w-3 opacity-40" />
                    </a>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export { StreamingProviders };
