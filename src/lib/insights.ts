import { turso } from "./db";

/**
 * In-house page-view insights, stored in the same Turso database as the
 * Spotify cache. One row per page view:
 *
 *   day      UTC date, YYYY-MM-DD
 *   visitor  a random id the browser keeps in localStorage (no IP, no name)
 *   path     the page viewed
 *   device   desktop | mobile | tablet, from the user agent
 *   is_new   1 on the first row ever stored for that visitor
 */

export type Device = "desktop" | "mobile" | "tablet";

export interface WindowTotals {
  visitors: number;
  views: number;
  newVisitors: number;
}

/** The windows the panel can show. */
export const insightsRanges = ["24h", "7d", "30d"] as const;
export type InsightsRange = (typeof insightsRanges)[number];

export interface InsightsSummary {
  range: InsightsRange;
  /** What one point of the chart covers. */
  unit: "hour" | "day";
  /** One entry per hour or day of the window, oldest first, zero-filled. `at` is the start of it, ISO, UTC. */
  points: { at: string; visitors: number; views: number }[];
  totals: WindowTotals;
  /** The window of the same length immediately before, for the change figures. */
  previous: WindowTotals;
  /** Distinct visitors per device in the window. */
  devices: Record<Device, number>;
}

let ready: Promise<unknown> | null = null;

function ensureTable() {
  ready ??= turso
    .batch(
      [
        `CREATE TABLE IF NOT EXISTS page_views (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          day TEXT NOT NULL,
          visitor TEXT NOT NULL,
          path TEXT NOT NULL,
          device TEXT NOT NULL,
          is_new INTEGER NOT NULL DEFAULT 0,
          created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )`,
        "CREATE INDEX IF NOT EXISTS page_views_day ON page_views (day)",
        "CREATE INDEX IF NOT EXISTS page_views_visitor ON page_views (visitor)",
      ],
      "write"
    )
    .catch((error) => {
      // Let the next request try again rather than caching the failure
      ready = null;
      throw error;
    });
  return ready;
}

const utcDay = (offsetDays = 0) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return date.toISOString().slice(0, 10);
};

export async function recordView(view: { visitor: string; path: string; device: Device }) {
  await ensureTable();
  await turso.execute({
    sql: `INSERT INTO page_views (day, visitor, path, device, is_new)
          SELECT ?, ?, ?, ?, NOT EXISTS (SELECT 1 FROM page_views WHERE visitor = ?)`,
    args: [utcDay(), view.visitor, view.path, view.device, view.visitor],
  });
}

const HOUR_MS = 3600_000;
const DAYS: Record<Exclude<InsightsRange, "24h">, number> = { "7d": 7, "30d": 30 };

/** `created_at` is stored as "YYYY-MM-DD HH:MM:SS" in UTC; this writes a moment the same way. */
const stamp = (ms: number) => new Date(ms).toISOString().slice(0, 19).replace("T", " ");

/**
 * The plan for one window: which rows are in it, which were in the one
 * before, how rows are grouped into points, and the points to fill.
 * Days are whole UTC days, matched on the `day` column. The last 24 hours
 * are the current hour and the 23 before it, matched on `created_at`.
 */
function plan(range: InsightsRange) {
  if (range === "24h") {
    const thisHour = Math.floor(Date.now() / HOUR_MS) * HOUR_MS;
    const start = thisHour - 23 * HOUR_MS;
    return {
      unit: "hour" as const,
      where: "created_at >= ? AND created_at < ?",
      current: [stamp(start), stamp(thisHour + HOUR_MS)],
      previous: [stamp(start - 24 * HOUR_MS), stamp(start)],
      bucket: "strftime('%Y-%m-%dT%H:00:00Z', created_at)",
      points: Array.from({ length: 24 }, (_, index) => `${new Date(start + index * HOUR_MS).toISOString().slice(0, 13)}:00:00Z`),
    };
  }
  const days = DAYS[range];
  return {
    unit: "day" as const,
    where: "day BETWEEN ? AND ?",
    current: [utcDay(-(days - 1)), utcDay()],
    previous: [utcDay(-(2 * days - 1)), utcDay(-days)],
    bucket: "day || 'T00:00:00Z'",
    points: Array.from({ length: days }, (_, index) => `${utcDay(index - (days - 1))}T00:00:00Z`),
  };
}

export async function getSummary(range: InsightsRange = "7d"): Promise<InsightsSummary> {
  await ensureTable();

  const window = plan(range);
  const totalsSql = `SELECT COUNT(*) AS views, COUNT(DISTINCT visitor) AS visitors, COALESCE(SUM(is_new), 0) AS fresh
                     FROM page_views WHERE ${window.where}`;

  const [series, current, previous, devices] = await turso.batch(
    [
      {
        sql: `SELECT ${window.bucket} AS bucket, COUNT(*) AS views, COUNT(DISTINCT visitor) AS visitors
              FROM page_views WHERE ${window.where} GROUP BY bucket`,
        args: window.current,
      },
      { sql: totalsSql, args: window.current },
      { sql: totalsSql, args: window.previous },
      {
        sql: `SELECT device, COUNT(DISTINCT visitor) AS visitors
              FROM page_views WHERE ${window.where} GROUP BY device`,
        args: window.current,
      },
    ],
    "read"
  );

  const byBucket = new Map(series.rows.map((row) => [String(row.bucket), row]));
  const points = window.points.map((at) => {
    const row = byBucket.get(at);
    return { at, visitors: Number(row?.visitors ?? 0), views: Number(row?.views ?? 0) };
  });

  const totals = (row: (typeof current.rows)[number] | undefined): WindowTotals => ({
    visitors: Number(row?.visitors ?? 0),
    views: Number(row?.views ?? 0),
    newVisitors: Number(row?.fresh ?? 0),
  });

  const deviceCounts: Record<Device, number> = { desktop: 0, mobile: 0, tablet: 0 };
  for (const row of devices.rows) {
    const device = String(row.device);
    if (device in deviceCounts) deviceCounts[device as Device] = Number(row.visitors);
  }

  return {
    range,
    unit: window.unit,
    points,
    totals: totals(current.rows[0]),
    previous: totals(previous.rows[0]),
    devices: deviceCounts,
  };
}
