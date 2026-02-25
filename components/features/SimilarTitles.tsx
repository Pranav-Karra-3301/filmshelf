"use client";

import Link from "next/link";
import { PosterCard } from "@/components/ui/PosterCard";
import { ScrollRow } from "@/components/ui/ScrollRow";
import { getTitle, getReleaseDate, formatYear } from "@/lib/utils";
import type { Movie, TVShow } from "@/lib/types";

interface SimilarTitlesProps {
  items: Movie[] | TVShow[];
  title: string;
  mediaType: "movie" | "tv";
}

function SimilarTitles({ items, title, mediaType }: SimilarTitlesProps) {
  if (!items || items.length === 0) return null;

  const visible = items.slice(0, 20);

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        {items.length > 10 && (
          <Link
            href={`/search?q=${encodeURIComponent(title)}`}
            className="text-sm text-amber-500 hover:text-amber-400 transition-colors"
          >
            See More
          </Link>
        )}
      </div>
      <ScrollRow title={title}>
        {visible.map((item) => (
          <PosterCard
            key={item.id}
            id={item.id}
            title={getTitle(item)}
            posterPath={item.poster_path}
            rating={item.vote_average}
            mediaType={mediaType}
            year={formatYear(getReleaseDate(item))}
          />
        ))}
      </ScrollRow>
    </div>
  );
}

export { SimilarTitles };
