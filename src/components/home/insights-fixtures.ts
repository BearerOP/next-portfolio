import type { InsightsRange, InsightsSummary } from "@/lib/insights";

/**
 * Worst-case data for the Insights panel, loaded in development only through
 * the "Data" switch at the foot of the screen (or `?data=worst` in the URL).
 * Each set is shaped exactly like an answer from /api/insights. Keep them:
 * they are the regression test for the next change to the panel.
 */
export const fixtureNames = ["live", "worst", "empty", "one", "huge"] as const;
export type FixtureName = (typeof fixtureNames)[number];

const DAY = 86_400_000;
const HOUR = 3_600_000;
const iso = (ms: number) => new Date(ms).toISOString();
const dayStart = (offset: number) => iso(Math.floor(Date.now() / DAY) * DAY + offset * DAY);

function dailyPoints(count: number, value: (index: number) => { views: number; visitors: number }) {
  return Array.from({ length: count }, (_, index) => ({ at: dayStart(index - (count - 1)), ...value(index) }));
}

/** A post reaches the front page of an aggregator: one day dwarfs every other, nearly all of it on phones. */
function worst(range: InsightsRange): InsightsSummary {
  if (range === "24h") {
    const thisHour = Math.floor(Date.now() / HOUR) * HOUR;
    return {
      range,
      unit: "hour",
      points: Array.from({ length: 24 }, (_, index) => ({
        at: iso(thisHour - (23 - index) * HOUR),
        views: index === 21 ? 218_440 : index === 22 ? 96_112 : 3,
        visitors: index === 21 ? 201_907 : index === 22 ? 88_530 : 2,
      })),
      totals: { visitors: 290_481, views: 314_618, newVisitors: 289_995 },
      previous: { visitors: 7, views: 12, newVisitors: 1 },
      devices: { desktop: 0, mobile: 290_480, tablet: 1 },
    };
  }
  const count = range === "7d" ? 7 : range === "30d" ? 30 : 90;
  return {
    range,
    unit: "day",
    points: dailyPoints(count, (index) =>
      index === count - 3 ? { views: 1_104_388, visitors: 982_114 } : { views: index % 5 === 0 ? 0 : 41, visitors: index % 5 === 0 ? 0 : 17 }
    ),
    totals: { visitors: 982_640, views: 1_284_907, newVisitors: 981_775 },
    // A quiet stretch before it: the change is in the hundreds of thousands of percent.
    // For all time there is no window before, as from the API.
    previous: range === "all" ? null : { visitors: 9, views: 412, newVisitors: 0 },
    devices: { desktop: 3, mobile: 982_636, tablet: 1 },
  };
}

/** Traffic stopped: last period had visits, this one has none. The chart is a flat line at zero. */
function empty(range: InsightsRange): InsightsSummary {
  const live = worst(range);
  return {
    ...live,
    points: live.points.map((point) => ({ at: point.at, views: 0, visitors: 0 })),
    totals: { visitors: 0, views: 0, newVisitors: 0 },
    previous: range === "all" ? null : { visitors: 126, views: 301, newVisitors: 119 },
    devices: { desktop: 0, mobile: 0, tablet: 0 },
  };
}

/** The first day of counting: one visitor, one view, one point on the chart, nothing to compare with. */
function one(range: InsightsRange): InsightsSummary {
  return {
    range,
    unit: "day",
    points: [{ at: dayStart(0), views: 1, visitors: 1 }],
    totals: { visitors: 1, views: 1, newVisitors: 1 },
    previous: null,
    devices: { desktop: 0, mobile: 0, tablet: 1 },
  };
}

/** Ten years of counting, charted by the month: 120 points, eight-figure totals. */
function huge(range: InsightsRange): InsightsSummary {
  const now = new Date();
  const points = Array.from({ length: 120 }, (_, index) => {
    const at = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (119 - index), 1));
    const views = Math.round(40_000 + index * 2_300 + Math.sin(index / 3) * 30_000 + (index === 77 ? 2_400_000 : 0));
    return { at: at.toISOString(), views, visitors: Math.round(views * 0.62) };
  });
  return {
    range,
    unit: "month",
    points,
    totals: { visitors: 14_882_306, views: 24_203_717, newVisitors: 13_950_112 },
    previous: null,
    devices: { desktop: 6_102_944, mobile: 8_511_930, tablet: 267_432 },
  };
}

export function fixture(name: Exclude<FixtureName, "live">, range: InsightsRange): InsightsSummary {
  return { worst, empty, one, huge }[name](range);
}
