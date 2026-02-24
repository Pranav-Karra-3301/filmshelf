"use client";

import { useState, useEffect } from "react";
import { HeroSection } from "@/components/features/HeroSection";
import { TrendingRow } from "@/components/features/TrendingRow";
import { GenreExplorer } from "@/components/features/GenreExplorer";
import { PosterCanvas } from "@/components/features/PosterCanvas";
import type { MediaItem, TMDBResponse } from "@/lib/types";

interface HomeData {
  trending: MediaItem[];
  topRated: MediaItem[];
  newReleases: MediaItem[];
}

async function fetchTMDB<T>(url: string): Promise<TMDBResponse<T> | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export default function HomePage() {
  const [data, setData] = useState<HomeData>({
    trending: [],
    topRated: [],
    newReleases: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [trendingRes, topRatedRes, newReleasesRes] = await Promise.all([
        fetchTMDB<MediaItem>(
          "/api/tmdb/trending?media_type=all&time_window=week"
        ),
        fetchTMDB<MediaItem>(
          "/api/tmdb/discover?media_type=movie&sort_by=vote_average.desc&vote_average_gte=7&page=1"
        ),
        fetchTMDB<MediaItem>(
          "/api/tmdb/trending?media_type=movie&time_window=day"
        ),
      ]);

      setData({
        trending: trendingRes?.results ?? [],
        topRated: topRatedRes?.results ?? [],
        newReleases: newReleasesRes?.results ?? [],
      });
      setLoading(false);
    }
    load();
  }, []);

  const heroItems = data.trending
    .filter((item) => item.backdrop_path)
    .slice(0, 5);

  return (
    <main className="min-h-screen">
      {/* Hero: full viewport, edge-to-edge, goes behind transparent nav */}
      <HeroSection items={heroItems} />


      {/* Content sections */}
      <div className="space-y-2">
        {/* Genre explorer cards */}
        <GenreExplorer />

        {/* Trending with rank numbers */}
        <TrendingRow
          title="Trending Now"
          items={data.trending}
          showRank
          loading={loading}
        />

        {/* Top Rated */}
        <TrendingRow
          title="Top Rated"
          items={data.topRated}
          loading={loading}
        />

        {/* New Releases */}
        <TrendingRow
          title="New Releases"
          items={data.newReleases}
          loading={loading}
        />
      </div>

      {/* Explore Everything - infinite mosaic */}
      <PosterCanvas />
    </main>
  );
}
