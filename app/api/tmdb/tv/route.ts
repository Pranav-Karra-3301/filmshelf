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

    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json(
        { error: "TV show ID is required" },
        { status: 400 }
      );
    }

    const res = await fetch(
      `${TMDB_BASE}/tv/${id}?api_key=${key}&append_to_response=credits,videos,similar,recommendations`
    );

    if (!res.ok) {
      return NextResponse.json(
        { error: "Failed to fetch TV show details" },
        { status: res.status }
      );
    }

    const data = await res.json();
    const response = NextResponse.json(data);
    response.headers.set("Cache-Control", "public, max-age=86400");
    return response;
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch data" },
      { status: 500 }
    );
  }
}
