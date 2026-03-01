const TMDB_BASE = "https://api.themoviedb.org/3";

async function tmdbFetch<T>(endpoint: string, params: Record<string, string> = {}): Promise<T> {
  const key = process.env.TMDB_API_KEY || process.env.NEXT_PUBLIC_TMDB_API_KEY;
  if (!key) throw new Error("TMDB_API_KEY is not configured");

  const url = new URL(`${TMDB_BASE}${endpoint}`);
  url.searchParams.set("api_key", key);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));

  const res = await fetch(url.toString(), { next: { revalidate: 3600 } });
  if (!res.ok) throw new Error(`TMDB API error: ${res.status} ${res.statusText}`);
  return res.json();
}

// ── Trending ──────────────────────────────────────────────────────

export function getTrending(
  mediaType: "movie" | "tv" | "all" = "all",
  timeWindow: "day" | "week" = "week",
  page = 1
) {
  return tmdbFetch(`/trending/${mediaType}/${timeWindow}`, { page: String(page) });
}

// ── Discover ──────────────────────────────────────────────────────

export function discoverMovies(params: Record<string, string> = {}) {
  return tmdbFetch("/discover/movie", { sort_by: "popularity.desc", ...params });
}

export function discoverTV(params: Record<string, string> = {}) {
  return tmdbFetch("/discover/tv", { sort_by: "popularity.desc", ...params });
}

// ── Search ────────────────────────────────────────────────────────

export function searchMulti(query: string, page = 1) {
  return tmdbFetch("/search/multi", { query, page: String(page), include_adult: "false" });
}

export function searchMovies(query: string, page = 1) {
  return tmdbFetch("/search/movie", { query, page: String(page) });
}

export function searchTV(query: string, page = 1) {
  return tmdbFetch("/search/tv", { query, page: String(page) });
}

// ── Details ───────────────────────────────────────────────────────

export function getMovieDetail(id: number) {
  return tmdbFetch(`/movie/${id}`, { append_to_response: "credits,videos,similar,recommendations" });
}

export function getTVDetail(id: number) {
  return tmdbFetch(`/tv/${id}`, { append_to_response: "credits,videos,similar,recommendations" });
}

// ── Genre Lists ───────────────────────────────────────────────────

export function getMovieGenres() {
  return tmdbFetch<{ genres: { id: number; name: string }[] }>("/genre/movie/list");
}

export function getTVGenres() {
  return tmdbFetch<{ genres: { id: number; name: string }[] }>("/genre/tv/list");
}

// ── Now Playing / Top Rated / Upcoming ────────────────────────────

export function getNowPlaying(page = 1) {
  return tmdbFetch("/movie/now_playing", { page: String(page) });
}

export function getTopRated(mediaType: "movie" | "tv" = "movie", page = 1) {
  return tmdbFetch(`/${mediaType}/top_rated`, { page: String(page) });
}

export function getUpcoming(page = 1) {
  return tmdbFetch("/movie/upcoming", { page: String(page) });
}

export function getPopular(mediaType: "movie" | "tv" = "movie", page = 1) {
  return tmdbFetch(`/${mediaType}/popular`, { page: String(page) });
}
