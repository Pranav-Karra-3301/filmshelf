import { NextRequest, NextResponse } from "next/server";
import { searchCatalog } from "@/lib/searchv2";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("query")?.trim() ?? "";
    const mode = searchParams.get("mode") || "direct";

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

    const mappedMode = mode === "ai" ? "full" : "typeahead";
    const semantic = mode === "ai" ? "auto" : "off";

    const data = await searchCatalog({
      q: query,
      mode: mappedMode,
      semantic,
    });

    const compatibilityResponse = {
      results: data.results,
      movies: data.movies,
      tvShows: data.tvShows,
      people: data.people,
      interpretation: data.query_understanding.humanReadable,
      aiInterpretation: mode === "ai" ? data.query_understanding.humanReadable : null,
      aiPowered: mode === "ai" && data.semantic.enabled,
      searchType: mode === "ai" ? "ai" : "direct",
      totalResults: data.totalResults,
    };

    const response = NextResponse.json(compatibilityResponse);
    response.headers.set("Cache-Control", "public, max-age=120, stale-while-revalidate=600");
    return response;
  } catch {
    return NextResponse.json(
      { error: "Failed to perform search" },
      { status: 500 }
    );
  }
}
