"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  MoreVertical,
  Eye,
  Bookmark,
  CheckCircle,
  Trash2,
  Star,
} from "lucide-react";
import { Film } from "lucide-react";
import { cn, formatRating, getRatingColor, getRatingBgColor } from "@/lib/utils";
import { posterSizes, type WatchlistItem } from "@/lib/types";
import { Badge, Modal, Rating } from "@/components/ui";

interface WatchlistCardProps {
  item: WatchlistItem;
  onStatusChange: (id: string, status: WatchlistItem["status"]) => void;
  onRemove: (id: string) => void;
  onRate: (id: string, rating: number) => void;
}

const statusOptions: {
  value: WatchlistItem["status"];
  label: string;
  icon: typeof Bookmark;
  color: string;
}[] = [
  { value: "want_to_watch", label: "Want to Watch", icon: Bookmark, color: "text-violet-400" },
  { value: "watching", label: "Watching", icon: Eye, color: "text-amber-400" },
  { value: "watched", label: "Watched", icon: CheckCircle, color: "text-emerald-400" },
];

const statusBadgeColor: Record<WatchlistItem["status"], string> = {
  want_to_watch: "bg-blue-500/80 text-white",
  watching: "bg-amber-500/80 text-white",
  watched: "bg-emerald-500/80 text-white",
};

const statusLabel: Record<WatchlistItem["status"], string> = {
  want_to_watch: "Want to Watch",
  watching: "Watching",
  watched: "Watched",
};

export function WatchlistCard({
  item,
  onStatusChange,
  onRemove,
  onRate,
}: WatchlistCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [ratingOpen, setRatingOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const imageUrl = item.posterPath
    ? `${posterSizes.large}${item.posterPath}`
    : null;

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  return (
    <>
      <motion.div
        layout
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ type: "spring", stiffness: 400, damping: 30 }}
        className="group relative"
      >
        {/* Poster */}
        <Link href={`/${item.mediaType}/${item.mediaId}`} className="block">
          <div className="relative aspect-[2/3] rounded-xl overflow-hidden bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/50 dark:border-zinc-800/50 group-hover:border-zinc-300 dark:group-hover:border-zinc-700/80 transition-colors">
            {imageUrl ? (
              <Image
                src={imageUrl}
                alt={item.title}
                fill
                sizes="(min-width: 1024px) 20vw, (min-width: 768px) 25vw, (min-width: 640px) 33vw, 50vw"
                className="object-cover"
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-zinc-600">
                <Film className="h-10 w-10" />
                <span className="text-xs text-zinc-500">No Poster</span>
              </div>
            )}

            {/* Status badge */}
            <div className="absolute top-2 left-2">
              <span
                className={cn(
                  "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold backdrop-blur-sm",
                  statusBadgeColor[item.status]
                )}
              >
                {statusLabel[item.status]}
              </span>
            </div>

            {/* User rating */}
            {item.rating !== undefined && item.rating > 0 && (
              <div
                className={cn(
                  "absolute top-2 right-2 flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-xs font-bold border backdrop-blur-sm",
                  getRatingBgColor(item.rating),
                  getRatingColor(item.rating)
                )}
              >
                <Star className="h-3 w-3 fill-current" />
                {formatRating(item.rating)}
              </div>
            )}

            {/* Hover overlay */}
            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col items-center justify-center gap-2">
              {item.status !== "watched" && (
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onStatusChange(item.id, "watched");
                  }}
                  className="flex items-center gap-1.5 rounded-full bg-emerald-500/90 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-500 transition-colors backdrop-blur-sm"
                  title="Mark as Watched"
                >
                  <CheckCircle className="h-4 w-4" />
                  Mark Watched
                </button>
              )}
              <div className="flex items-center gap-2">
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setRatingOpen(true);
                  }}
                  className="rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20 transition-colors backdrop-blur-sm"
                  title="Rate"
                >
                  <Star className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </Link>

        {/* Menu button */}
        <div className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity" ref={menuRef}>
          {!(item.rating !== undefined && item.rating > 0) && (
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="rounded-full bg-black/60 p-1.5 text-white hover:bg-black/80 transition-colors backdrop-blur-sm"
            >
              <MoreVertical className="h-4 w-4" />
            </button>
          )}
          {(item.rating !== undefined && item.rating > 0) && (
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="rounded-full bg-black/60 p-1.5 text-white hover:bg-black/80 transition-colors backdrop-blur-sm mt-7"
            >
              <MoreVertical className="h-4 w-4" />
            </button>
          )}

          {/* Dropdown menu */}
          {menuOpen && (
            <div className="absolute right-0 top-full mt-1 w-44 rounded-xl bg-white dark:bg-[#1a1a1d] border border-zinc-200 dark:border-zinc-800 shadow-xl shadow-black/10 dark:shadow-black/50 overflow-hidden z-20">
              <div className="p-1">
                <p className="px-2 py-1.5 text-[10px] font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
                  Move to
                </p>
                {statusOptions
                  .filter((opt) => opt.value !== item.status)
                  .map(({ value, label, icon: Icon, color }) => (
                    <button
                      key={value}
                      onClick={() => {
                        onStatusChange(item.id, value);
                        setMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                    >
                      <Icon className={cn("h-4 w-4", color)} />
                      {label}
                    </button>
                  ))}
                <div className="my-1 border-t border-zinc-200 dark:border-zinc-800" />
                <button
                  onClick={() => {
                    setRatingOpen(true);
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  <Star className="h-4 w-4 text-amber-400" />
                  Rate
                </button>
                <button
                  onClick={() => {
                    setConfirmRemove(true);
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm text-red-500 dark:text-red-400 hover:bg-red-500/10 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                  Remove
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Title */}
        <div className="mt-2 px-0.5">
          <p className="text-sm text-zinc-700 dark:text-zinc-300 font-medium truncate">
            {item.title}
          </p>
          <p className="text-xs text-zinc-400 dark:text-zinc-500">
            {item.voteAverage > 0 && `TMDB ${formatRating(item.voteAverage)}`}
          </p>
        </div>
      </motion.div>

      {/* Remove confirmation modal */}
      <Modal
        isOpen={confirmRemove}
        onClose={() => setConfirmRemove(false)}
        title="Remove from Watchlist"
        size="sm"
      >
        <p className="text-zinc-500 dark:text-zinc-400 mb-6">
          Are you sure you want to remove <strong className="text-zinc-900 dark:text-zinc-200">{item.title}</strong> from your watchlist?
        </p>
        <div className="flex gap-3 justify-end">
          <button
            onClick={() => setConfirmRemove(false)}
            className="rounded-full px-4 py-2 text-sm text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              onRemove(item.id);
              setConfirmRemove(false);
            }}
            className="rounded-full px-4 py-2 text-sm font-medium bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 transition-colors"
          >
            Remove
          </button>
        </div>
      </Modal>

      {/* Rating modal */}
      <Modal
        isOpen={ratingOpen}
        onClose={() => setRatingOpen(false)}
        title={`Rate ${item.title}`}
        size="sm"
      >
        <div className="flex flex-col items-center gap-4 py-4">
          <Rating
            value={item.rating ?? 0}
            interactive
            size="lg"
            onChange={(val) => {
              onRate(item.id, val);
              setRatingOpen(false);
            }}
          />
          <p className="text-xs text-zinc-400 dark:text-zinc-500">Click a star to rate</p>
        </div>
      </Modal>
    </>
  );
}
