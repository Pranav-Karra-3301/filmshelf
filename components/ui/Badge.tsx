import { type ReactNode } from "react";
import { cn, getRatingBgColor } from "@/lib/utils";

const variantStyles = {
  default: "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700",
  genre: "bg-zinc-100 dark:bg-amber-500/10 text-zinc-600 dark:text-amber-400 border border-zinc-200 dark:border-amber-500/20",
  status: "",
  rating: "",
};

const sizeStyles = {
  sm: "px-2 py-0.5 text-xs",
  md: "px-2.5 py-1 text-sm",
};

function getStatusStyle(children: ReactNode): string {
  const text = typeof children === "string" ? children.toLowerCase() : "";
  if (text === "watching" || text === "returning series" || text === "in production")
    return "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20";
  if (text === "watched" || text === "ended")
    return "bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-500/20";
  if (text === "want_to_watch" || text === "want to watch" || text === "planned")
    return "bg-violet-50 dark:bg-violet-500/10 text-violet-600 dark:text-violet-400 border border-violet-200 dark:border-violet-500/20";
  if (text === "canceled" || text === "cancelled")
    return "bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-500/20";
  return "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700";
}

interface BadgeProps {
  variant?: keyof typeof variantStyles;
  size?: keyof typeof sizeStyles;
  rating?: number;
  children: ReactNode;
  className?: string;
}

function Badge({
  variant = "default",
  size = "sm",
  rating,
  children,
  className,
}: BadgeProps) {
  let variantClass: string;

  if (variant === "status") {
    variantClass = getStatusStyle(children);
  } else if (variant === "rating" && rating !== undefined) {
    variantClass = getRatingBgColor(rating) + " border";
  } else {
    variantClass = variantStyles[variant];
  }

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full font-medium leading-none whitespace-nowrap",
        sizeStyles[size],
        variantClass,
        className
      )}
    >
      {children}
    </span>
  );
}

export { Badge };
export type { BadgeProps };
