"use client";

import { useRef, useState, useEffect, type ReactNode } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface ScrollRowProps {
  title?: string;
  children: ReactNode;
  className?: string;
}

function ScrollRow({ title, children, className }: ScrollRowProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const checkScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 2);
  };

  useEffect(() => {
    checkScroll();
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener("scroll", checkScroll, { passive: true });
    const observer = new ResizeObserver(checkScroll);
    observer.observe(el);
    return () => {
      el.removeEventListener("scroll", checkScroll);
      observer.disconnect();
    };
  }, []);

  const scroll = (direction: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    const scrollAmount = el.clientWidth * 0.75;
    el.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: "smooth",
    });
  };

  return (
    <div className={cn("group/row relative", className)}>
      {/* Title */}
      {title && (
        <h2 className="font-serif text-2xl text-zinc-900 dark:text-zinc-100 mb-4 px-1">
          {title}
        </h2>
      )}

      <div className="relative">
        {/* Left fade + button */}
        <div
          className={cn(
            "absolute left-0 top-0 bottom-0 w-12 z-10 bg-gradient-to-r from-stone-50 dark:from-[#0a0a0b] to-transparent pointer-events-none transition-opacity duration-300",
            canScrollLeft ? "opacity-100" : "opacity-0"
          )}
        />
        {canScrollLeft && (
          <button
            onClick={() => scroll("left")}
            className="absolute left-1 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-white/80 dark:bg-zinc-900/90 hover:bg-white dark:hover:bg-zinc-800 border border-zinc-200/50 dark:border-zinc-700/50 text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white opacity-0 group-hover/row:opacity-100 transition-all duration-200 backdrop-blur-sm shadow-lg"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}

        {/* Scroll container with drag-to-scroll */}
        <motion.div
          ref={scrollRef}
          className={cn(
            "flex gap-4 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-2",
            "scrollbar-none [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
            isDragging && "cursor-grabbing select-none"
          )}
          onMouseDown={(e) => {
            const el = scrollRef.current;
            if (!el) return;
            setIsDragging(true);
            const startX = e.pageX;
            const scrollStart = el.scrollLeft;

            const handleMouseMove = (ev: MouseEvent) => {
              const dx = ev.pageX - startX;
              el.scrollLeft = scrollStart - dx;
            };

            const handleMouseUp = () => {
              setIsDragging(false);
              window.removeEventListener("mousemove", handleMouseMove);
              window.removeEventListener("mouseup", handleMouseUp);
            };

            window.addEventListener("mousemove", handleMouseMove);
            window.addEventListener("mouseup", handleMouseUp);
          }}
        >
          {children}
        </motion.div>

        {/* Right fade + button */}
        <div
          className={cn(
            "absolute right-0 top-0 bottom-0 w-12 z-10 bg-gradient-to-l from-stone-50 dark:from-[#0a0a0b] to-transparent pointer-events-none transition-opacity duration-300",
            canScrollRight ? "opacity-100" : "opacity-0"
          )}
        />
        {canScrollRight && (
          <button
            onClick={() => scroll("right")}
            className="absolute right-1 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-white/80 dark:bg-zinc-900/90 hover:bg-white dark:hover:bg-zinc-800 border border-zinc-200/50 dark:border-zinc-700/50 text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white opacity-0 group-hover/row:opacity-100 transition-all duration-200 backdrop-blur-sm shadow-lg"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>
    </div>
  );
}

export { ScrollRow };
export type { ScrollRowProps };
