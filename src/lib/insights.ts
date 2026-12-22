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
export const insightsRanges = ["24h", "7d", "30d", "90d", "all"] as const;
export type InsightsRange = (typeof insightsRanges)[number];

export interface InsightsSummary {
  range: InsightsRange;
  /** What one point of the chart covers. */
  unit: "hour" | "day" | "month";
  /** One entry per hour, day or month of the window, oldest first, zero-filled. `at` is the start of it, ISO, UTC. */
  points: { at: string; visitors: number; views: number }[];
  totals: WindowTotals;
  /** The window of the same length immediately before, for the change figures. `null` for all time: nothing came before. */
  previous: WindowTotals | null;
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
        // One row: what to add to the counts above for visits from before this table existed
        `CREATE TABLE IF NOT EXISTS insights_baseline (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          visitors INTEGER NOT NULL DEFAULT 0,
          views INTEGER NOT NULL DEFAULT 0
        )`,
        "INSERT OR IGNORE INTO insights_baseline (id, visitors, views) VALUES (1, 0, 0)",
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
const DAYS: Record<Exclude<InsightsRange, "24h" | "all">, number> = { "7d": 7, "30d": 30, "90d": 90 };
/** All time is charted by the day up to this many days, and by the month beyond it. */
const MAX_DAILY_POINTS = 90;

/** `created_at` is stored as "YYYY-MM-DD HH:MM:SS" in UTC; this writes a moment the same way. */
const stamp = (ms: number) => new Date(ms).toISOString().slice(0, 19).replace("T", " ");

/**
 * The plan for one window: which rows are in it, which were in the one
 * before, how rows are grouped into points, and the points to fill.
 * Days are whole UTC days, matched on the `day` column. The last 24 hours
 * are the current hour and the 23 before it, matched on `created_at`.
 */
async function plan(range: InsightsRange) {
  if (range === "all") {
    const first = await turso.execute("SELECT MIN(day) AS first FROM page_views");
    const today = utcDay();
    const from = String(first.rows[0]?.first ?? today);
    const span = Math.round((Date.parse(today) - Date.parse(from)) / (24 * HOUR_MS)) + 1;
    if (span <= MAX_DAILY_POINTS) {
      return {
        unit: "day" as const,
        where: "day BETWEEN ? AND ?",
        current: [from, today],
        previous: null,
        bucket: "day || 'T00:00:00Z'",
        points: Array.from({ length: span }, (_, index) => `${utcDay(index - (span - 1))}T00:00:00Z`),
      };
    }
    const months: string[] = [];
    const cursor = new Date(`${from.slice(0, 7)}-01T00:00:00Z`);
    while (cursor.toISOString().slice(0, 7) <= today.slice(0, 7)) {
      months.push(`${cursor.toISOString().slice(0, 7)}-01T00:00:00Z`);
      cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    }
    return {
      unit: "month" as const,
      where: "day BETWEEN ? AND ?",
      current: [from, today],
      previous: null,
      bucket: "substr(day, 1, 7) || '-01T00:00:00Z'",
      points: months,
    };
  }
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

  const window = await plan(range);
  const totalsSql = `SELECT COUNT(*) AS views, COUNT(DISTINCT visitor) AS visitors, COALESCE(SUM(is_new), 0) AS fresh
                     FROM page_views WHERE ${window.where}`;

  const [series, current, previous, devices, baseline] = await turso.batch(
    [
      {
        sql: `SELECT ${window.bucket} AS bucket, COUNT(*) AS views, COUNT(DISTINCT visitor) AS visitors
              FROM page_views WHERE ${window.where} GROUP BY bucket`,
        args: window.current,
      },
      { sql: totalsSql, args: window.current },
      // All time has no window before it; the same query is run again so the batch keeps its shape
      { sql: totalsSql, args: window.previous ?? window.current },
      {
        sql: `SELECT device, COUNT(DISTINCT visitor) AS visitors
              FROM page_views WHERE ${window.where} GROUP BY device`,
        args: window.current,
      },
      "SELECT visitors, views FROM insights_baseline WHERE id = 1",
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

  // All time starts before this table did: its totals take in the visits counted elsewhere first
  // (the baseline). The chart still begins with the first stored day, having no days for those.
  const all = totals(current.rows[0]);
  if (range === "all") {
    const extra = { visitors: Number(baseline.rows[0]?.visitors ?? 0), views: Number(baseline.rows[0]?.views ?? 0) };
    all.visitors += extra.visitors;
    all.views += extra.views;
    // Every one of those visitors was new then
    all.newVisitors += extra.visitors;
  }

  return {
    range,
    unit: window.unit,
    points,
    totals: all,
    previous: window.previous ? totals(previous.rows[0]) : null,
    devices: deviceCounts,
  };
}

/**
 * Every visit counted so far, for the footer: what this table holds plus the
 * baseline. The baseline holds the visits Vercel Web Analytics counted
 * before this table existed (22–30 Nov 2026: 68 visitors, 95 views, read off
 * its dashboard on 22 Dec 2026). Pass the totals another counter reports (Vercel Web Analytics,
 * while it still has them) and the baseline is raised whenever that counter
 * is ahead, so the figure shown is the larger of the two and never falls
 * back when the other counter forgets its history.
 */
export async function getLifetimeTotals(other?: { visitors: number; views: number }) {
  await ensureTable();
  const [counted, baseline] = await turso.batch(
    [
      "SELECT COUNT(*) AS views, COUNT(DISTINCT visitor) AS visitors FROM page_views",
      "SELECT visitors, views FROM insights_baseline WHERE id = 1",
    ],
    "read"
  );
  const own = { visitors: Number(counted.rows[0]?.visitors ?? 0), views: Number(counted.rows[0]?.views ?? 0) };
  const extra = { visitors: Number(baseline.rows[0]?.visitors ?? 0), views: Number(baseline.rows[0]?.views ?? 0) };

  if (other) {
    const raised = {
      visitors: Math.max(extra.visitors, other.visitors - own.visitors),
      views: Math.max(extra.views, other.views - own.views),
    };
    if (raised.visitors !== extra.visitors || raised.views !== extra.views) {
      await turso.execute({
        sql: "UPDATE insights_baseline SET visitors = ?, views = ? WHERE id = 1",
        args: [raised.visitors, raised.views],
      });
      extra.visitors = raised.visitors;
      extra.views = raised.views;
    }
  }

  return { visitors: own.visitors + extra.visitors, pageviews: own.views + extra.views };
}
