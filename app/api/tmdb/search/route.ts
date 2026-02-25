import { NextRequest, NextResponse } from "next/server";

const TMDB_BASE = "https://api.themoviedb.org/3";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const key = process.env.TMDB_API_KEY;
    if (!key) {
      return NextResponse.json(
        { error: "API key not configured" },
        { status: 500 }
      );
    }

    const query = searchParams.get("query");
    if (!query) {
      return NextResponse.json(
        { error: "Query parameter is required" },
        { status: 400 }
      );
    }

    const page = searchParams.get("page") || "1";

    const res = await fetch(
      `${TMDB_BASE}/search/multi?api_key=${key}&query=${encodeURIComponent(query)}&page=${page}&include_adult=false`
    );

    if (!res.ok) {
      return NextResponse.json(
        { error: "Failed to fetch search results" },
        { status: res.status }
      );
    }

    const data = await res.json();

    data.results = data.results.filter(
      (item: { media_type: string }) => item.media_type !== "person"
    );

    const response = NextResponse.json(data);
    response.headers.set("Cache-Control", "public, max-age=600");
    return response;
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch data" },
      { status: 500 }
    );
  }
}
