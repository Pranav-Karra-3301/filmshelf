import type { TMDBResult } from "./types";

const TMDB_BASE = "https://api.themoviedb.org/3";
const DEFAULT_TIMEOUT_MS = 1800;

function getTmdbKey(): string {
  const key = process.env.TMDB_API_KEY;
  if (!key) throw new Error("TMDB_API_KEY is not configured");
  return key;
}

function buildTmdbUrl(path: string, params: Record<string, string>): string {
  const sp = new URLSearchParams({ api_key: getTmdbKey(), ...params });
  return `${TMDB_BASE}${path}?${sp.toString()}`;
}

async function fetchJson<T>(url: string, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<T | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function tmdbMultiSearch(
  query: string,
  includeAdult = false
): Promise<TMDBResult[]> {
  const data = await fetchJson<{ results?: TMDBResult[] }>(
    buildTmdbUrl("/search/multi", {
      query,
      include_adult: includeAdult ? "true" : "false",
      page: "1",
    })
  );
  return data?.results ?? [];
}

export async function tmdbDiscover(
  mediaType: "movie" | "tv",
  params: {
    genres?: number[];
    yearFrom?: number | null;
    yearTo?: number | null;
    sortIntent?: "relevance" | "popular" | "rating" | "newest";
  }
): Promise<TMDBResult[]> {
  const tmdbParams: Record<string, string> = {
    page: "1",
    include_adult: "false",
  };

  if (params.genres && params.genres.length > 0) {
    tmdbParams.with_genres = params.genres.join(",");
  }

  if (params.yearFrom) {
    const key = mediaType === "movie" ? "primary_release_date.gte" : "first_air_date.gte";
    tmdbParams[key] = `${params.yearFrom}-01-01`;
  }
  if (params.yearTo) {
    const key = mediaType === "movie" ? "primary_release_date.lte" : "first_air_date.lte";
    tmdbParams[key] = `${params.yearTo}-12-31`;
  }

  const sortBy = params.sortIntent === "popular"
    ? "popularity.desc"
    : params.sortIntent === "rating"
      ? "vote_average.desc"
      : params.sortIntent === "newest"
        ? (mediaType === "movie" ? "primary_release_date.desc" : "first_air_date.desc")
        : "popularity.desc";

  tmdbParams.sort_by = sortBy;
  tmdbParams["vote_count.gte"] = "50";

  const data = await fetchJson<{ results?: TMDBResult[] }>(
    buildTmdbUrl(`/discover/${mediaType}`, tmdbParams)
  );

  return (data?.results ?? []).map((item) => ({
    ...item,
    media_type: mediaType,
  }));
}

export async function tmdbPersonSearch(
  query: string
): Promise<TMDBResult[]> {
  const data = await fetchJson<{ results?: TMDBResult[] }>(
    buildTmdbUrl("/search/person", { query, page: "1", include_adult: "false" })
  );
  return data?.results ?? [];
}
