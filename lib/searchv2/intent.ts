import type { SearchIntent, SearchRequestOptions } from "./types";

const GENRE_KEYWORDS: Record<string, number[]> = {
  action: [28],
  adventure: [12],
  animation: [16],
  anime: [16],
  comedy: [35],
  funny: [35],
  crime: [80],
  documentary: [99],
  drama: [18],
  family: [10751],
  fantasy: [14],
  history: [36],
  horror: [27],
  scary: [27],
  mystery: [9648],
  romance: [10749],
  "sci-fi": [878],
  scifi: [878],
  thriller: [53],
  war: [10752],
  western: [37],
};

const MOODS: Record<string, { genres: number[]; sort?: SearchIntent["sortIntent"] }> = {
  "feel good": { genres: [35, 10751], sort: "rating" },
  uplifting: { genres: [35, 10751], sort: "rating" },
  dark: { genres: [80, 53] },
  gritty: { genres: [80, 53] },
  "mind-bending": { genres: [878, 53] },
  trippy: { genres: [878, 53] },
  heartwarming: { genres: [18, 10751] },
};

const DECADE_PATTERNS: Array<{ pattern: RegExp; from: number; to: number }> = [
  { pattern: /\b(20s|1920s|twenties)\b/i, from: 1920, to: 1929 },
  { pattern: /\b(30s|1930s|thirties)\b/i, from: 1930, to: 1939 },
  { pattern: /\b(40s|1940s|forties)\b/i, from: 1940, to: 1949 },
  { pattern: /\b(50s|1950s|fifties)\b/i, from: 1950, to: 1959 },
  { pattern: /\b(60s|1960s|sixties)\b/i, from: 1960, to: 1969 },
  { pattern: /\b(70s|1970s|seventies)\b/i, from: 1970, to: 1979 },
  { pattern: /\b(80s|1980s|eighties)\b/i, from: 1980, to: 1989 },
  { pattern: /\b(90s|1990s|nineties)\b/i, from: 1990, to: 1999 },
  { pattern: /\b2000s\b/i, from: 2000, to: 2009 },
  { pattern: /\b2010s\b/i, from: 2010, to: 2019 },
  { pattern: /\b2020s\b/i, from: 2020, to: 2029 },
];

const PERSON_PATTERNS: RegExp[] = [
  /(?:movies?|shows?|series)\s+(?:with|by|starring|featuring|from)\s+(.+)/i,
  /(?:directed\s+by|director)\s+(.+)/i,
  /(.+?)\s+(?:movies?|films?|shows?|series)$/i,
];

const SORT_KEYWORDS: Array<{ pattern: RegExp; intent: SearchIntent["sortIntent"] }> = [
  { pattern: /\b(best|top|highest[\s-]?rated)\b/i, intent: "rating" },
  { pattern: /\b(popular|trending|hot)\b/i, intent: "popular" },
  { pattern: /\b(new|newest|latest|recent)\b/i, intent: "newest" },
];

const FILLER_WORDS = new Set([
  "movie",
  "movies",
  "film",
  "films",
  "show",
  "shows",
  "series",
  "tv",
  "find",
  "search",
  "for",
  "me",
  "some",
  "the",
  "a",
  "an",
  "give",
  "want",
  "like",
  "with",
  "from",
  "about",
  "watch",
  "something",
]);

const EXACT_YEAR_PATTERN = /\b((?:19|20)\d{2})\b/;
const MEDIA_TV_PATTERN = /\b(tv|show|shows|series)\b/i;
const MEDIA_MOVIE_PATTERN = /\b(movie|movies|film|films)\b/i;

function normalizeWhitespace(input: string): string {
  return input.replace(/\s+/g, " ").trim();
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function deriveHumanReadable(parts: string[]): string {
  return parts.join(", ");
}

export function parseIntent(opts: SearchRequestOptions): SearchIntent {
  const rawQuery = opts.q.trim();
  const lower = rawQuery.toLowerCase();

  const extractedSignals: string[] = [];
  const genreSet = new Set<number>(opts.genres ?? []);
  let personName: string | null = null;
  let mood: string | null = null;
  let sortIntent: SearchIntent["sortIntent"] = "relevance";
  let yearFrom = opts.yearFrom ?? null;
  let yearTo = opts.yearTo ?? null;
  let working = lower;

  for (const [moodLabel, value] of Object.entries(MOODS)) {
    if (!working.includes(moodLabel)) continue;
    mood = moodLabel;
    value.genres.forEach((g) => genreSet.add(g));
    if (value.sort) sortIntent = value.sort;
    working = working.replace(moodLabel, " ");
    extractedSignals.push(`mood:${moodLabel}`);
    break;
  }

  for (const { pattern, intent } of SORT_KEYWORDS) {
    if (!pattern.test(working)) continue;
    sortIntent = intent;
    working = working.replace(pattern, " ");
    extractedSignals.push(`sort:${intent}`);
    break;
  }

  if (!yearFrom || !yearTo) {
    for (const { pattern, from, to } of DECADE_PATTERNS) {
      const match = working.match(pattern);
      if (!match) continue;
      yearFrom = from;
      yearTo = to;
      working = working.replace(pattern, " ");
      extractedSignals.push(`decade:${from}s`);
      break;
    }
  }

  if (!yearFrom && !yearTo) {
    const yearMatch = working.match(EXACT_YEAR_PATTERN);
    if (yearMatch?.[1]) {
      const year = Number.parseInt(yearMatch[1], 10);
      yearFrom = year;
      yearTo = year;
      working = working.replace(EXACT_YEAR_PATTERN, " ");
      extractedSignals.push(`year:${year}`);
    }
  }

  for (const pattern of PERSON_PATTERNS) {
    const match = rawQuery.match(pattern);
    if (!match?.[1]) continue;
    const candidate = normalizeWhitespace(match[1]);
    if (candidate.length < 2) continue;
    personName = candidate;
    extractedSignals.push(`person:${candidate}`);
    break;
  }

  const words = working
    .split(/\s+/)
    .map((w) => w.replace(/[^a-z-]/g, ""))
    .filter(Boolean);

  const survivingWords: string[] = [];
  for (const word of words) {
    const mapped = GENRE_KEYWORDS[word];
    if (mapped) {
      mapped.forEach((g) => genreSet.add(g));
      extractedSignals.push(`genre:${word}`);
      continue;
    }
    if (!FILLER_WORDS.has(word) && word.length > 1) {
      survivingWords.push(word);
    }
  }

  const normalizedQuery = normalizeWhitespace(rawQuery.toLowerCase());
  const textTerms = normalizeWhitespace(survivingWords.join(" ")) || rawQuery;
  const media = opts.media
    ?? (MEDIA_TV_PATTERN.test(rawQuery)
      ? "tv"
      : MEDIA_MOVIE_PATTERN.test(rawQuery)
        ? "movie"
        : "all");

  let searchType: SearchIntent["searchType"] = "title";
  if (personName) searchType = "person";
  else if (mood) searchType = "mood";
  else if (genreSet.size > 0 && textTerms !== rawQuery) searchType = "mixed";
  else if (genreSet.size > 0) searchType = "genre";

  const termCount = textTerms.split(/\s+/).filter(Boolean).length;
  const descriptivePattern = /\b(similar to|like|about|vibe|in the mood)\b/i;
  const semanticNeeded =
    (opts.semantic === "on")
    || (
      opts.semantic !== "off"
      && (searchType === "mood" || termCount >= 4 || descriptivePattern.test(rawQuery))
    );

  const confidenceBase = 0.45;
  const confidence = clamp(
    confidenceBase
      + (extractedSignals.length * 0.08)
      + (textTerms !== rawQuery ? 0.1 : 0)
      + (personName ? 0.1 : 0),
    0.2,
    0.98
  );

  return {
    rawQuery,
    normalizedQuery,
    textTerms,
    filters: {
      media,
      genres: Array.from(genreSet),
      yearFrom,
      yearTo,
    },
    personName,
    mood,
    sortIntent,
    searchType,
    semanticNeeded,
    confidence,
    extractedSignals,
  };
}

export function describeIntent(intent: SearchIntent): string {
  const parts: string[] = [];
  if (intent.mood) parts.push(`mood: ${intent.mood}`);
  if (intent.personName) parts.push(`person: ${intent.personName}`);
  if (intent.filters.genres.length > 0) parts.push("genre filters active");
  if (intent.filters.yearFrom && intent.filters.yearTo) {
    if (intent.filters.yearFrom === intent.filters.yearTo) {
      parts.push(`year ${intent.filters.yearFrom}`);
    } else {
      parts.push(`${intent.filters.yearFrom}-${intent.filters.yearTo}`);
    }
  }
  if (intent.filters.media !== "all") parts.push(`media: ${intent.filters.media}`);
  if (intent.sortIntent !== "relevance") parts.push(`sorted by ${intent.sortIntent}`);
  return deriveHumanReadable(parts);
}
