"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, Info, Star } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { cn, formatRating, getRatingColor, truncate } from "@/lib/utils";
import { backdropSizes, GENRES, type MediaItem } from "@/lib/types";

interface HeroSectionProps {
  items: MediaItem[];
}

function HeroSection({ items }: HeroSectionProps) {
  const [current, setCurrent] = useState(0);
  const heroItems = items.slice(0, 5);

  const advance = useCallback(() => {
    setCurrent((prev) => (prev + 1) % heroItems.length);
  }, [heroItems.length]);

  useEffect(() => {
    if (heroItems.length === 0) return;
    const timer = setInterval(advance, 8000);
    return () => clearInterval(timer);
  }, [advance, heroItems.length]);

  if (heroItems.length === 0) {
    return (
      <section className="relative w-full h-screen min-h-[600px] bg-stone-50 dark:bg-[#0a0a0b]" />
    );
  }

  const item = heroItems[current];
  const title = "title" in item ? item.title : item.name;
  const releaseDate =
    "release_date" in item ? item.release_date : item.first_air_date;
  const year = releaseDate ? new Date(releaseDate).getFullYear() : null;
  const genres = item.genre_ids
    ?.slice(0, 3)
    .map((id) => GENRES[id])
    .filter(Boolean);
  const mediaType = item.media_type || "movie";

  return (
    <section className="relative w-full h-screen min-h-[600px] overflow-hidden">
      {/* Film grain overlay */}
      <div
        className="absolute inset-0 z-[3] pointer-events-none opacity-[0.03] mix-blend-overlay"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
          backgroundRepeat: "repeat",
          backgroundSize: "128px 128px",
        }}
      />

      {/* Backdrop images with crossfade */}
      <AnimatePresence mode="wait">
        <motion.div
          key={item.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.2, ease: "easeInOut" }}
          className="absolute inset-0"
        >
          {item.backdrop_path && (
            <motion.div
              className="absolute inset-0"
              initial={{ scale: 1 }}
              animate={{ scale: 1.1 }}
              transition={{ duration: 15, ease: "linear" }}
            >
              <Image
                src={`${backdropSizes.original}${item.backdrop_path}`}
                alt={title}
                fill
                priority
                sizes="100vw"
                className="object-cover"
              />
            </motion.div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Gradient overlays */}
      <div className="absolute inset-0 z-[1] bg-gradient-to-t from-[#0a0a0b] via-[#0a0a0b]/20 to-transparent" />
      <div className="absolute inset-0 z-[1] bg-gradient-to-b from-[rgba(10,10,11,0.4)] via-transparent to-transparent" />
      <div
        className="absolute inset-0 z-[1]"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 50%, rgba(10,10,11,0.6) 100%)",
        }}
      />

      {/* Content */}
      <div className="absolute inset-0 z-[2] flex items-end">
        <div className="w-full px-6 md:px-12 lg:px-16 pb-32">
          <AnimatePresence mode="wait">
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.7, ease: "easeOut" }}
              className="max-w-3xl"
            >
              <h1 className="font-serif text-5xl md:text-7xl lg:text-8xl font-normal text-white leading-tight mb-5">
                {title}
              </h1>

              {/* Meta row: genres + rating + year */}
              <div className="flex items-center gap-3 mb-4 flex-wrap">
                {genres?.map((genre) => (
                  <Badge key={genre} variant="genre" size="sm">
                    {genre}
                  </Badge>
                ))}
                {item.vote_average > 0 && (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 text-sm font-bold",
                      getRatingColor(item.vote_average)
                    )}
                  >
                    <Star className="h-4 w-4 fill-current" />
                    {formatRating(item.vote_average)}
                  </span>
                )}
                {year && (
                  <span className="text-sm text-zinc-400 font-medium">
                    {year}
                  </span>
                )}
              </div>

              {/* Overview */}
              {item.overview && (
                <p className="text-base md:text-lg text-zinc-300 leading-relaxed mb-6 max-w-xl line-clamp-2">
                  {truncate(item.overview, 200)}
                </p>
              )}

              {/* Buttons */}
              <div className="flex items-center gap-3">
                <Link href={`/${mediaType}/${item.id}`}>
                  <Button
                    variant="primary"
                    size="lg"
                    icon={<Info className="h-5 w-5" />}
                  >
                    More Info
                  </Button>
                </Link>
                <Button
                  variant="secondary"
                  size="lg"
                  icon={<Plus className="h-5 w-5" />}
                  className="bg-white/10 backdrop-blur-sm border border-white/20 hover:bg-white/20 text-white"
                >
                  Add to Watchlist
                </Button>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Slide indicators - thin horizontal bars */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-[2] flex items-center gap-2">
        {heroItems.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrent(i)}
            className={cn(
              "h-[2px] rounded-full transition-all duration-500",
              i === current
                ? "w-8 bg-white"
                : "w-8 bg-white/30 hover:bg-white/50"
            )}
            aria-label={`Go to slide ${i + 1}`}
          />
        ))}
      </div>
    </section>
  );
}

export { HeroSection };
