import { NextResponse } from "next/server";
import { getLifetimeTotals } from "@/lib/insights";

/**
 * Total visitors and page views, for the footer.
 *
 * The count is the site's own (Turso, see src/lib/insights.ts), so it has no
 * retention limit. Vercel Web Analytics is asked as well, while it is
 * configured: when its total is ahead, the difference is saved as a baseline,
 * so the figure shown is the larger of the two and stays that way after
 * Vercel drops its older history.
 * https://vercel.com/docs/analytics/web-analytics-api
 *
 * Optional environment variables for the Vercel side:
 *   VERCEL_ANALYTICS_TOKEN       a Vercel access token (keep it server-side)
 *   VERCEL_ANALYTICS_PROJECT_ID  the project id, prj_…
 *   VERCEL_ANALYTICS_TEAM_ID     the team id, team_… (omit for a personal account)
 */
const ENDPOINT = "https://api.vercel.com/v1/query/web-analytics/visits/count";

// The total moves slowly; one count an hour is plenty
const REVALIDATE_SECONDS = 3600;

export const revalidate = 3600;

/**
 * "No count to show" is a normal answer, not a failure: the footer simply
 * leaves the counter out. Answering 200 keeps a database hiccup from showing
 * up as a failed request in every visitor's console.
 */
const unavailable = () => NextResponse.json({ visitors: null, pageviews: null });

/** Vercel's totals, or nothing when it is not configured or does not answer. */
async function vercelTotals() {
  const token = process.env.VERCEL_ANALYTICS_TOKEN;
  const projectId = process.env.VERCEL_ANALYTICS_PROJECT_ID;
  const teamId = process.env.VERCEL_ANALYTICS_TEAM_ID;
  if (!token || !projectId) return undefined;

  const url = new URL(ENDPOINT);
  url.searchParams.set("projectId", projectId);
  if (teamId) url.searchParams.set("teamId", teamId);

  try {
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!response.ok) {
      console.error(`Vercel Web Analytics API responded ${response.status}`);
      return undefined;
    }
    const json: { data?: { visitors?: unknown; pageviews?: unknown } } = await response.json();
    const { visitors, pageviews } = json.data ?? {};
    if (typeof visitors !== "number" || typeof pageviews !== "number") return undefined;
    return { visitors, views: pageviews };
  } catch (error) {
    console.error("Vercel Web Analytics request failed", error);
    return undefined;
  }
}

export async function GET() {
  try {
    return NextResponse.json(await getLifetimeTotals(await vercelTotals()));
  } catch (error) {
    console.error("Visitor count failed", error);
    return unavailable();
  }
}
