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

    const mediaType = searchParams.get("media_type") || "all";
    const timeWindow = searchParams.get("time_window") || "week";
    const page = searchParams.get("page") || "1";

    const res = await fetch(
      `${TMDB_BASE}/trending/${mediaType}/${timeWindow}?api_key=${key}&page=${page}`
    );

    if (!res.ok) {
      return NextResponse.json(
        { error: "Failed to fetch trending data" },
        { status: res.status }
      );
    }

    const data = await res.json();
    const response = NextResponse.json(data);
    response.headers.set("Cache-Control", "public, max-age=1800");
    return response;
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch data" },
      { status: 500 }
    );
  }
}
