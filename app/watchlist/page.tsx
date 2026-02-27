"use client";

import { useState, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Film, ChevronDown, ChevronRight, Loader2 } from "lucide-react";
import { useAuth } from "@/lib/context/AuthContext";
import { useWatchlist } from "@/lib/hooks/useWatchlist";
import { Button } from "@/components/ui";
import { WatchlistCard } from "@/components/features/WatchlistCard";
import { WatchlistEmpty } from "@/components/features/WatchlistEmpty";
import type { WatchlistItem } from "@/lib/types";

type Tab = "want_to_watch" | "watching";
type SortKey = "added" | "rating" | "title";

const tabs: { value: Tab; label: string }[] = [
  { value: "want_to_watch", label: "Want to Watch" },
  { value: "watching", label: "Watching" },
];

const sortOptions: { value: SortKey; label: string }[] = [
  { value: "added", label: "Recently Added" },
  { value: "rating", label: "Rating" },
  { value: "title", label: "Title A-Z" },
];

export default function WatchlistPage() {
  const { user, loading: authLoading } = useAuth();
  const { items, loading, update, remove } = useWatchlist();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<Tab>("want_to_watch");
  const [sortBy, setSortBy] = useState<SortKey>("added");
  const [sortOpen, setSortOpen] = useState(false);
  const [celebratingId, setCelebratingId] = useState<string | null>(null);

  const activeItems = useMemo(() => {
    return items.filter(
      (item) => item.status === "want_to_watch" || item.status === "watching"
    );
  }, [items]);

  const filtered = useMemo(() => {
    const subset = activeItems.filter((item) => item.status === activeTab);

    return subset.sort((a, b) => {
      switch (sortBy) {
        case "rating":
          return (b.rating ?? 0) - (a.rating ?? 0);
        case "title":
          return a.title.localeCompare(b.title);
        case "added":
        default:
          return b.addedAt - a.addedAt;
      }
    });
  }, [activeItems, activeTab, sortBy]);

  const tabCounts = useMemo(() => {
    const counts: Record<Tab, number> = {
      want_to_watch: 0,
      watching: 0,
    };
    for (const item of activeItems) {
      if (item.status === "want_to_watch" || item.status === "watching") {
        counts[item.status]++;
      }
    }
    return counts;
  }, [activeItems]);

  const handleStatusChange = useCallback(
    (id: string, status: WatchlistItem["status"]) => {
      if (status === "watched") {
        setCelebratingId(id);
        setTimeout(() => {
          update(id, { status });
          setCelebratingId(null);
        }, 800);
      } else {
        update(id, { status });
      }
    },
    [update]
  );

  const handleRemove = (id: string) => {
    remove(id);
  };

  const handleRate = (id: string, rating: number) => {
    update(id, { rating });
  };

  // Auth loading
  if (authLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-500" />
      </div>
    );
  }

  // Not authenticated
  if (!user) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center p-8 text-center">
        <div className="mb-6 rounded-full bg-amber-500/10 p-6">
          <Film className="h-12 w-12 text-amber-500" />
        </div>
        <h2 className="font-serif text-3xl text-zinc-900 dark:text-zinc-100">
          Your personal cinema collection awaits
        </h2>
        <p className="mt-3 max-w-md text-zinc-500 leading-relaxed">
          Sign in to start building your watchlist, track what you&apos;re watching,
          and rate the films you love.
        </p>
        <Button className="mt-6" onClick={() => router.push("/login")}>
          Sign In
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pt-24 pb-8 sm:px-6">
      {/* Watched history banner */}
      <Link
        href="/watched"
        className="mb-6 flex items-center justify-between rounded-xl border border-zinc-200/50 dark:border-zinc-800/50 bg-white dark:bg-[#141416] px-5 py-3.5 transition-colors hover:border-zinc-300 dark:hover:border-zinc-700/80 hover:bg-zinc-50 dark:hover:bg-zinc-900/80 group"
      >
        <span className="text-sm text-zinc-500 dark:text-zinc-400 group-hover:text-zinc-700 dark:group-hover:text-zinc-300 transition-colors">
          View your watched history
        </span>
        <ChevronRight className="h-4 w-4 text-zinc-400 dark:text-zinc-500 group-hover:text-zinc-700 dark:group-hover:text-zinc-300 transition-colors" />
      </Link>

      {/* Header */}
      <div className="mb-8">
        <h1 className="font-serif text-3xl text-zinc-900 dark:text-zinc-100">My Watchlist</h1>
        <p className="mt-1 text-sm text-zinc-500">
          {activeItems.length} {activeItems.length === 1 ? "title" : "titles"} total
        </p>
      </div>

      {/* Tabs & Sort */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        {/* Tab pills */}
        <div className="flex gap-1 rounded-full bg-zinc-100 dark:bg-zinc-900 p-1 border border-zinc-200 dark:border-zinc-800">
          {tabs.map((tab) => (
            <button
              key={tab.value}
              onClick={() => setActiveTab(tab.value)}
              className={`relative rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === tab.value
                  ? "text-zinc-900 dark:text-zinc-100"
                  : "text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
              }`}
            >
              {activeTab === tab.value && (
                <motion.div
                  layoutId="watchlist-tab"
                  className="absolute inset-0 rounded-full bg-white dark:bg-zinc-800 shadow-sm"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}
              <span className="relative z-10 flex items-center gap-2">
                {tab.label}
                {tabCounts[tab.value] > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-zinc-200/50 dark:bg-zinc-700/50 px-1.5 text-xs">
                    {tabCounts[tab.value]}
                  </span>
                )}
              </span>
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
              <div className="absolute right-0 top-full z-20 mt-2 w-44 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#1a1a1d] shadow-xl shadow-black/10 dark:shadow-black/50 overflow-hidden">
                {sortOptions.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => {
                      setSortBy(opt.value);
                      setSortOpen(false);
                    }}
                    className={`block w-full px-4 py-2.5 text-left text-sm transition-colors ${
                      sortBy === opt.value
                        ? "text-amber-500 dark:text-amber-400 bg-amber-500/5"
                        : "text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-200"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-zinc-400" />
        </div>
      ) : filtered.length === 0 ? (
        <WatchlistEmpty status={activeTab} />
      ) : (
        <AnimatePresence mode="popLayout">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
          >
            <AnimatePresence>
              {filtered.map((item) => (
                <div key={item.id} className="relative">
                  {/* Celebration overlay */}
                  {celebratingId === item.id && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.5 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 1.5 }}
                      className="absolute inset-0 z-30 flex items-center justify-center rounded-xl bg-black/70 backdrop-blur-sm"
                    >
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: [0, 1.3, 1] }}
                        transition={{ duration: 0.5, times: [0, 0.6, 1] }}
                      >
                        <div className="rounded-full bg-emerald-500 p-4">
                          <svg
                            className="h-8 w-8 text-white"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={3}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M5 13l4 4L19 7"
                            />
                          </svg>
                        </div>
                      </motion.div>
                    </motion.div>
                  )}
                  <WatchlistCard
                    item={item}
                    onStatusChange={handleStatusChange}
                    onRemove={handleRemove}
                    onRate={handleRate}
                  />
                </div>
              ))}
            </AnimatePresence>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
