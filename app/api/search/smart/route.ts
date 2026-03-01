import { NextRequest, NextResponse } from "next/server";
import { searchCatalog } from "@/lib/searchv2";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("query")?.trim() ?? "";
    if (!query) {
      return NextResponse.json(
        { error: "query parameter is required" },
        { status: 400 }
      );
    }

    if (!process.env.TMDB_API_KEY) {
      return NextResponse.json(
        { error: "API not configured" },
        { status: 500 }
      );
    }

    const data = await searchCatalog({
      q: query,
      mode: "full",
      semantic: "auto",
    });

    const response = NextResponse.json({
      movies: data.movies,
      tvShows: data.tvShows,
      people: data.people,
      results: data.results,
      searchType: data.query_understanding.intent,
      interpretation: data.query_understanding.humanReadable,
      suggestions: [],
      totalResults: data.totalResults,
    });

    response.headers.set("Cache-Control", "public, max-age=120, stale-while-revalidate=600");
    return response;
  } catch {
    return NextResponse.json(
      { error: "Failed to perform smart search" },
      { status: 500 }
    );
  }
}
