export type SearchMode = "typeahead" | "full";
export type SearchMedia = "all" | "movie" | "tv";
export type SemanticMode = "on" | "off" | "auto";

export interface TMDBResult {
  id: number;
  media_type?: string;
  title?: string;
  original_title?: string;
  name?: string;
  original_name?: string;
  poster_path?: string | null;
  profile_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  vote_count?: number;
  popularity?: number;
  genre_ids?: number[];
  overview?: string;
  known_for?: TMDBResult[];
  known_for_department?: string;
  original_language?: string;
  adult?: boolean;
}

export interface SearchFilters {
  media: SearchMedia;
  genres: number[];
  yearFrom: number | null;
  yearTo: number | null;
}

export interface SearchIntent {
  rawQuery: string;
  normalizedQuery: string;
  textTerms: string;
  filters: SearchFilters;
  personName: string | null;
  mood: string | null;
  sortIntent: "relevance" | "popular" | "rating" | "newest";
  searchType: "title" | "genre" | "person" | "mood" | "mixed";
  semanticNeeded: boolean;
  confidence: number;
  extractedSignals: string[];
}

export interface QueryUnderstanding {
  intent: SearchIntent["searchType"];
  extracted: {
    person: string | null;
    mood: string | null;
    genres: number[];
    yearFrom: number | null;
    yearTo: number | null;
    sortIntent: SearchIntent["sortIntent"];
  };
  rewrittenQuery: string;
  humanReadable: string;
  confidence: number;
}

export interface SearchRequestOptions {
  q: string;
  mode: SearchMode;
  media?: SearchMedia;
  genres?: number[];
  yearFrom?: number | null;
  yearTo?: number | null;
  includeAdult?: boolean;
  semantic?: SemanticMode;
  preferredGenres?: number[];
  watchedKeys?: string[];
  debug?: boolean;
}

export interface RankedResult extends TMDBResult {
  _score: number;
  _features?: Record<string, number>;
}

export interface SearchResponse {
  results: RankedResult[];
  movies: RankedResult[];
  tvShows: RankedResult[];
  people: TMDBResult[];
  totalResults: number;
  facets: {
    media_type: Record<string, number>;
    genres: Record<string, number>;
    year_buckets: Record<string, number>;
  };
  query_understanding: QueryUnderstanding;
  semantic: {
    enabled: boolean;
    provider: "zvec" | "fallback" | "disabled";
  };
  debug?: {
    timingsMs: Record<string, number>;
    candidateCount: number;
    cacheHit: boolean;
  };
}
