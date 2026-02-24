"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { formatRating } from "@/lib/utils";
import { posterSizes, type Movie } from "@/lib/types";
import { Skeleton } from "@/components/ui/Skeleton";

function PosterCanvas() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const fetchMovies = useCallback(
    async (pageNum: number) => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          page: pageNum.toString(),
          sort_by: "popularity.desc",
        });
        const res = await fetch(`/api/tmdb/discover?${params}`);
        if (!res.ok) throw new Error("Fetch failed");
        const data = await res.json();

        const newMovies = (data.results as Movie[]).filter(
          (m) => m.poster_path
        );

        setMovies((prev) => {
          const existingIds = new Set(prev.map((m) => m.id));
          const unique = newMovies.filter((m) => !existingIds.has(m.id));
          return [...prev, ...unique];
        });
        setHasMore(data.page < data.total_pages && data.page < 10);
      } catch {
        // Silently fail
      }
      setLoading(false);
    },
    []
  );

  useEffect(() => {
    fetchMovies(1);
  }, [fetchMovies]);

  // Infinite scroll
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !loading && hasMore) {
          setPage((p) => {
            const next = p + 1;
            fetchMovies(next);
            return next;
          });
        }
      },
      { rootMargin: "400px" }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loading, hasMore, fetchMovies]);

  return (
    <section className="px-6 md:px-10 lg:px-16 xl:px-20 py-8">
      <h2 className="font-serif text-2xl md:text-3xl text-zinc-900 dark:text-white mb-6">
        Explore Everything
      </h2>

      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-2">
        {movies.map((movie, i) => (
          <Link href={`/movie/${movie.id}`} key={movie.id}>
            <motion.div
              className="relative group overflow-hidden rounded-lg aspect-[2/3]"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{
                duration: 0.4,
                delay: Math.min(i * 0.02, 0.5),
              }}
            >
              <Image
                src={`${posterSizes.large}${movie.poster_path}`}
                alt={movie.title || "Movie"}
                fill
                sizes="(max-width: 640px) 33vw, (max-width: 768px) 25vw, (max-width: 1024px) 20vw, (max-width: 1280px) 16vw, 12.5vw"
                className="object-cover transition-all duration-500 group-hover:scale-110 group-hover:brightness-110"
              />

              {/* Hover overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
                <div className="absolute bottom-0 inset-x-0 p-3">
                  <p className="text-sm font-medium text-white leading-tight line-clamp-2">
                    {movie.title}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    {movie.vote_average > 0 && (
                      <span className="text-xs text-amber-400 font-semibold">
                        {formatRating(movie.vote_average)}
                      </span>
                    )}
                    {movie.release_date && (
                      <span className="text-xs text-zinc-400">
                        {new Date(movie.release_date).getFullYear()}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </Link>
        ))}

        {loading &&
          Array.from({ length: 8 }).map((_, i) => (
            <div key={`skel-${i}`}>
              <Skeleton className="w-full aspect-[2/3] rounded-lg" />
            </div>
          ))}
      </div>

      {/* Infinite scroll sentinel */}
      <div ref={sentinelRef} className="h-4" />

      {!hasMore && movies.length > 0 && (
        <p className="text-center text-zinc-600 text-sm py-8">
          You&apos;ve reached the end.
        </p>
      )}
    </section>
  );
}

export { PosterCanvas };
