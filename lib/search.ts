// Smart search utilities - fuzzy matching and natural language query parsing

export function levenshteinDistance(a: string, b: string): number {
  const la = a.length;
  const lb = b.length;
  const dp: number[][] = Array.from({ length: la + 1 }, () =>
    Array(lb + 1).fill(0)
  );
  for (let i = 0; i <= la; i++) dp[i][0] = i;
  for (let j = 0; j <= lb; j++) dp[0][j] = j;
  for (let i = 1; i <= la; i++) {
    for (let j = 1; j <= lb; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[la][lb];
}

export function similarity(a: string, b: string): number {
  const al = a.toLowerCase();
  const bl = b.toLowerCase();
  if (al === bl) return 1;
  const maxLen = Math.max(al.length, bl.length);
  if (maxLen === 0) return 1;
  return 1 - levenshteinDistance(al, bl) / maxLen;
}

// --- Genre mapping ---

const GENRE_KEYWORDS: Record<string, number[]> = {
  scary: [27],
  horror: [27],
  creepy: [27],
  funny: [35],
  comedy: [35],
  hilarious: [35],
  romantic: [10749],
  love: [10749],
  romance: [10749],
  action: [28],
  fight: [28],
  explosive: [28],
  "sci-fi": [878],
  scifi: [878],
  space: [878],
  alien: [878],
  future: [878],
  animated: [16],
  cartoon: [16],
  anime: [16],
  pixar: [16],
  animation: [16],
  thriller: [53],
  suspense: [53],
  intense: [53],
  drama: [18],
  emotional: [18],
  sad: [18],
  documentary: [99],
  doc: [99],
  real: [99],
  fantasy: [14],
  magic: [14],
  mythical: [14],
  mystery: [9648],
  detective: [9648],
  whodunit: [9648],
  war: [10752],
  military: [10752],
  battle: [10752],
  western: [37],
  cowboy: [37],
  crime: [80],
  heist: [80],
  mafia: [80],
  gangster: [80],
  family: [10751],
  kids: [10751],
  children: [10751],
  music: [10402],
  musical: [10402],
  concert: [10402],
  history: [36],
  historical: [36],
  period: [36],
  adventure: [12],
  quest: [12],
  journey: [12],
};

// --- Mood mapping (mood -> genre combos + optional sort) ---

const MOOD_MAP: Record<
  string,
  { genres: number[]; sort?: string }
> = {
  "feel good": { genres: [35, 10751], sort: "vote_average.desc" },
  uplifting: { genres: [35, 10751], sort: "vote_average.desc" },
  dark: { genres: [80, 53] },
  gritty: { genres: [80, 53] },
  "mind-bending": { genres: [878, 53] },
  trippy: { genres: [878, 53] },
  heartwarming: { genres: [18, 10751] },
};

// --- Decade patterns ---

interface DecadeRange {
  start: number;
  end: number;
}

const DECADE_PATTERNS: { pattern: RegExp; range: DecadeRange }[] = [
  { pattern: /\b(20s|1920s|twenties)\b/i, range: { start: 1920, end: 1929 } },
  { pattern: /\b(30s|1930s|thirties)\b/i, range: { start: 1930, end: 1939 } },
  { pattern: /\b(40s|1940s|forties)\b/i, range: { start: 1940, end: 1949 } },
  { pattern: /\b(50s|1950s|fifties)\b/i, range: { start: 1950, end: 1959 } },
  { pattern: /\b(60s|1960s|sixties)\b/i, range: { start: 1960, end: 1969 } },
  { pattern: /\b(70s|1970s|seventies)\b/i, range: { start: 1970, end: 1979 } },
  { pattern: /\b(80s|1980s|eighties)\b/i, range: { start: 1980, end: 1989 } },
  { pattern: /\b(90s|1990s|nineties)\b/i, range: { start: 1990, end: 1999 } },
  { pattern: /\b2000s\b/i, range: { start: 2000, end: 2009 } },
  { pattern: /\b2010s\b/i, range: { start: 2010, end: 2019 } },
  { pattern: /\b2020s\b/i, range: { start: 2020, end: 2029 } },
  {
    pattern: /\b(classic|old)\b/i,
    range: { start: 1920, end: 1979 },
  },
];

// --- Sort patterns ---

const SORT_PATTERNS: { pattern: RegExp; sort: string }[] = [
  { pattern: /\b(best|top|highest[\s-]?rated)\b/i, sort: "vote_average.desc" },
  {
    pattern: /\b(popular|trending|hot)\b/i,
    sort: "popularity.desc",
  },
  {
    pattern: /\b(newest|latest)\b/i,
    sort: "primary_release_date.desc",
  },
];

// --- Person detection patterns ---

const PERSON_PATTERNS: RegExp[] = [
  /(?:movies?\s+(?:with|by|starring|featuring|from))\s+(.+)/i,
  /(?:directed\s+by|director)\s+(.+)/i,
  /(?:starring)\s+(.+)/i,
  /(.+?)\s+(?:movies?|films?|shows?|series)$/i,
];

// --- Exact year ---

const EXACT_YEAR_PATTERN = /\b((?:19|20)\d{2})\b/;

// --- Parsed query interface ---

export interface ParsedQuery {
  rawQuery: string;
  searchTerms: string;
  genres: number[];
  decade: DecadeRange | null;
  yearExact: number | null;
  personName: string | null;
  mood: string | null;
  sortBy: string | null;
  searchType:
    | "title"
    | "genre"
    | "person"
    | "mood"
    | "similar"
    | "mixed";
}

export function parseQuery(query: string): ParsedQuery {
  const raw = query.trim();
  let remaining = raw.toLowerCase();

  const detectedGenres: Set<number> = new Set();
  let decade: DecadeRange | null = null;
  let yearExact: number | null = null;
  let personName: string | null = null;
  let mood: string | null = null;
  let sortBy: string | null = null;

  // 1. Mood detection (multi-word, check first)
  for (const [moodKey, moodVal] of Object.entries(MOOD_MAP)) {
    if (remaining.includes(moodKey)) {
      mood = moodKey;
      moodVal.genres.forEach((g) => detectedGenres.add(g));
      if (moodVal.sort) sortBy = moodVal.sort;
      remaining = remaining.replace(moodKey, " ");
      break;
    }
  }

  // 2. Decade detection
  for (const { pattern, range } of DECADE_PATTERNS) {
    const match = remaining.match(pattern);
    if (match) {
      decade = range;
      remaining = remaining.replace(pattern, " ");
      break;
    }
  }

  // 3. "recent" / "new" - treat as decade if no decade yet
  if (
    !decade &&
    /\b(recent|new)\b/i.test(remaining)
  ) {
    decade = { start: 2020, end: 2029 };
    remaining = remaining.replace(/\b(recent|new)\b/i, " ");
  }

  // 4. Exact year (only if no decade)
  if (!decade) {
    const yearMatch = remaining.match(EXACT_YEAR_PATTERN);
    if (yearMatch) {
      yearExact = parseInt(yearMatch[1], 10);
      remaining = remaining.replace(EXACT_YEAR_PATTERN, " ");
    }
  }

  // 5. Sort detection
  for (const { pattern, sort } of SORT_PATTERNS) {
    if (pattern.test(remaining)) {
      sortBy = sort;
      remaining = remaining.replace(pattern, " ");
      break;
    }
  }

  // 6. Genre keyword detection
  const words = remaining.split(/\s+/);
  const nonGenreWords: string[] = [];
  for (const word of words) {
    const clean = word.replace(/[^a-z-]/g, "");
    if (GENRE_KEYWORDS[clean]) {
      GENRE_KEYWORDS[clean].forEach((g) => detectedGenres.add(g));
    } else if (clean.length > 0) {
      nonGenreWords.push(clean);
    }
  }

  // 7. Person detection (on original query)
  for (const pattern of PERSON_PATTERNS) {
    const match = raw.match(pattern);
    if (match && match[1]) {
      const name = match[1].trim();
      // Only treat as person if the name has at least 2 characters and isn't a genre keyword
      if (name.length >= 2 && !GENRE_KEYWORDS[name.toLowerCase()]) {
        personName = name;
        break;
      }
    }
  }

  // Build cleaned search terms - remove filler words
  const fillerWords = new Set([
    "movies",
    "movie",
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
    "good",
    "great",
    "i",
    "to",
    "watch",
    "see",
    "something",
  ]);

  const searchTerms = nonGenreWords
    .filter((w) => !fillerWords.has(w) && w.length > 1)
    .join(" ")
    .trim();

  // Determine search type
  const genres = Array.from(detectedGenres);
  let searchType: ParsedQuery["searchType"] = "title";
  if (personName) {
    searchType = "person";
  } else if (mood) {
    searchType = "mood";
  } else if (genres.length > 0 && searchTerms.length === 0) {
    searchType = "genre";
  } else if (genres.length > 0 && searchTerms.length > 0) {
    searchType = "mixed";
  }

  return {
    rawQuery: raw,
    searchTerms: searchTerms || raw,
    genres,
    decade,
    yearExact,
    personName,
    mood,
    sortBy,
    searchType,
  };
}

// Genre ID -> name for description (avoids importing from types to prevent circular deps)
const GENRE_NAMES: Record<number, string> = {
  28: "Action", 12: "Adventure", 16: "Animation", 35: "Comedy", 80: "Crime",
  99: "Documentary", 18: "Drama", 10751: "Family", 14: "Fantasy", 36: "History",
  27: "Horror", 10402: "Music", 9648: "Mystery", 10749: "Romance",
  878: "Science Fiction", 53: "Thriller", 10752: "War", 37: "Western",
};

// Human-readable description of what the parser detected
export function describeParsed(parsed: ParsedQuery): string {
  const parts: string[] = [];
  if (parsed.mood) parts.push(`Mood: "${parsed.mood}"`);
  if (parsed.genres.length > 0) {
    const names = parsed.genres
      .map((id: number) => GENRE_NAMES[id])
      .filter(Boolean);
    if (names.length) parts.push(names.join(" + "));
  }
  if (parsed.decade)
    parts.push(`${parsed.decade.start}s`);
  if (parsed.yearExact) parts.push(`Year: ${parsed.yearExact}`);
  if (parsed.personName) parts.push(`Person: "${parsed.personName}"`);
  if (parsed.sortBy) {
    const sortLabels: Record<string, string> = {
      "vote_average.desc": "Highest Rated",
      "popularity.desc": "Most Popular",
      "primary_release_date.desc": "Newest First",
    };
    parts.push(sortLabels[parsed.sortBy] || parsed.sortBy);
  }
  return parts.length > 0 ? parts.join(" / ") : "";
}
