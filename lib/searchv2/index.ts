import { TTLCache } from "./cache";
import { describeIntent, parseIntent } from "./intent";
import { buildFacets, rankCandidates } from "./rank";
import { scoreSemantics } from "./semantic";
import { tmdbDiscover, tmdbMultiSearch, tmdbPersonSearch } from "./tmdb";
import type {
  SearchIntent,
  SearchRequestOptions,
  SearchResponse,
  TMDBResult,
} from "./types";

const QUERY_CACHE = new TTLCache<SearchResponse>({ ttlMs: 60_000, maxSize: 600 });
const INTENT_CACHE = new TTLCache<SearchIntent>({ ttlMs: 300_000, maxSize: 1000 });

function nowMs() {
  return typeof performance !== "undefined" ? performance.now() : Date.now();
}

function buildCacheKey(opts: SearchRequestOptions): string {
  return JSON.stringify({
    q: opts.q.trim().toLowerCase(),
    mode: opts.mode,
    media: opts.media ?? "all",
    genres: (opts.genres ?? []).slice().sort((a, b) => a - b),
    yearFrom: opts.yearFrom ?? null,
    yearTo: opts.yearTo ?? null,
    semantic: opts.semantic ?? "auto",
    includeAdult: opts.includeAdult ?? false,
    preferredGenres: (opts.preferredGenres ?? []).slice().sort((a, b) => a - b),
  });
}

function inferMediaType(item: TMDBResult): "movie" | "tv" | null {
  if (item.media_type === "movie" || item.media_type === "tv") return item.media_type;
  if (item.title || item.original_title || item.release_date) return "movie";
  if (item.name || item.original_name || item.first_air_date) return "tv";
  return null;
}

function deduplicateMedia(items: TMDBResult[]): TMDBResult[] {
  const seen = new Set<string>();
  const out: TMDBResult[] = [];
  for (const item of items) {
    const media = inferMediaType(item);
    if (!media) continue;
    const normalized = { ...item, media_type: media };
    const key = `${media}:${normalized.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(normalized);
  }
  return out;
}

function emptyResponse(opts: SearchRequestOptions, cacheHit = false): SearchResponse {
  return {
    results: [],
    movies: [],
    tvShows: [],
    people: [],
    totalResults: 0,
    facets: {
      media_type: {},
      genres: {},
      year_buckets: {},
    },
    query_understanding: {
      intent: "title",
      extracted: {
        person: null,
        mood: null,
        genres: opts.genres ?? [],
        yearFrom: opts.yearFrom ?? null,
        yearTo: opts.yearTo ?? null,
        sortIntent: "relevance",
      },
      rewrittenQuery: opts.q.trim(),
      humanReadable: "",
      confidence: 0,
    },
    semantic: {
      enabled: false,
      provider: "disabled",
    },
    debug: opts.debug
      ? {
        timingsMs: {},
        candidateCount: 0,
        cacheHit,
      }
      : undefined,
  };
}

function hasStructuredFilters(intent: SearchIntent): boolean {
  return (
    intent.filters.genres.length > 0
    || !!intent.filters.yearFrom
    || !!intent.filters.yearTo
    || intent.sortIntent !== "relevance"
    || intent.filters.media !== "all"
  );
}

export async function searchCatalog(opts: SearchRequestOptions): Promise<SearchResponse> {
  const startedAt = nowMs();
  const timings: Record<string, number> = {};
  const mark = (name: string, value: number) => {
    timings[name] = Number(value.toFixed(2));
  };

  const rawQuery = opts.q.trim();
  if (!rawQuery && !(opts.genres?.length || opts.yearFrom || opts.yearTo)) {
    return emptyResponse(opts);
  }

  const cacheKey = buildCacheKey(opts);
  const cached = QUERY_CACHE.get(cacheKey);
  if (cached) {
    if (opts.debug) {
      return {
        ...cached,
        debug: {
          ...(cached.debug ?? { timingsMs: {}, candidateCount: cached.results.length, cacheHit: true }),
          cacheHit: true,
        },
      };
    }
    return cached;
  }

  const intentCacheKey = JSON.stringify({
    q: rawQuery.toLowerCase(),
    media: opts.media ?? "all",
    genres: opts.genres ?? [],
    yearFrom: opts.yearFrom ?? null,
    yearTo: opts.yearTo ?? null,
    semantic: opts.semantic ?? "auto",
  });

  let intent = INTENT_CACHE.get(intentCacheKey);
  if (!intent) {
    intent = parseIntent(opts);
    INTENT_CACHE.set(intentCacheKey, intent);
  }
  mark("intent", nowMs() - startedAt);

  const queryForLookup = intent.textTerms.trim() || rawQuery;
  const fetchStart = nowMs();
  const fetches: Promise<TMDBResult[]>[] = [];

  if (queryForLookup) {
    fetches.push(tmdbMultiSearch(queryForLookup, opts.includeAdult ?? false));
  }

  if (hasStructuredFilters(intent)) {
    const targetMedia =
      intent.filters.media === "all"
        ? (["movie", "tv"] as const)
        : ([intent.filters.media] as const);

    for (const mediaType of targetMedia) {
      fetches.push(
        tmdbDiscover(mediaType, {
          genres: intent.filters.genres,
          yearFrom: intent.filters.yearFrom,
          yearTo: intent.filters.yearTo,
          sortIntent: intent.sortIntent,
        })
      );
    }
  }

  let people: TMDBResult[] = [];
  const personPromise = intent.personName
    ? tmdbPersonSearch(intent.personName)
    : Promise.resolve([]);

  const [candidateBatches, personMatches] = await Promise.all([
    Promise.all(fetches),
    personPromise,
  ]);
  mark("retrieval", nowMs() - fetchStart);

  if (personMatches.length > 0) {
    people = personMatches.slice(0, 10);
    for (const person of personMatches.slice(0, 3)) {
      for (const known of person.known_for ?? []) {
        candidateBatches.push([known]);
      }
    }
  }

  const candidates = deduplicateMedia(candidateBatches.flat());
  const candidateLimit = opts.mode === "typeahead" ? 80 : 200;
  const limitedCandidates = candidates.slice(0, candidateLimit);

  const semanticEnabled = intent.semanticNeeded;
  const semanticStart = nowMs();
  const semanticInput = limitedCandidates.map((item) => {
    const title = item.title || item.name || "";
    return `${title}. ${item.overview ?? ""}`;
  });

  const semantic = await scoreSemantics(rawQuery, semanticInput, semanticEnabled);
  mark("semantic", nowMs() - semanticStart);

  const semanticScoresByKey: Record<string, number> = {};
  for (let i = 0; i < limitedCandidates.length; i += 1) {
    const item = limitedCandidates[i];
    const key = `${item.media_type ?? "unknown"}:${item.id}`;
    semanticScoresByKey[key] = semantic.scores[i] ?? 0;
  }

  const rankStart = nowMs();
  const ranked = rankCandidates(limitedCandidates, intent, opts.mode, semanticScoresByKey, {
    preferredGenres: opts.preferredGenres,
    watchedKeys: opts.watchedKeys,
    debug: opts.debug,
  });
  mark("rank", nowMs() - rankStart);

  const resultLimit = opts.mode === "typeahead" ? 12 : 30;
  const resultSet = ranked.slice(0, resultLimit);
  const movies = resultSet.filter((item) => item.media_type === "movie").slice(0, 20);
  const tvShows = resultSet.filter((item) => item.media_type === "tv").slice(0, 20);
  const facets = buildFacets(ranked.slice(0, 120));

  const response: SearchResponse = {
    results: resultSet,
    movies,
    tvShows,
    people,
    totalResults: ranked.length + people.length,
    facets,
    query_understanding: {
      intent: intent.searchType,
      extracted: {
        person: intent.personName,
        mood: intent.mood,
        genres: intent.filters.genres,
        yearFrom: intent.filters.yearFrom,
        yearTo: intent.filters.yearTo,
        sortIntent: intent.sortIntent,
      },
      rewrittenQuery: queryForLookup,
      humanReadable: describeIntent(intent),
      confidence: intent.confidence,
    },
    semantic: {
      enabled: semanticEnabled,
      provider: semantic.provider,
    },
    debug: opts.debug
      ? {
        timingsMs: {
          ...timings,
          total: Number((nowMs() - startedAt).toFixed(2)),
        },
        candidateCount: limitedCandidates.length,
        cacheHit: false,
      }
      : undefined,
  };

  QUERY_CACHE.set(cacheKey, response);
  return response;
}
