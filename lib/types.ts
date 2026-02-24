export interface Movie {
  id: number;
  title: string;
  original_title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  vote_average: number;
  vote_count: number;
  popularity: number;
  genre_ids: number[];
  adult: boolean;
  original_language: string;
  media_type?: "movie";
}

export interface TVShow {
  id: number;
  name: string;
  original_name: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  first_air_date: string;
  vote_average: number;
  vote_count: number;
  popularity: number;
  genre_ids: number[];
  origin_country: string[];
  original_language: string;
  media_type?: "tv";
}

export type MediaItem = (Movie | TVShow) & { media_type: "movie" | "tv" };

export interface MovieDetail extends Movie {
  runtime: number;
  genres: Genre[];
  production_companies: ProductionCompany[];
  budget: number;
  revenue: number;
  status: string;
  tagline: string;
  credits: Credits;
  videos: { results: Video[] };
  similar: { results: Movie[] };
  recommendations: { results: Movie[] };
}

export interface TVShowDetail extends TVShow {
  number_of_seasons: number;
  number_of_episodes: number;
  genres: Genre[];
  created_by: { id: number; name: string; profile_path: string | null }[];
  networks: { id: number; name: string; logo_path: string | null }[];
  status: string;
  tagline: string;
  credits: Credits;
  videos: { results: Video[] };
  similar: { results: TVShow[] };
  recommendations: { results: TVShow[] };
  seasons: Season[];
}

export interface Genre {
  id: number;
  name: string;
}

export interface ProductionCompany {
  id: number;
  name: string;
  logo_path: string | null;
  origin_country: string;
}

export interface CastMember {
  id: number;
  name: string;
  character: string;
  profile_path: string | null;
  order: number;
}

export interface CrewMember {
  id: number;
  name: string;
  job: string;
  department: string;
  profile_path: string | null;
}

export interface Credits {
  cast: CastMember[];
  crew: CrewMember[];
}

export interface Video {
  id: string;
  key: string;
  name: string;
  site: string;
  type: string;
  official: boolean;
}

export interface Season {
  id: number;
  name: string;
  overview: string;
  poster_path: string | null;
  season_number: number;
  episode_count: number;
  air_date: string;
}

export interface StreamingInfo {
  source_id: number;
  name: string;
  type: "sub" | "rent" | "buy" | "free" | "addon";
  region: string;
  web_url: string;
  format: string;
  price?: number;
  seasons?: number;
  episodes?: number;
}

// Normalized for display
export interface StreamingSource {
  service: string;
  streamingType: "subscription" | "rent" | "buy" | "free";
  link: string;
  price?: string;
}

export interface WatchlistItem {
  id: string;
  mediaId: number;
  mediaType: "movie" | "tv";
  title: string;
  posterPath: string | null;
  voteAverage: number;
  addedAt: number;
  status: "want_to_watch" | "watching" | "watched";
  rating?: number;
  notes?: string;
}

export interface UserProfile {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  createdAt: number;
  watchlistCount: number;
  watchedCount: number;
  favoriteGenres: string[];
}

export interface TMDBResponse<T> {
  page: number;
  results: T[];
  total_pages: number;
  total_results: number;
}

export const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";

export const posterSizes = {
  small: `${TMDB_IMAGE_BASE}/w185`,
  medium: `${TMDB_IMAGE_BASE}/w342`,
  large: `${TMDB_IMAGE_BASE}/w500`,
  original: `${TMDB_IMAGE_BASE}/original`,
} as const;

export const backdropSizes = {
  small: `${TMDB_IMAGE_BASE}/w300`,
  medium: `${TMDB_IMAGE_BASE}/w780`,
  large: `${TMDB_IMAGE_BASE}/w1280`,
  original: `${TMDB_IMAGE_BASE}/original`,
} as const;

export const GENRES: Record<number, string> = {
  28: "Action",
  12: "Adventure",
  16: "Animation",
  35: "Comedy",
  80: "Crime",
  99: "Documentary",
  18: "Drama",
  10751: "Family",
  14: "Fantasy",
  36: "History",
  27: "Horror",
  10402: "Music",
  9648: "Mystery",
  10749: "Romance",
  878: "Science Fiction",
  10770: "TV Movie",
  53: "Thriller",
  10752: "War",
  37: "Western",
  10759: "Action & Adventure",
  10762: "Kids",
  10763: "News",
  10764: "Reality",
  10765: "Sci-Fi & Fantasy",
  10766: "Soap",
  10767: "Talk",
  10768: "War & Politics",
};
