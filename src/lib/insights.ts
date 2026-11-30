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

export interface InsightsSummary {
  /** Length of the window, in days. */
  range: number;
  /** One entry per day of the window, oldest first, zero-filled. */
  days: { day: string; visitors: number; views: number }[];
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

const totalsSql = `SELECT COUNT(*) AS views, COUNT(DISTINCT visitor) AS visitors, COALESCE(SUM(is_new), 0) AS fresh
                   FROM page_views WHERE day BETWEEN ? AND ?`;

export async function getSummary(range = 7): Promise<InsightsSummary> {
  await ensureTable();

  const start = utcDay(-(range - 1));
  const today = utcDay();
  const previousStart = utcDay(-(2 * range - 1));
  const previousEnd = utcDay(-range);

  const [daily, current, previous, devices] = await turso.batch(
    [
      {
        sql: `SELECT day, COUNT(*) AS views, COUNT(DISTINCT visitor) AS visitors
              FROM page_views WHERE day BETWEEN ? AND ? GROUP BY day`,
        args: [start, today],
      },
      { sql: totalsSql, args: [start, today] },
      { sql: totalsSql, args: [previousStart, previousEnd] },
      {
        sql: `SELECT device, COUNT(DISTINCT visitor) AS visitors
              FROM page_views WHERE day BETWEEN ? AND ? GROUP BY device`,
        args: [start, today],
      },
    ],
    "read"
  );

  const byDay = new Map(daily.rows.map((row) => [String(row.day), row]));
  const days = Array.from({ length: range }, (_, index) => {
    const day = utcDay(index - (range - 1));
    const row = byDay.get(day);
    return { day, visitors: Number(row?.visitors ?? 0), views: Number(row?.views ?? 0) };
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
    days,
    totals: totals(current.rows[0]),
    previous: totals(previous.rows[0]),
    devices: deviceCounts,
  };
}
