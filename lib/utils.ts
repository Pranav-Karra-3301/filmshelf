import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRating(rating: number): string {
  return rating.toFixed(1);
}

export function formatYear(date: string | undefined): string {
  if (!date) return "TBA";
  return new Date(date).getFullYear().toString();
}

export function formatDate(date: string | undefined): string {
  if (!date) return "TBA";
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(date));
}

export function formatRuntime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function formatCurrency(amount: number): string {
  if (amount === 0) return "N/A";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getTitle(item: { title?: string; name?: string }): string {
  return item.title || item.name || "Unknown";
}

export function getReleaseDate(item: { release_date?: string; first_air_date?: string }): string {
  return item.release_date || item.first_air_date || "";
}

export function getMediaType(item: { media_type?: string; title?: string }): "movie" | "tv" {
  if (item.media_type === "tv") return "tv";
  if (item.media_type === "movie") return "movie";
  return item.title !== undefined ? "movie" : "tv";
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim();
}

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trimEnd() + "...";
}

export function getRatingColor(rating: number): string {
  if (rating >= 8) return "text-emerald-400";
  if (rating >= 6) return "text-amber-400";
  if (rating >= 4) return "text-orange-400";
  return "text-red-400";
}

export function getRatingBgColor(rating: number): string {
  if (rating >= 8) return "bg-emerald-400/20 border-emerald-400/30";
  if (rating >= 6) return "bg-amber-400/20 border-amber-400/30";
  if (rating >= 4) return "bg-orange-400/20 border-orange-400/30";
  return "bg-red-400/20 border-red-400/30";
}
