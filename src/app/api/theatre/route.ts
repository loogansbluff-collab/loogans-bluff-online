import { artists } from "@/data/tunes";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("list");
  if (id !== "PLQWjTluXwSFk" && id !== "PLQhrM0wiN4Vk" && id !== "PLXgxFhEvLHE0" && !artists.some(a => a.id === id)) {
    return new NextResponse(null, { status: 400 });
  }
  try {
    const feed = await fetch("https://www.youtube.com/feeds/videos.xml?playlist_id=" + id, {
      next: { revalidate: 300 }, signal: AbortSignal.timeout(7000),
    });
    if (feed.ok) {
      const xml = await feed.text();
      if (xml.includes("<feed ")) return new NextResponse(xml, {
        headers: {
          "Content-Type": "application/atom+xml; charset=utf-8",
          "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
          "Content-Security-Policy": "default-src 'none'",
        },
      });
    }
  } catch { /* The embedded player can supply the list independently. */ }
  return new NextResponse(null, { status: 502 });
}
