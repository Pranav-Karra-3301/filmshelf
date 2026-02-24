"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { cn, formatRating, getRatingColor, getRatingBgColor } from "@/lib/utils";
import { posterSizes } from "@/lib/types";

interface PosterCardProps {
  id: number;
  title: string;
  posterPath: string | null;
  rating: number;
  mediaType: "movie" | "tv";
  year?: string;
  className?: string;
}

function PosterCard({
  id,
  title,
  posterPath,
  rating,
  mediaType,
  year,
  className,
}: PosterCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  const x = useMotionValue(0.5);
  const y = useMotionValue(0.5);

  const rotateX = useSpring(useTransform(y, [0, 1], [8, -8]), {
    stiffness: 300,
    damping: 30,
  });
  const rotateY = useSpring(useTransform(x, [0, 1], [-8, 8]), {
    stiffness: 300,
    damping: 30,
  });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = cardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    x.set((e.clientX - rect.left) / rect.width);
    y.set((e.clientY - rect.top) / rect.height);
  };

  const handleMouseLeave = () => {
    x.set(0.5);
    y.set(0.5);
  };

  const href = `/${mediaType}/${id}`;
  const imageUrl = posterPath
    ? `${posterSizes.large}${posterPath}`
    : null;

  return (
    <motion.div
      ref={cardRef}
      className={cn("group relative flex-shrink-0 w-[180px]", className)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        perspective: 800,
      }}
    >
      <motion.div
        style={{
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
        }}
        whileHover={{ scale: 1.05 }}
        transition={{ type: "spring", stiffness: 300, damping: 25 }}
      >
        <Link href={href} className="block">
          {/* Poster image */}
          <div className="relative aspect-[2/3] rounded-xl overflow-hidden bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/50 dark:border-zinc-800/50 group-hover:border-zinc-300 dark:group-hover:border-zinc-700/80 transition-colors group-hover:shadow-2xl group-hover:shadow-black/20 dark:group-hover:shadow-black/50">
            {imageUrl ? (
              <Image
                src={imageUrl}
                alt={title}
                fill
                sizes="180px"
                className="object-cover"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-zinc-200 dark:bg-zinc-800">
                <span className="text-xs text-zinc-400 dark:text-zinc-500">No Poster</span>
              </div>
            )}

            {/* Bottom gradient overlay with title + rating (on hover) */}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pt-12 pb-3 px-3">
              {rating > 0 && (
                <div
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold backdrop-blur-md border shadow-lg",
                    getRatingBgColor(rating),
                    getRatingColor(rating)
                  )}
                >
                  <span className="opacity-90">★</span>
                  <span>{formatRating(rating)}</span>
                </div>
              )}
              <p className="text-sm font-medium text-white leading-tight line-clamp-2 mt-2">
                {title}
              </p>
              {year && (
                <p className="text-xs text-white/70 mt-0.5">{year}</p>
              )}
            </div>
          </div>
        </Link>
      </motion.div>

      {/* Title below poster (visible when not hovering) */}
      <div className="mt-2 px-0.5 group-hover:opacity-0 transition-opacity duration-200">
        <p className="text-sm text-zinc-700 dark:text-zinc-300 font-medium truncate">{title}</p>
        {year && <p className="text-xs text-zinc-400 dark:text-zinc-500">{year}</p>}
      </div>
    </motion.div>
  );
}

export { PosterCard };
export type { PosterCardProps };
