"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

const sizeMap = {
  sm: "h-3.5 w-3.5",
  md: "h-5 w-5",
  lg: "h-7 w-7",
};

const gapMap = {
  sm: "gap-0.5",
  md: "gap-1",
  lg: "gap-1.5",
};

interface RatingProps {
  value: number;
  interactive?: boolean;
  onChange?: (value: number) => void;
  size?: "sm" | "md" | "lg";
  className?: string;
}

function Rating({
  value,
  interactive = false,
  onChange,
  size = "md",
  className,
}: RatingProps) {
  const [hoverValue, setHoverValue] = useState<number | null>(null);

  const starCount = 5;
  const displayValue = hoverValue !== null ? hoverValue : value / 2;

  const handleClick = (starIndex: number) => {
    if (!interactive || !onChange) return;
    // starIndex is 1-5, convert to 0-10 scale
    onChange(starIndex * 2);
  };

  return (
    <div
      className={cn("inline-flex items-center", gapMap[size], className)}
      onMouseLeave={() => interactive && setHoverValue(null)}
    >
      {Array.from({ length: starCount }, (_, i) => {
        const starPosition = i + 1;
        const fillPercentage = Math.min(
          100,
          Math.max(0, (displayValue - i) * 100)
        );

        return (
          <button
            key={i}
            type="button"
            disabled={!interactive}
            className={cn(
              "relative disabled:cursor-default",
              interactive && "cursor-pointer hover:scale-110 transition-transform"
            )}
            onClick={() => handleClick(starPosition)}
            onMouseEnter={() => interactive && setHoverValue(starPosition)}
          >
            {/* Empty star (background) */}
            <Star className={cn(sizeMap[size], "text-zinc-300 dark:text-zinc-600")} />
            {/* Filled star (foreground, clipped) */}
            {fillPercentage > 0 && (
              <div
                className="absolute inset-0 overflow-hidden"
                style={{ width: `${fillPercentage}%` }}
              >
                <Star
                  className={cn(sizeMap[size], "text-amber-400 fill-amber-400")}
                />
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}

export { Rating };
export type { RatingProps };
