import { NextResponse } from "next/server";
import { getSummary, insightsRanges, recordView, type Device, type InsightsRange } from "@/lib/insights";

export const dynamic = "force-dynamic";

/** How long the CDN may serve one summary before asking again. */
const CACHE_SECONDS = 300;

const VISITOR_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|pingdom|monitor|curl|wget|python|axios|node-fetch/i;

function deviceOf(userAgent: string): Device {
  if (/iPad|Tablet|Android(?!.*Mobile)/i.test(userAgent)) return "tablet";
  if (/Mobi|iPhone|iPod|Android/i.test(userAgent)) return "mobile";
  return "desktop";
}

/** The summary the Insights panel draws: /api/insights?range=24h | 7d | 30d (7d when absent or unknown). */
export async function GET(request: Request) {
  const asked = new URL(request.url).searchParams.get("range");
  const range: InsightsRange = insightsRanges.includes(asked as InsightsRange) ? (asked as InsightsRange) : "7d";
  try {
    const summary = await getSummary(range);
    return NextResponse.json(summary, {
      headers: { "Cache-Control": `public, s-maxage=${CACHE_SECONDS}, stale-while-revalidate=${CACHE_SECONDS * 2}` },
    });
  } catch (error) {
    console.error("Insights summary failed", error);
    return NextResponse.json({ error: "Insights are unavailable" }, { status: 503 });
  }
}

/** Records one page view. Always answers 204: the visitor has nothing to do with a failure. */
export async function POST(request: Request) {
  const done = new NextResponse(null, { status: 204 });
  const userAgent = request.headers.get("user-agent") ?? "";
  if (!userAgent || BOT.test(userAgent)) return done;

  try {
    const body: { visitor?: unknown; path?: unknown } = await request.json();
    if (typeof body.visitor !== "string" || !VISITOR_ID.test(body.visitor)) return done;
    if (typeof body.path !== "string" || !body.path.startsWith("/")) return done;

    await recordView({
      visitor: body.visitor.toLowerCase(),
      // The page only: no query string, no fragment, nothing oversized
      path: body.path.split(/[?#]/)[0].slice(0, 200),
      device: deviceOf(userAgent),
    });
  } catch (error) {
    console.error("Insights record failed", error);
  }
  return done;
}
