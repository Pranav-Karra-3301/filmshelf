"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { Play, Plus, Check, CheckCircle, Clock, Star } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { DetailSkeleton } from "@/components/ui/Skeleton";
import { CastSection } from "@/components/features/CastSection";
import { SimilarTitles } from "@/components/features/SimilarTitles";
import { StreamingProviders } from "@/components/features/StreamingProviders";
import { VideoPlayer } from "@/components/features/VideoPlayer";
import { useAuth } from "@/lib/context/AuthContext";
import { addToWatchlist, removeFromWatchlist, isInWatchlist, updateWatchlistItem } from "@/lib/firebase";
import {
  formatRating,
  formatRuntime,
  formatYear,
  formatDate,
  formatCurrency,
  getRatingColor,
} from "@/lib/utils";
import { backdropSizes, posterSizes } from "@/lib/types";
import type { MovieDetail, Video, WatchlistItem } from "@/lib/types";

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] as const },
  }),
};

export default function MovieDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const [movie, setMovie] = useState<MovieDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [watchlistItem, setWatchlistItem] = useState<WatchlistItem | null>(null);
  const [actionLoading, setActionLoading] = useState<"watchlist" | "watched" | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const { user } = useAuth();

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const res = await fetch(`/api/tmdb/movie?id=${id}`);
        if (!res.ok) throw new Error();
        const data: MovieDetail = await res.json();
        if (!cancelled) setMovie(data);
      } catch {
        /* handled by empty state */
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (!movie || !user) {
      setWatchlistItem(null);
      return;
    }
    isInWatchlist(user.uid, movie.id, "movie").then(setWatchlistItem);
  }, [movie, user]);

  const handleWatchlistToggle = async () => {
    if (!movie || !user) return;
    setActionError(null);
    setActionLoading("watchlist");
    try {
      if (watchlistItem) {
        await removeFromWatchlist(user.uid, watchlistItem.id);
        setWatchlistItem(null);
      } else {
        await addToWatchlist(user.uid, {
          mediaId: movie.id,
          mediaType: "movie",
          title: movie.title,
          posterPath: movie.poster_path,
          voteAverage: movie.vote_average,
          status: "want_to_watch",
        });
        const updated = await isInWatchlist(user.uid, movie.id, "movie");
        setWatchlistItem(updated);
      }
    } catch {
      setActionError("Couldn’t update watchlist. Try again.");
    } finally {
      setActionLoading(null);
    }
  };

  const handleMarkWatched = async () => {
    if (!movie || !user) return;
    setActionError(null);
    setActionLoading("watched");
    try {
      if (watchlistItem) {
        await updateWatchlistItem(user.uid, watchlistItem.id, { status: "watched" });
        const updated = await isInWatchlist(user.uid, movie.id, "movie");
        setWatchlistItem(updated);
      } else {
        await addToWatchlist(user.uid, {
          mediaId: movie.id,
          mediaType: "movie",
          title: movie.title,
          posterPath: movie.poster_path,
          voteAverage: movie.vote_average,
          status: "watched",
        });
        const updated = await isInWatchlist(user.uid, movie.id, "movie");
        setWatchlistItem(updated);
      }
    } catch {
      setActionError("Couldn’t mark as watched. Try again.");
    } finally {
      setActionLoading(null);
    }
  };

  // Find YouTube trailer
  const trailer: Video | undefined = movie?.videos?.results?.find(
    (v) => v.site === "YouTube" && (v.type === "Trailer" || v.type === "Teaser")
  );

  // Director
  const director = movie?.credits?.crew?.find((c) => c.job === "Director");

  if (loading) {
    return (
      <div className="px-4 md:px-8 pt-24">
        <DetailSkeleton />
      </div>
    );
  }

  if (!movie) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-zinc-500 text-lg">Movie not found.</p>
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Backdrop */}
      <div className="relative w-full h-[50vh] md:h-[80vh] overflow-hidden">
        {movie.backdrop_path ? (
          <Image
            src={`${backdropSizes.original}${movie.backdrop_path}`}
            alt={movie.title}
            fill
            priority
            sizes="100vw"
            className="object-cover object-top"
          />
        ) : (
          <div className="absolute inset-0 bg-zinc-900" />
        )}
        {/* Gradient overlays */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-transparent to-transparent" />
        {/* Page bg blend at very bottom */}
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-stone-50 dark:to-[#0a0a0b]" />
      </div>


      {/* Content overlapping backdrop */}
      <div className="relative max-w-7xl mx-auto px-4 md:px-8 -mt-[200px] md:-mt-[320px] z-10">
        <div className="flex flex-col md:flex-row gap-8">
          {/* Poster */}
          <motion.div
            className="flex-shrink-0 mx-auto md:mx-0"
            variants={fadeUp}
            initial="hidden"
            animate="show"
            custom={0}
          >
            <div className="relative w-[200px] md:w-[300px] aspect-[2/3] rounded-2xl overflow-hidden shadow-2xl border border-zinc-800">
              {movie.poster_path ? (
                <Image
                  src={`${posterSizes.large}${movie.poster_path}`}
                  alt={movie.title}
                  fill
                  priority
                  sizes="300px"
                  className="object-cover"
                />
              ) : (
                <div className="absolute inset-0 bg-zinc-900 flex items-center justify-center text-zinc-600">
                  No Poster
                </div>
              )}
            </div>
          </motion.div>

          {/* Info */}
          <div className="flex-1 min-w-0 pt-4">
            <motion.h1
              className="font-serif text-4xl md:text-5xl lg:text-6xl text-zinc-50 leading-tight"
              variants={fadeUp}
              initial="hidden"
              animate="show"
              custom={1}
            >
              {movie.title}
            </motion.h1>

            {movie.tagline && (
              <motion.p
                className="text-zinc-400 italic text-lg mt-2"
                variants={fadeUp}
                initial="hidden"
                animate="show"
                custom={1.5}
              >
                {movie.tagline}
              </motion.p>
            )}

            {/* Meta row */}
            <motion.div
              className="flex flex-wrap items-center gap-3 mt-4"
              variants={fadeUp}
              initial="hidden"
              animate="show"
              custom={2}
            >
              {movie.vote_average > 0 && (
                <div
                  className={`inline-flex items-center gap-1 text-sm font-bold ${getRatingColor(
                    movie.vote_average
                  )}`}
                >
                  <Star className="h-4 w-4 fill-current" />
                  {formatRating(movie.vote_average)}
                </div>
              )}
              {movie.runtime > 0 && (
                <span className="text-sm text-zinc-400 flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {formatRuntime(movie.runtime)}
                </span>
              )}
              <span className="text-sm text-zinc-400">
                {formatYear(movie.release_date)}
              </span>
              {movie.genres?.map((g) => (
                <Badge key={g.id} variant="genre" size="sm">
                  {g.name}
                </Badge>
              ))}
            </motion.div>

            {/* Overview */}
            {movie.overview && (
              <motion.p
                className="text-zinc-300 text-base leading-relaxed mt-6 max-w-2xl"
                variants={fadeUp}
                initial="hidden"
                animate="show"
                custom={3}
              >
                {movie.overview}
              </motion.p>
            )}

            {/* Director */}
            {director && (
              <motion.p
                className="text-sm text-zinc-500 mt-4"
                variants={fadeUp}
                initial="hidden"
                animate="show"
                custom={3.5}
              >
                Directed by{" "}
                <span className="text-zinc-300">{director.name}</span>
              </motion.p>
            )}

            {/* Action buttons */}
            <motion.div
              className="flex flex-wrap gap-3 mt-6"
              variants={fadeUp}
              initial="hidden"
              animate="show"
              custom={4}
            >
              <Button
                variant={watchlistItem ? "secondary" : "primary"}
                icon={watchlistItem ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                onClick={handleWatchlistToggle}
                disabled={!user}
                loading={actionLoading === "watchlist"}
              >
                {watchlistItem ? "In Watchlist" : "Add to Watchlist"}
              </Button>

              <Button
                variant="secondary"
                icon={<CheckCircle className="h-4 w-4" />}
                onClick={handleMarkWatched}
                disabled={!user}
                loading={actionLoading === "watched"}
              >
                {watchlistItem?.status === "watched" ? "Watched" : "Mark as Watched"}
              </Button>

              {trailer && (
                <Button
                  variant="secondary"
                  icon={<Play className="h-4 w-4" />}
                  onClick={() => setTrailerOpen(true)}
                >
                  Watch Trailer
                </Button>
              )}
              {actionError && (
                <p className="w-full text-sm text-red-500 dark:text-red-400 mt-1">{actionError}</p>
              )}
              {!user && (
                <p className="w-full text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                  <Link href="/login" className="underline hover:text-amber-500 dark:hover:text-amber-400">
                    Sign in
                  </Link>{" "}
                  to add to your watchlist and mark as watched.
                </p>
              )}
            </motion.div>

            {/* Extra info */}
            <motion.div
              className="flex flex-wrap gap-x-8 gap-y-2 mt-8 text-sm text-zinc-500"
              variants={fadeUp}
              initial="hidden"
              animate="show"
              custom={4.5}
            >
              {movie.release_date && (
                <div>
                  <span className="text-zinc-400">Release:</span>{" "}
                  {formatDate(movie.release_date)}
                </div>
              )}
              {movie.budget > 0 && (
                <div>
                  <span className="text-zinc-400">Budget:</span>{" "}
                  {formatCurrency(movie.budget)}
                </div>
              )}
              {movie.revenue > 0 && (
                <div>
                  <span className="text-zinc-400">Revenue:</span>{" "}
                  {formatCurrency(movie.revenue)}
                </div>
              )}
              {movie.status && (
                <div>
                  <span className="text-zinc-400">Status:</span> {movie.status}
                </div>
              )}
            </motion.div>
          </div>
        </div>

        {/* Sections below */}
        <div className="mt-16 space-y-12 pb-4">
          {/* Cast */}
          {movie.credits?.cast?.length > 0 && (
            <CastSection cast={movie.credits.cast} />
          )}

          {/* Streaming */}
          <StreamingProviders tmdbId={movie.id} mediaType="movie" />

          {/* Similar */}
          {movie.similar?.results?.length > 0 && (
            <SimilarTitles
              items={movie.similar.results}
              title="Similar Movies"
              mediaType="movie"
            />
          )}

          {/* Recommendations */}
          {movie.recommendations?.results?.length > 0 && (
            <SimilarTitles
              items={movie.recommendations.results}
              title="Recommended"
              mediaType="movie"
            />
          )}
        </div>
      </div>

      {/* Trailer modal */}
      {trailer && (
        <VideoPlayer
          videoKey={trailer.key}
          isOpen={trailerOpen}
          onClose={() => setTrailerOpen(false)}
        />
      )}
    </div>
  );
}
