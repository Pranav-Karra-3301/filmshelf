import { NextRequest, NextResponse } from "next/server";

const WATCHMODE_BASE = "https://api.watchmode.com/v1";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const tmdbId = searchParams.get("tmdb_id");
    const mediaType = searchParams.get("media_type");

    if (!tmdbId || !mediaType) {
      return NextResponse.json(
        { error: "tmdb_id and media_type are required" },
        { status: 400 }
      );
    }

    const apiKey = process.env.WATCHMODE_API_KEY;
    if (!apiKey) {
      const response = NextResponse.json({ results: [] });
      response.headers.set("Cache-Control", "public, max-age=3600");
      return response;
    }

    // Watchmode accepts TMDB IDs in the format: movie-{id} or tv-{id}
    const watchmodeId = `${mediaType}-${tmdbId}`;

    // Get streaming sources for this title
    const sourcesRes = await fetch(
      `${WATCHMODE_BASE}/title/${watchmodeId}/sources/?apiKey=${apiKey}&regions=US`,
      { next: { revalidate: 3600 } }
    );

    if (!sourcesRes.ok) {
      // If title not found or API error, return empty gracefully
      const response = NextResponse.json({ results: [] });
      response.headers.set("Cache-Control", "public, max-age=3600");
      return response;
    }

    const sources = await sourcesRes.json();

    // Normalize the Watchmode response into our StreamingSource format
    // Watchmode source types: "sub" (subscription), "rent", "buy", "free", "addon"
    const typeMap: Record<string, string> = {
      sub: "subscription",
      rent: "rent",
      buy: "buy",
      free: "free",
      addon: "subscription",
    };

    // Deduplicate by service name + type (Watchmode can return multiple entries per service for different formats)
    const seen = new Set<string>();
    const normalized = (Array.isArray(sources) ? sources : [])
      .filter((s: { name?: string; type?: string; web_url?: string }) => s.name && s.type && s.web_url)
      .filter((s: { name: string; type: string }) => {
        const key = `${s.name}-${s.type}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map((s: { name: string; type: string; web_url: string; price?: number }) => ({
        service: s.name,
        streamingType: typeMap[s.type] || s.type,
        link: s.web_url,
        price: s.price ? `$${s.price.toFixed(2)}` : undefined,
      }));

    const response = NextResponse.json({ results: normalized });
    response.headers.set("Cache-Control", "public, max-age=3600");
    return response;
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch streaming data" },
      { status: 500 }
    );
  }
}
