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

    const mediaType = searchParams.get("media_type") || "movie";
    const sortBy = searchParams.get("sort_by") || "popularity.desc";
    const page = searchParams.get("page") || "1";
    const genre = searchParams.get("genre");
    const year = searchParams.get("year");
    const voteAverageGte = searchParams.get("vote_average_gte");

    const url = new URL(`${TMDB_BASE}/discover/${mediaType}`);
    url.searchParams.set("api_key", key);
    url.searchParams.set("sort_by", sortBy);
    url.searchParams.set("page", page);

    if (genre) {
      url.searchParams.set("with_genres", genre);
    }
    if (year) {
      if (mediaType === "tv") {
        url.searchParams.set("first_air_date_year", year);
      } else {
        url.searchParams.set("primary_release_year", year);
      }
    }
    if (voteAverageGte) {
      url.searchParams.set("vote_average.gte", voteAverageGte);
    }

    const res = await fetch(url.toString());

    if (!res.ok) {
      return NextResponse.json(
        { error: "Failed to fetch discover results" },
        { status: res.status }
      );
    }

    const data = await res.json();
    const response = NextResponse.json(data);
    response.headers.set("Cache-Control", "public, max-age=3600");
    return response;
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch data" },
      { status: 500 }
    );
  }
}
