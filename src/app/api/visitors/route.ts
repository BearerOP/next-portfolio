import { NextResponse } from "next/server";

/**
 * Total visitors and page views for the production site, from the Vercel
 * Web Analytics API (counts everything since Web Analytics was enabled).
 * https://vercel.com/docs/analytics/web-analytics-api
 *
 * Needs three environment variables (see README or .env.local):
 *   VERCEL_ANALYTICS_TOKEN       a Vercel access token (keep it server-side)
 *   VERCEL_ANALYTICS_PROJECT_ID  the project id, prj_…
 *   VERCEL_ANALYTICS_TEAM_ID     the team id, team_… (omit for a personal account)
 */
const ENDPOINT = "https://api.vercel.com/v1/query/web-analytics/visits/count";

// The total moves slowly; one upstream call an hour is plenty
const REVALIDATE_SECONDS = 3600;

export const revalidate = 3600;

/**
 * "No count to show" is a normal answer, not a failure: the footer simply
 * leaves the counter out. Answering 200 keeps a missing token or an upstream
 * hiccup from showing up as a failed request in every visitor's console.
 */
const unavailable = () => NextResponse.json({ visitors: null, pageviews: null });

export async function GET() {
  const token = process.env.VERCEL_ANALYTICS_TOKEN;
  const projectId = process.env.VERCEL_ANALYTICS_PROJECT_ID;
  const teamId = process.env.VERCEL_ANALYTICS_TEAM_ID;

  if (!token || !projectId) {
    return unavailable();
  }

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
      return unavailable();
    }

    const json: { data?: { visitors?: unknown; pageviews?: unknown } } = await response.json();
    const { visitors, pageviews } = json.data ?? {};
    if (typeof visitors !== "number" || typeof pageviews !== "number") {
      return unavailable();
    }

    return NextResponse.json({ visitors, pageviews });
  } catch (error) {
    console.error("Vercel Web Analytics request failed", error);
    return unavailable();
  }
}
