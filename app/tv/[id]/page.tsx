"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { Play, Plus, Check, CheckCircle, Star, Calendar, Tv2, ChevronDown } from "lucide-react";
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
  formatYear,
  formatDate,
  getRatingColor,
} from "@/lib/utils";
import { backdropSizes, posterSizes } from "@/lib/types";
import type { TVShowDetail, Video, Season, WatchlistItem } from "@/lib/types";

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] as const },
  }),
};

function SeasonCard({ season }: { season: Season }) {
  return (
    <div className="flex gap-4 p-4 rounded-xl bg-white dark:bg-zinc-900/60 border border-zinc-200/50 dark:border-zinc-800/50">
      <div className="relative w-[80px] aspect-[2/3] rounded-lg overflow-hidden bg-zinc-200 dark:bg-zinc-800 flex-shrink-0">
        {season.poster_path ? (
          <Image
            src={`${posterSizes.small}${season.poster_path}`}
            alt={season.name}
            fill
            sizes="80px"
            className="object-cover"
          />
        ) : (
          <div className="flex items-center justify-center w-full h-full text-zinc-600">
            <Tv2 className="h-6 w-6" />
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-200">{season.name}</p>
        <div className="flex items-center gap-3 mt-1 text-xs text-zinc-500">
          <span>{season.episode_count} episodes</span>
          {season.air_date && (
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {formatYear(season.air_date)}
            </span>
          )}
        </div>
        {season.overview && (
          <p className="text-xs text-zinc-400 mt-2 line-clamp-2">
            {season.overview}
          </p>
        )}
      </div>
    </div>
  );
}

export default function TVDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const [show, setShow] = useState<TVShowDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [watchlistItem, setWatchlistItem] = useState<WatchlistItem | null>(null);
  const [seasonsExpanded, setSeasonsExpanded] = useState(false);
  const [actionLoading, setActionLoading] = useState<"watchlist" | "watched" | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const { user } = useAuth();

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const res = await fetch(`/api/tmdb/tv?id=${id}`);
        if (!res.ok) throw new Error();
        const data: TVShowDetail = await res.json();
        if (!cancelled) setShow(data);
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
    if (!show || !user) {
      setWatchlistItem(null);
      return;
    }
    isInWatchlist(user.uid, show.id, "tv").then(setWatchlistItem);
  }, [show, user]);

  const handleWatchlistToggle = async () => {
    if (!show || !user) return;
    setActionError(null);
    setActionLoading("watchlist");
    try {
      if (watchlistItem) {
        await removeFromWatchlist(user.uid, watchlistItem.id);
        setWatchlistItem(null);
      } else {
        await addToWatchlist(user.uid, {
          mediaId: show.id,
          mediaType: "tv",
          title: show.name,
          posterPath: show.poster_path,
          voteAverage: show.vote_average,
          status: "want_to_watch",
        });
        const updated = await isInWatchlist(user.uid, show.id, "tv");
        setWatchlistItem(updated);
      }
    } catch {
      setActionError("Couldn’t update watchlist. Try again.");
    } finally {
      setActionLoading(null);
    }
  };

  const handleMarkWatched = async () => {
    if (!show || !user) return;
    setActionError(null);
    setActionLoading("watched");
    try {
      if (watchlistItem) {
        await updateWatchlistItem(user.uid, watchlistItem.id, { status: "watched" });
        const updated = await isInWatchlist(user.uid, show.id, "tv");
        setWatchlistItem(updated);
      } else {
        await addToWatchlist(user.uid, {
          mediaId: show.id,
          mediaType: "tv",
          title: show.name,
          posterPath: show.poster_path,
          voteAverage: show.vote_average,
          status: "watched",
        });
        const updated = await isInWatchlist(user.uid, show.id, "tv");
        setWatchlistItem(updated);
      }
    } catch {
      setActionError("Couldn’t mark as watched. Try again.");
    } finally {
      setActionLoading(null);
    }
  };

  const trailer: Video | undefined = show?.videos?.results?.find(
    (v) => v.site === "YouTube" && (v.type === "Trailer" || v.type === "Teaser")
  );

  if (loading) {
    return (
      <div className="px-4 md:px-8 pt-24">
        <DetailSkeleton />
      </div>
    );
  }

  if (!show) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-zinc-500 text-lg">TV show not found.</p>
      </div>
    );
  }

  const visibleSeasons = show.seasons?.filter((s) => s.season_number > 0) || [];
  const displayedSeasons = seasonsExpanded
    ? visibleSeasons
    : visibleSeasons.slice(0, 4);

  return (
    <div className="relative">
      {/* Backdrop */}
      <div className="relative w-full h-[50vh] md:h-[80vh] overflow-hidden">
        {show.backdrop_path ? (
          <Image
            src={`${backdropSizes.original}${show.backdrop_path}`}
            alt={show.name}
            fill
            priority
            sizes="100vw"
            className="object-cover object-top"
          />
        ) : (
          <div className="absolute inset-0 bg-zinc-900" />
        )}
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
              {show.poster_path ? (
                <Image
                  src={`${posterSizes.large}${show.poster_path}`}
                  alt={show.name}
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
              {show.name}
            </motion.h1>

            {show.tagline && (
              <motion.p
                className="text-zinc-400 italic text-lg mt-2"
                variants={fadeUp}
                initial="hidden"
                animate="show"
                custom={1.5}
              >
                {show.tagline}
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
              {show.vote_average > 0 && (
                <div
                  className={`inline-flex items-center gap-1 text-sm font-bold ${getRatingColor(
                    show.vote_average
                  )}`}
                >
                  <Star className="h-4 w-4 fill-current" />
                  {formatRating(show.vote_average)}
                </div>
              )}
              <span className="text-sm text-zinc-400">
                {show.number_of_seasons} Season{show.number_of_seasons !== 1 ? "s" : ""}
              </span>
              <span className="text-sm text-zinc-400">
                {show.number_of_episodes} Episodes
              </span>
              <span className="text-sm text-zinc-400">
                {formatYear(show.first_air_date)}
              </span>
              {show.status && (
                <Badge variant="status" size="sm">
                  {show.status}
                </Badge>
              )}
              {show.genres?.map((g) => (
                <Badge key={g.id} variant="genre" size="sm">
                  {g.name}
                </Badge>
              ))}
            </motion.div>

            {/* Overview */}
            {show.overview && (
              <motion.p
                className="text-zinc-300 text-base leading-relaxed mt-6 max-w-2xl"
                variants={fadeUp}
                initial="hidden"
                animate="show"
                custom={3}
              >
                {show.overview}
              </motion.p>
            )}

            {/* Created by */}
            {show.created_by?.length > 0 && (
              <motion.p
                className="text-sm text-zinc-500 mt-4"
                variants={fadeUp}
                initial="hidden"
                animate="show"
                custom={3.5}
              >
                Created by{" "}
                <span className="text-zinc-300">
                  {show.created_by.map((c) => c.name).join(", ")}
                </span>
              </motion.p>
            )}

            {/* Networks */}
            {show.networks?.length > 0 && (
              <motion.div
                className="flex items-center gap-4 mt-4"
                variants={fadeUp}
                initial="hidden"
                animate="show"
                custom={3.8}
              >
                {show.networks.map((net) =>
                  net.logo_path ? (
                    <div
                      key={net.id}
                      className="relative h-6 w-16"
                      title={net.name}
                    >
                      <Image
                        src={`https://image.tmdb.org/t/p/w92${net.logo_path}`}
                        alt={net.name}
                        fill
                        sizes="64px"
                        className="object-contain brightness-0 invert opacity-60"
                      />
                    </div>
                  ) : (
                    <span key={net.id} className="text-xs text-zinc-500">
                      {net.name}
                    </span>
                  )
                )}
              </motion.div>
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
              {show.first_air_date && (
                <div>
                  <span className="text-zinc-400">First Aired:</span>{" "}
                  {formatDate(show.first_air_date)}
                </div>
              )}
              {show.status && (
                <div>
                  <span className="text-zinc-400">Status:</span> {show.status}
                </div>
              )}
            </motion.div>
          </div>
        </div>

        {/* Sections below */}
        <div className="mt-16 space-y-12 pb-4">
          {/* Seasons */}
          {visibleSeasons.length > 0 && (
            <div>
              <h3 className="font-serif text-2xl text-zinc-900 dark:text-zinc-100 mb-4">
                Seasons
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {displayedSeasons.map((season) => (
                  <SeasonCard key={season.id} season={season} />
                ))}
              </div>
              {visibleSeasons.length > 4 && !seasonsExpanded && (
                <button
                  onClick={() => setSeasonsExpanded(true)}
                  className="mt-3 inline-flex items-center gap-1 text-sm text-amber-500 hover:text-amber-400 transition-colors"
                >
                  Show all {visibleSeasons.length} seasons
                  <ChevronDown className="h-4 w-4" />
                </button>
              )}
            </div>
          )}

          {/* Cast */}
          {show.credits?.cast?.length > 0 && (
            <CastSection cast={show.credits.cast} />
          )}

          {/* Streaming */}
          <StreamingProviders tmdbId={show.id} mediaType="tv" />

          {/* Similar */}
          {show.similar?.results?.length > 0 && (
            <SimilarTitles
              items={show.similar.results}
              title="Similar Shows"
              mediaType="tv"
            />
          )}

          {/* Recommendations */}
          {show.recommendations?.results?.length > 0 && (
            <SimilarTitles
              items={show.recommendations.results}
              title="Recommended"
              mediaType="tv"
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
