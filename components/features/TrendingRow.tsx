"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn, getTitle, getReleaseDate, formatYear, getMediaType } from "@/lib/utils";
import { PosterCard } from "@/components/ui/PosterCard";
import { PosterCardSkeleton } from "@/components/ui/Skeleton";
import type { MediaItem } from "@/lib/types";

interface TrendingRowProps {
  title: string;
  items: MediaItem[];
  showRank?: boolean;
  loading?: boolean;
}

function TrendingRow({ title, items, showRank = false, loading = false }: TrendingRowProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [isHovered, setIsHovered] = useState(false);

  const checkScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 10);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 10);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    checkScroll();
    el.addEventListener("scroll", checkScroll, { passive: true });
    return () => el.removeEventListener("scroll", checkScroll);
  }, [checkScroll, items]);

  const scroll = (direction: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    // Scroll by ~3 cards
    const cardWidth = 220 + 16; // card width + gap
    el.scrollBy({
      left: direction === "left" ? -(cardWidth * 3) : cardWidth * 3,
      behavior: "smooth",
    });
  };

  return (
    <section
      className="relative py-6 px-6 md:px-10 lg:px-16 xl:px-20"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <h2 className="font-serif text-2xl md:text-3xl text-zinc-900 dark:text-white mb-4">
        {title}
      </h2>

      <div className="relative">
        {/* Left arrow */}
        {canScrollLeft && (
          <button
            onClick={() => scroll("left")}
            className={cn(
              "absolute left-2 top-1/2 -translate-y-1/2 z-10",
              "w-10 h-10 rounded-full bg-black/60 backdrop-blur-sm",
              "flex items-center justify-center text-white",
              "hover:bg-black/80 transition-all duration-200",
              isHovered ? "opacity-100" : "opacity-0"
            )}
            aria-label="Scroll left"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}

        {/* Right arrow */}
        {canScrollRight && (
          <button
            onClick={() => scroll("right")}
            className={cn(
              "absolute right-2 top-1/2 -translate-y-1/2 z-10",
              "w-10 h-10 rounded-full bg-black/60 backdrop-blur-sm",
              "flex items-center justify-center text-white",
              "hover:bg-black/80 transition-all duration-200",
              isHovered ? "opacity-100" : "opacity-0"
            )}
            aria-label="Scroll right"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}

        {/* Scrollable container */}
        <div
          ref={scrollRef}
          className="flex gap-4 overflow-x-auto scroll-smooth snap-x snap-mandatory pt-4 pb-4 -mt-4"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          <style jsx>{`
            div::-webkit-scrollbar {
              display: none;
            }
          `}</style>

          {loading
            ? Array.from({ length: 6 }).map((_, i) => (
                <PosterCardSkeleton key={i} className="snap-start" />
              ))
            : items.map((item, index) => {
                const itemTitle = getTitle(item);
                const mediaType = getMediaType(item);
                const year = formatYear(getReleaseDate(item));

                return (
                  <div
                    key={item.id}
                    className="snap-start flex-shrink-0 flex items-end"
                  >
                    {showRank && (
                      <span
                        className="text-6xl md:text-8xl font-bold leading-none mr-1 relative z-10 select-none flex-shrink-0"
                        style={{
                          color: "transparent",
                          backgroundImage:
                            "linear-gradient(to bottom, rgb(82, 82, 91), rgb(39, 39, 42))",
                          backgroundClip: "text",
                          WebkitBackgroundClip: "text",
                          WebkitTextStroke: "2px rgba(255,255,255,0.1)",
                        }}
                      >
                        {index + 1}
                      </span>
                    )}
                    <div className={cn(
                      showRank ? "w-[160px] md:w-[200px] lg:w-[220px] min-w-0" : "w-[180px]"
                    )}>
                      <PosterCard
                        id={item.id}
                        title={itemTitle}
                        posterPath={item.poster_path}
                        rating={item.vote_average}
                        mediaType={mediaType}
                        year={year}
                      />
                    </div>
                  </div>
                );
              })}
        </div>
      </div>
    </section>
  );
}

export { TrendingRow };
