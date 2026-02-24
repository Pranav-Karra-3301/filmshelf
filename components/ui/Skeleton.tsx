import { cn } from "@/lib/utils";

interface SkeletonProps {
  className?: string;
}

function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      className={cn("rounded bg-zinc-200/50 dark:bg-zinc-800/50 animate-shimmer", className)}
    />
  );
}

function PosterCardSkeleton({ className }: SkeletonProps) {
  return (
    <div className={cn("flex-shrink-0 w-[180px]", className)}>
      <div className="aspect-[2/3] rounded-xl bg-zinc-200/50 dark:bg-zinc-800/50 animate-shimmer" />
      <div className="mt-2 space-y-1.5">
        <div className="h-4 w-3/4 rounded bg-zinc-200/50 dark:bg-zinc-800/50 animate-shimmer" />
        <div className="h-3 w-1/2 rounded bg-zinc-200/50 dark:bg-zinc-800/50 animate-shimmer" />
      </div>
    </div>
  );
}

function TextSkeleton({ className }: SkeletonProps) {
  return (
    <div className={cn("space-y-2", className)}>
      <div className="h-4 w-full rounded bg-zinc-200/50 dark:bg-zinc-800/50 animate-shimmer" />
      <div className="h-4 w-5/6 rounded bg-zinc-200/50 dark:bg-zinc-800/50 animate-shimmer" />
      <div className="h-4 w-4/6 rounded bg-zinc-200/50 dark:bg-zinc-800/50 animate-shimmer" />
    </div>
  );
}

function DetailSkeleton({ className }: SkeletonProps) {
  return (
    <div className={cn("space-y-6", className)}>
      {/* Backdrop */}
      <div className="h-[400px] w-full rounded-2xl bg-zinc-200/50 dark:bg-zinc-800/50 animate-shimmer" />
      {/* Title area */}
      <div className="flex gap-6">
        <div className="w-[200px] aspect-[2/3] rounded-xl bg-zinc-200/50 dark:bg-zinc-800/50 animate-shimmer flex-shrink-0" />
        <div className="flex-1 space-y-3 pt-4">
          <div className="h-8 w-2/3 rounded bg-zinc-200/50 dark:bg-zinc-800/50 animate-shimmer" />
          <div className="h-5 w-1/3 rounded bg-zinc-200/50 dark:bg-zinc-800/50 animate-shimmer" />
          <div className="flex gap-2 mt-4">
            <div className="h-7 w-20 rounded-full bg-zinc-200/50 dark:bg-zinc-800/50 animate-shimmer" />
            <div className="h-7 w-20 rounded-full bg-zinc-200/50 dark:bg-zinc-800/50 animate-shimmer" />
            <div className="h-7 w-20 rounded-full bg-zinc-200/50 dark:bg-zinc-800/50 animate-shimmer" />
          </div>
          <div className="space-y-2 mt-6">
            <div className="h-4 w-full rounded bg-zinc-200/50 dark:bg-zinc-800/50 animate-shimmer" />
            <div className="h-4 w-5/6 rounded bg-zinc-200/50 dark:bg-zinc-800/50 animate-shimmer" />
            <div className="h-4 w-4/6 rounded bg-zinc-200/50 dark:bg-zinc-800/50 animate-shimmer" />
          </div>
        </div>
      </div>
    </div>
  );
}

export { Skeleton, PosterCardSkeleton, TextSkeleton, DetailSkeleton };
