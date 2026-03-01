import type { RankedResult, SearchIntent, SearchMode, TMDBResult } from "./types";

const STOP_WORDS = new Set([
  "the",
  "a",
  "an",
  "and",
  "or",
  "of",
  "to",
  "in",
  "for",
  "with",
]);

function tokenize(input: string): string[] {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

function getTitle(item: TMDBResult): string {
  return item.title || item.name || item.original_title || item.original_name || "";
}

function getDate(item: TMDBResult): string {
  return item.release_date || item.first_air_date || "";
}

function getYear(item: TMDBResult): number | null {
  const date = getDate(item);
  if (!date) return null;
  const year = Number.parseInt(date.slice(0, 4), 10);
  return Number.isFinite(year) ? year : null;
}

function bounded(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function textMatchScore(query: string, title: string, overview: string): number {
  const q = query.toLowerCase().trim();
  const t = title.toLowerCase();
  const o = overview.toLowerCase();
  if (!q || !title) return 0;

  if (t === q) return 1;
  if (t.startsWith(q)) return 0.92;
  if (t.includes(q)) return 0.82;

  const qTokens = tokenize(q);
  const titleTokens = new Set(tokenize(t));
  const overviewTokens = new Set(tokenize(o));

  if (qTokens.length === 0) return 0;

  let titleHits = 0;
  let overviewHits = 0;
  for (const token of qTokens) {
    if (titleTokens.has(token)) titleHits += 1;
    else if (overviewTokens.has(token)) overviewHits += 1;
  }

  const titleRatio = titleHits / qTokens.length;
  const overviewRatio = overviewHits / qTokens.length;
  return bounded((titleRatio * 0.8) + (overviewRatio * 0.4), 0, 1);
}

function popularityPrior(item: TMDBResult): number {
  const popularity = item.popularity ?? 0;
  return bounded(Math.log1p(popularity) / 10, 0, 1);
}

function qualityPrior(item: TMDBResult): number {
  const voteAverage = bounded((item.vote_average ?? 0) / 10, 0, 1);
  const voteCount = item.vote_count ?? 0;
  const confidence = bounded(Math.log1p(voteCount) / Math.log(5000), 0, 1);
  return voteAverage * (0.3 + (0.7 * confidence));
}

function freshnessBoost(item: TMDBResult): number {
  const year = getYear(item);
  if (!year) return 0;
  const currentYear = new Date().getFullYear();
  const age = Math.max(0, currentYear - year);
  return bounded(1 - age / 25, 0, 1);
}

function genreOverlapBoost(item: TMDBResult, genres: number[]): number {
  if (!genres.length) return 0;
  const itemGenres = new Set(item.genre_ids ?? []);
  if (itemGenres.size === 0) return 0;

  let overlap = 0;
  for (const g of genres) if (itemGenres.has(g)) overlap += 1;
  return bounded(overlap / genres.length, 0, 1);
}

function watchedDemotion(item: TMDBResult, watchedKeys: Set<string>): number {
  const mediaType = item.media_type || "movie";
  const key = `${mediaType}:${item.id}`;
  return watchedKeys.has(key) ? -0.1 : 0;
}

function mediaFilterPass(item: TMDBResult, media: SearchIntent["filters"]["media"]): boolean {
  if (media === "all") return true;
  return item.media_type === media;
}

function yearFilterPass(
  item: TMDBResult,
  yearFrom: number | null,
  yearTo: number | null
): boolean {
  if (!yearFrom && !yearTo) return true;
  const year = getYear(item);
  if (!year) return false;
  if (yearFrom && year < yearFrom) return false;
  if (yearTo && year > yearTo) return false;
  return true;
}

function genreFilterPass(item: TMDBResult, requiredGenres: number[]): boolean {
  if (!requiredGenres.length) return true;
  const itemGenres = new Set(item.genre_ids ?? []);
  if (!itemGenres.size) return false;
  return requiredGenres.some((g) => itemGenres.has(g));
}

export function rankCandidates(
  candidates: TMDBResult[],
  intent: SearchIntent,
  mode: SearchMode,
  semanticScoresByKey: Record<string, number>,
  opts?: { preferredGenres?: number[]; watchedKeys?: string[]; debug?: boolean }
): RankedResult[] {
  const preferredGenres = opts?.preferredGenres ?? [];
  const watchedKeys = new Set(opts?.watchedKeys ?? []);
  const fullMode = mode === "full";

  const filtered = candidates.filter((item) => {
    if (item.media_type !== "movie" && item.media_type !== "tv") return false;
    if (item.adult) return false;
    if (!mediaFilterPass(item, intent.filters.media)) return false;
    if (!yearFilterPass(item, intent.filters.yearFrom, intent.filters.yearTo)) return false;
    if (!genreFilterPass(item, intent.filters.genres)) return false;
    return true;
  });

  const weights = fullMode
    ? { lexical: 0.5, semantic: 0.3, prior: 0.15, personal: 0.05 }
    : { lexical: 0.7, semantic: 0.1, prior: 0.2, personal: 0 };

  const ranked = filtered.map((item) => {
    const title = getTitle(item);
    const lexical = textMatchScore(intent.textTerms, title, item.overview ?? "");
    const key = `${item.media_type ?? "unknown"}:${item.id}`;
    const semantic = semanticScoresByKey[key] ?? 0;
    const priorBase = (popularityPrior(item) * 0.55) + (qualityPrior(item) * 0.45);
    const freshness = intent.sortIntent === "newest" ? freshnessBoost(item) * 0.25 : 0;
    const prior = bounded(priorBase + freshness, 0, 1);
    const personal =
      bounded(
        (genreOverlapBoost(item, preferredGenres) * 0.9)
        + watchedDemotion(item, watchedKeys),
        -0.2,
        1
      );

    let score =
      (lexical * weights.lexical)
      + (semantic * weights.semantic)
      + (prior * weights.prior)
      + (Math.max(0, personal) * weights.personal);

    if (title.toLowerCase() === intent.rawQuery.toLowerCase().trim()) score += 0.18;
    if (title.toLowerCase().startsWith(intent.rawQuery.toLowerCase().trim())) score += 0.1;

    const features = opts?.debug
      ? {
        lexical,
        semantic,
        prior,
        personal,
        freshness,
      }
      : undefined;

    return {
      ...item,
      _score: bounded(score, -1, 2),
      _features: features,
    };
  });

  ranked.sort((a, b) => {
    if (b._score !== a._score) return b._score - a._score;
    return (b.popularity ?? 0) - (a.popularity ?? 0);
  });

  return ranked;
}

export function buildFacets(results: TMDBResult[]) {
  const media: Record<string, number> = {};
  const genres: Record<string, number> = {};
  const yearBuckets: Record<string, number> = {};

  for (const item of results) {
    const mediaType = item.media_type || "unknown";
    media[mediaType] = (media[mediaType] ?? 0) + 1;

    for (const genreId of item.genre_ids ?? []) {
      const key = String(genreId);
      genres[key] = (genres[key] ?? 0) + 1;
    }

    const year = getYear(item);
    if (!year) continue;
    const bucketStart = Math.floor(year / 10) * 10;
    const bucket = `${bucketStart}s`;
    yearBuckets[bucket] = (yearBuckets[bucket] ?? 0) + 1;
  }

  return {
    media_type: media,
    genres,
    year_buckets: yearBuckets,
  };
}
