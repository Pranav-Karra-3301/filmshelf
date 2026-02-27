"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Film,
  Tv,
  Star,
  Clock,
  CheckCircle,
  ChevronDown,
  Loader2,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/lib/context/AuthContext";
import { useWatchlist } from "@/lib/hooks/useWatchlist";
import { Button, Rating, Modal } from "@/components/ui";
import { cn, formatRating, getRatingColor, getRatingBgColor } from "@/lib/utils";
import { posterSizes, type WatchlistItem } from "@/lib/types";

type MediaFilter = "all" | "movie" | "tv";
type SortKey = "recent" | "rating" | "title" | "year";

const sortOptions: { value: SortKey; label: string }[] = [
  { value: "recent", label: "Recently Watched" },
  { value: "rating", label: "Highest Rated" },
  { value: "title", label: "Title A-Z" },
];

export default function WatchedPage() {
  const { user, loading: authLoading } = useAuth();
  const { items, loading, update, remove } = useWatchlist("watched");
  const router = useRouter();

  const [filter, setFilter] = useState<MediaFilter>("all");
  const [sortBy, setSortBy] = useState<SortKey>("recent");
  const [sortOpen, setSortOpen] = useState(false);
  const [ratingItem, setRatingItem] = useState<WatchlistItem | null>(null);
  const [confirmRemoveItem, setConfirmRemoveItem] = useState<WatchlistItem | null>(null);

  const filtered = useMemo(() => {
    let subset = items;
    if (filter !== "all") {
      subset = items.filter((item) => item.mediaType === filter);
    }
    return [...subset].sort((a, b) => {
      switch (sortBy) {
        case "rating":
          return (b.rating ?? 0) - (a.rating ?? 0);
        case "title":
          return a.title.localeCompare(b.title);
        case "recent":
        default:
          return b.addedAt - a.addedAt;
      }
    });
  }, [items, filter, sortBy]);

  const stats = useMemo(() => {
    const movies = items.filter((i) => i.mediaType === "movie").length;
    const shows = items.filter((i) => i.mediaType === "tv").length;
    const rated = items.filter((i) => i.rating && i.rating > 0);
    const avgRating =
      rated.length > 0
        ? rated.reduce((sum, i) => sum + (i.rating ?? 0), 0) / rated.length
        : 0;
    const totalHours = Math.round((items.length * 120) / 60);
    return { movies, shows, avgRating, totalHours };
  }, [items]);

  const handleRate = (id: string, rating: number) => {
    update(id, { rating });
    setRatingItem(null);
  };

  const handleRemove = (id: string) => {
    remove(id);
    setConfirmRemoveItem(null);
  };

  if (authLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-500" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center p-8 text-center">
        <div className="mb-6 rounded-full bg-emerald-500/10 p-6">
          <CheckCircle className="h-12 w-12 text-emerald-500" />
        </div>
        <h2 className="font-serif text-3xl text-zinc-900 dark:text-zinc-100">
          Track your cinema journey
        </h2>
        <p className="mt-3 max-w-md text-zinc-500 leading-relaxed">
          Sign in to keep a record of every film and show you&apos;ve watched,
          rate them, and see your viewing stats.
        </p>
        <Button className="mt-6" onClick={() => router.push("/login")}>
          Sign In
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pt-24 pb-8 sm:px-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="font-serif text-4xl text-zinc-900 dark:text-zinc-100 mb-2">Watched</h1>
        <p className="text-zinc-500 dark:text-zinc-400">Your cinema history</p>
      </div>

      {/* Stats bar */}
      {!loading && items.length > 0 && (
        <div className="mb-8 flex gap-4 overflow-x-auto pb-2">
          {[
            { icon: Film, value: stats.movies, label: "Movies" },
            { icon: Tv, value: stats.shows, label: "Shows" },
            {
              icon: Star,
              value: stats.avgRating > 0 ? formatRating(stats.avgRating) : "--",
              label: "Avg Rating",
            },
            { icon: Clock, value: `${stats.totalHours}`, label: "Hours" },
          ].map(({ icon: Icon, value, label }) => (
            <div
              key={label}
              className="flex min-w-[150px] items-center gap-3 rounded-xl border border-zinc-200/50 dark:border-zinc-800/50 bg-white dark:bg-[#141416] p-4"
            >
              <div className="rounded-lg bg-zinc-100 dark:bg-zinc-800/50 p-2">
                <Icon className="h-5 w-5 text-zinc-400" />
              </div>
              <div>
                <p className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">{value}</p>
                <p className="text-xs text-zinc-500">{label}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Filter + Sort bar */}
      {!loading && items.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          {/* Filter pills */}
          <div className="flex gap-2">
            {(
              [
                { value: "all", label: "All" },
                { value: "movie", label: "Movies" },
                { value: "tv", label: "TV Shows" },
              ] as { value: MediaFilter; label: string }[]
            ).map((pill) => (
              <button
                key={pill.value}
                onClick={() => setFilter(pill.value)}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-medium transition-colors",
                  filter === pill.value
                    ? "bg-amber-500 text-black"
                    : "bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300"
                )}
              >
                {pill.label}
              </button>
            ))}
          </div>

          {/* Sort dropdown */}
          <div className="relative">
            <button
              onClick={() => setSortOpen(!sortOpen)}
              className="flex items-center gap-2 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-2 text-sm text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors"
            >
              {sortOptions.find((s) => s.value === sortBy)?.label}
              <ChevronDown className="h-4 w-4" />
            </button>
            {sortOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setSortOpen(false)}
                />
                <div className="absolute right-0 top-full z-20 mt-2 w-48 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#1a1a1d] shadow-xl shadow-black/10 dark:shadow-black/50 overflow-hidden">
                  {sortOptions.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => {
                        setSortBy(opt.value);
                        setSortOpen(false);
                      }}
                      className={cn(
                        "block w-full px-4 py-2.5 text-left text-sm transition-colors",
                        sortBy === opt.value
                          ? "text-amber-500 dark:text-amber-400 bg-amber-500/5"
                          : "text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-200"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-zinc-400" />
        </div>
      ) : items.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="flex flex-col items-center justify-center py-20 text-center"
        >
          <div className="mb-6 rounded-full bg-zinc-100 dark:bg-zinc-800/50 p-6">
            <CheckCircle className="h-10 w-10 text-zinc-400 dark:text-zinc-500" />
          </div>
          <p className="max-w-md font-serif text-xl italic text-zinc-600 dark:text-zinc-300 leading-relaxed">
            &ldquo;Great stories happen to those who can tell them.&rdquo;
          </p>
          <p className="mt-2 text-sm text-zinc-400 dark:text-zinc-500">
            &mdash; Ira Glass
          </p>
          <Button className="mt-8" onClick={() => router.push("/watchlist")}>
            Go to Watchlist
          </Button>
        </motion.div>
      ) : (
        <AnimatePresence mode="popLayout">
          <motion.div
            key={`${filter}-${sortBy}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
          >
            <AnimatePresence>
              {filtered.map((item, index) => {
                const imageUrl = item.posterPath
                  ? `${posterSizes.large}${item.posterPath}`
                  : null;

                return (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{
                      type: "spring",
                      stiffness: 400,
                      damping: 30,
                      delay: index < 18 ? index * 0.03 : 0,
                    }}
                    className="group relative"
                  >
                    <Link
                      href={`/${item.mediaType}/${item.mediaId}`}
                      className="block"
                    >
                      <div className="relative aspect-[2/3] rounded-xl overflow-hidden bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/50 dark:border-zinc-800/50 group-hover:border-zinc-300 dark:group-hover:border-zinc-700/80 transition-all group-hover:scale-[1.02] duration-200">
                        {imageUrl ? (
                          <Image
                            src={imageUrl}
                            alt={item.title}
                            fill
                            sizes="(min-width: 1280px) 16.6vw, (min-width: 1024px) 20vw, (min-width: 768px) 25vw, (min-width: 640px) 33vw, 50vw"
                            className="object-cover"
                          />
                        ) : (
                          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-zinc-600">
                            <Film className="h-10 w-10" />
                            <span className="text-xs text-zinc-500">
                              No Poster
                            </span>
                          </div>
                        )}

                        {/* Green checkmark badge */}
                        <div className="absolute top-2 right-2">
                          <div className="rounded-full bg-emerald-500 p-1 shadow-lg shadow-emerald-500/30">
                            <CheckCircle className="h-3.5 w-3.5 text-white" />
                          </div>
                        </div>

                        {/* User rating in bottom-left */}
                        {item.rating !== undefined && item.rating > 0 && (
                          <div
                            className={cn(
                              "absolute bottom-2 left-2 flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-xs font-bold border backdrop-blur-sm",
                              getRatingBgColor(item.rating),
                              getRatingColor(item.rating)
                            )}
                          >
                            <Star className="h-3 w-3 fill-current" />
                            {formatRating(item.rating)}
                          </div>
                        )}

                        {/* Hover overlay with actions */}
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center gap-2">
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setRatingItem(item);
                            }}
                            className="rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20 transition-colors backdrop-blur-sm"
                            title="Edit Rating"
                          >
                            <Star className="h-4 w-4" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setConfirmRemoveItem(item);
                            }}
                            className="rounded-full bg-white/10 p-2.5 text-red-400 hover:bg-red-500/20 transition-colors backdrop-blur-sm"
                            title="Remove"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </Link>

                    {/* Title area */}
                    <div className="mt-2 px-0.5">
                      <p className="text-sm text-zinc-700 dark:text-zinc-300 font-medium truncate">
                        {item.title}
                      </p>
                      <p className="text-xs text-zinc-400 dark:text-zinc-500">
                        Watched{" "}
                        {new Date(item.addedAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
        </AnimatePresence>
      )}

      {/* Rating modal */}
      <Modal
        isOpen={!!ratingItem}
        onClose={() => setRatingItem(null)}
        title={ratingItem ? `Rate ${ratingItem.title}` : "Rate"}
        size="sm"
      >
        {ratingItem && (
          <div className="flex flex-col items-center gap-4 py-4">
            <Rating
              value={ratingItem.rating ?? 0}
              interactive
              size="lg"
              onChange={(val) => handleRate(ratingItem.id, val)}
            />
            <p className="text-xs text-zinc-500">Click a star to rate</p>
          </div>
        )}
      </Modal>

      {/* Remove confirmation modal */}
      <Modal
        isOpen={!!confirmRemoveItem}
        onClose={() => setConfirmRemoveItem(null)}
        title="Remove from Watched"
        size="sm"
      >
        {confirmRemoveItem && (
          <>
            <p className="text-zinc-500 dark:text-zinc-400 mb-6">
              Are you sure you want to remove{" "}
              <strong className="text-zinc-900 dark:text-zinc-200">
                {confirmRemoveItem.title}
              </strong>{" "}
              from your watched history?
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setConfirmRemoveItem(null)}
                className="rounded-full px-4 py-2 text-sm text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleRemove(confirmRemoveItem.id)}
                className="rounded-full px-4 py-2 text-sm font-medium bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 transition-colors"
              >
                Remove
              </button>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
