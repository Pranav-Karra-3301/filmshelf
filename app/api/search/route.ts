import { NextRequest, NextResponse } from "next/server";
import { searchCatalog } from "@/lib/searchv2";
import type { SearchMedia, SearchMode, SemanticMode } from "@/lib/searchv2/types";

function parseMode(value: string | null): SearchMode {
  return value === "full" ? "full" : "typeahead";
}

function parseMedia(value: string | null): SearchMedia {
  if (value === "movie" || value === "tv") return value;
  return "all";
}

function parseSemantic(value: string | null): SemanticMode {
  if (value === "on" || value === "off") return value;
  return "auto";
}

function parseGenres(value: string | null): number[] {
  if (!value) return [];
  return value
    .split(",")
    .map((v) => Number.parseInt(v.trim(), 10))
    .filter((v) => Number.isFinite(v) && v > 0);
}

function parseYear(value: string | null): number | null {
  if (!value) return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

export async function GET(request: NextRequest) {
  try {
    if (!process.env.TMDB_API_KEY) {
      return NextResponse.json({ error: "API not configured" }, { status: 500 });
    }

    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() ?? "";
    const mode = parseMode(searchParams.get("mode"));
    const media = parseMedia(searchParams.get("media"));
    const genres = parseGenres(searchParams.get("genres"));
    const yearFrom = parseYear(searchParams.get("year_from"));
    const yearTo = parseYear(searchParams.get("year_to"));
    const semantic = parseSemantic(searchParams.get("semantic"));
    const includeAdult = searchParams.get("include_adult") === "true";
    const debug = searchParams.get("debug") === "1";

    if (!q && genres.length === 0 && !yearFrom && !yearTo) {
      return NextResponse.json({ error: "q parameter is required" }, { status: 400 });
    }

    const responseBody = await searchCatalog({
      q,
      mode,
      media,
      genres,
      yearFrom,
      yearTo,
      includeAdult,
      semantic,
      debug,
    });

    const response = NextResponse.json(responseBody);
    if (mode === "typeahead") {
      response.headers.set("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    } else {
      response.headers.set("Cache-Control", "public, max-age=120, stale-while-revalidate=600");
    }
    return response;
  } catch {
    return NextResponse.json(
      { error: "Failed to perform search" },
      { status: 500 }
    );
  }
}
