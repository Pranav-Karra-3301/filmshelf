"use client";

import { useRef, useEffect } from "react";
import Link from "next/link";
import { GENRES } from "@/lib/types";

const GENRE_IDS = [28, 12, 16, 35, 80, 99, 18, 10751, 14, 36, 27, 10402, 9648, 10749, 878, 53, 10752, 37];

function GenreExplorer() {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
      }
    };
    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, []);

  return (
    <section className="py-6 px-6 md:px-10 lg:px-16 xl:px-20">
      <h2 className="font-serif text-2xl md:text-3xl text-zinc-900 dark:text-white mb-4">
        Explore Genres
      </h2>

      <div
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-2"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        <style jsx>{`
          div::-webkit-scrollbar {
            display: none;
          }
        `}</style>

        {/* All Genres card */}
        <Link
          href="/search"
          className="snap-start flex-shrink-0 w-[160px] h-[90px] rounded-2xl relative overflow-hidden group transition-all duration-300 hover:scale-105"
        >
          {/* Background */}
          <div className="absolute inset-0 bg-zinc-100 dark:bg-zinc-900 transition-colors" />

          {/* Subtle gradient border effect on hover */}
          <div
            className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"
            style={{
              background: 'linear-gradient(135deg, rgba(245,158,11,0.3), transparent, rgba(245,158,11,0.1))',
            }}
          />

          {/* Border */}
          <div className="absolute inset-[1px] rounded-2xl bg-zinc-50 dark:bg-zinc-900 transition-colors" />

          {/* Content */}
          <div className="relative h-full flex items-center justify-center px-4">
            <span className="font-serif text-lg text-zinc-700 dark:text-zinc-200 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors duration-300">
              All Genres
            </span>
          </div>
        </Link>

        {GENRE_IDS.map((id) => {
          const name = GENRES[id];
          if (!name) return null;

          return (
            <Link
              key={id}
              href={`/search?genre=${id}`}
              className="snap-start flex-shrink-0 w-[160px] h-[90px] rounded-2xl relative overflow-hidden group transition-all duration-300 hover:scale-105"
            >
              {/* Background */}
              <div className="absolute inset-0 bg-zinc-100 dark:bg-zinc-900 transition-colors" />

              {/* Subtle gradient border effect on hover */}
              <div
                className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                style={{
                  background: 'linear-gradient(135deg, rgba(245,158,11,0.3), transparent, rgba(245,158,11,0.1))',
                }}
              />

              {/* Border */}
              <div className="absolute inset-[1px] rounded-2xl bg-zinc-50 dark:bg-zinc-900 transition-colors" />

              {/* Content */}
              <div className="relative h-full flex items-center justify-center px-4">
                <span className="font-serif text-lg text-zinc-700 dark:text-zinc-200 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors duration-300">
                  {name}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export { GenreExplorer };
