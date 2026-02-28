"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { Bookmark, Play, CheckCircle, Star } from "lucide-react";

interface ProfileStatsProps {
  watchlistCount: number;
  watchingCount: number;
  watchedCount: number;
  avgRating: number;
}

function AnimatedNumber({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!isInView) return;
    const duration = 800;
    const start = performance.now();

    function tick(now: number) {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(eased * value);
      if (progress < 1) requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }, [isInView, value]);

  return <span ref={ref}>{decimals > 0 ? display.toFixed(decimals) : Math.round(display)}</span>;
}

const stats = [
  { key: "watchlist", icon: Bookmark, label: "Want to Watch", color: "text-violet-400" },
  { key: "watching", icon: Play, label: "Watching", color: "text-amber-400" },
  { key: "watched", icon: CheckCircle, label: "Watched", color: "text-emerald-400" },
  { key: "rating", icon: Star, label: "Avg Rating", color: "text-amber-400" },
] as const;

export function ProfileStats({
  watchlistCount,
  watchingCount,
  watchedCount,
  avgRating,
}: ProfileStatsProps) {
  const values: Record<string, number> = {
    watchlist: watchlistCount,
    watching: watchingCount,
    watched: watchedCount,
    rating: avgRating,
  };

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {stats.map(({ key, icon: Icon, label, color }, i) => (
        <motion.div
          key={key}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.1, duration: 0.4 }}
          className="flex flex-col items-center gap-2 rounded-xl bg-white dark:bg-[#141416] border border-zinc-200/50 dark:border-zinc-800 p-5"
        >
          <Icon className={`h-5 w-5 ${color}`} />
          <span className="text-2xl font-serif text-zinc-900 dark:text-zinc-100">
            <AnimatedNumber
              value={values[key]}
              decimals={key === "rating" ? 1 : 0}
            />
          </span>
          <span className="text-xs text-zinc-500 dark:text-zinc-500">{label}</span>
        </motion.div>
      ))}
    </div>
  );
}
