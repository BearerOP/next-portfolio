"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { GraphLight } from "@/components/craft/graph-light";
import { Label, Panel, PanelSection, Segmented, SkeletonReveal } from "@/components/ds";
import type { InsightsRange, InsightsSummary } from "@/lib/insights";
import { fixtureNames, type FixtureName } from "./insights-fixtures";
import { cn } from "@/lib/utils";

type State = { status: "loading" } | { status: "unavailable" } | { status: "ready"; data: InsightsSummary };

const number = new Intl.NumberFormat("en-US");
// Days are whole UTC days, so they are named in UTC; hours are shown on the reader's own clock
const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" });
const shortDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const fullDay = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const hour = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
const fullHour = new Intl.DateTimeFormat("en-GB", { weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false });

const month = new Intl.DateTimeFormat("en-GB", { month: "short", year: "2-digit", timeZone: "UTC" });
const fullMonth = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

// Five options have to fit a phone, so the control says "7d" and the panel's header says "Last 7 days"
const ranges: readonly { value: InsightsRange; label: string; meta: string }[] = [
  { value: "24h", label: "24h", meta: "Last 24 hours" },
  { value: "7d", label: "7d", meta: "Last 7 days" },
  { value: "30d", label: "30d", meta: "Last 30 days" },
  { value: "90d", label: "90d", meta: "Last 90 days" },
  { value: "all", label: "All", meta: "All time" },
];

const unitName = { hour: "an hour", day: "a day", month: "a month" } as const;
const columnName = { hour: "Hour", day: "Day", month: "Month" } as const;
const plural = (count: number, word: string) => `${number.format(count)} ${word}${count === 1 ? "" : "s"}`;

/** At most this many labels under the chart; a month of them would not fit. */
const MAX_TICKS = 7;
/** The chart's height in pixels. Its placeholder and its "no data" note take the same, so none of the three moves the page. */
const CHART_HEIGHT = 180;


/** Change against the previous window, as text. No previous window (all time) or no previous data means no claim. */
function change(current: number, previous: number | undefined) {
  if (previous === undefined) return undefined;
  if (previous === 0) return current === 0 ? "No change" : "New";
  const percent = ((current - previous) / previous) * 100;
  if (percent === 0) return "No change";
  // Past a thousand percent the exact figure says nothing more, and would not fit the cell
  if (percent >= 1000) return "▲ 999%+";
  return `${percent > 0 ? "▲" : "▼"} ${Math.abs(percent).toFixed(1)}%`;
}

const statTones = {
  plain: "",
  views: "text-chart-views",
  visitors: "text-chart-visitors",
} as const;

function Stat({ label, value, delta, tone = "plain" }: { label: string; value: number | null; delta?: string; tone?: keyof typeof statTones }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 border-b border-line p-4 last:border-b-0 sm:border-b-0 sm:border-r sm:last:border-r-0">
      <Label>{label}</Label>
      <p className="flex flex-wrap items-baseline gap-x-2">
        {/* The figure takes its series' colour, so the number and its line read as one thing */}
        <span className={cn("font-sans text-2xl font-semibold tabular-nums tracking-tight", statTones[tone])}>
          {value === null ? "--" : number.format(value)}
        </span>
        {delta && <span className="text-caption tabular-nums text-muted-foreground">{delta}</span>}
      </p>
    </div>
  );
}

/**
 * The chart's light: views and visitors in their own colours, lit from inside through
 * a dot screen as they draw in, and where the pointer reads them. A new period draws in again.
 */
const LIGHT = {
  palette: ["hsl(var(--chart-views))", "hsl(var(--chart-views))", "hsl(var(--chart-visitors))", "hsl(var(--chart-views))"],
  halftone: 4,
  intensity: 1,
  wash: 0.6,
  hoverRadius: 70,
} as const;

/**
 * The row above the chart: what each line is, and one figure about the period. On a phone the
 * two are always on two lines, and from `sm` always on one. Left to wrap, the row's height
 * would depend on how many digits the figure has, and the chart under it would move.
 */
function Legend({ children }: { children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      {/* Each series has its own colour, and the dash still tells them apart without it */}
      <div className="flex items-center gap-4">
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className="h-0.5 w-4 bg-chart-views" />
          <Label>Views</Label>
        </span>
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className="flex w-4 justify-between">
            <span className="h-0.5 w-1.5 bg-chart-visitors" />
            <span className="h-0.5 w-1.5 bg-chart-visitors" />
          </span>
          <Label>Visitors</Label>
        </span>
      </div>
      {/* The point being read gets its figures in the chart's own card. `h-4` holds the line when there is no figure */}
      <p className="h-4 truncate text-caption tabular-nums text-muted-foreground" aria-hidden="true">
        {children}
      </p>
    </div>
  );
}

/**
 * Where the chart would be, when there is nothing to draw: the same three rows at the same
 * heights (legend, chart, dates), with a note on a hatched ground in the chart's place.
 */
function ChartNote({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <Legend />
      <div className="flex items-center justify-center bg-hatch" style={{ height: CHART_HEIGHT }}>
        <p className="border border-line bg-background px-4 py-2 text-xs text-muted-foreground">{children}</p>
      </div>
      <div aria-hidden="true" className="h-4" />
    </div>
  );
}

function Chart({ points, unit }: Pick<InsightsSummary, "points" | "unit">) {
  const [active, setActive] = useState<number | null>(null);
  const peak = Math.max(0, ...points.map((point) => point.views));
  const single = points.length === 1;

  // One point has no line through it: it is drawn as a level across the chart
  const drawn = useMemo(() => (points.length === 1 ? [points[0], points[0]] : points), [points]);
  const series = useMemo(
    () => [
      { name: "Views", values: drawn.map((point) => point.views), stroke: "hsl(var(--chart-views))" },
      { name: "Visitors", values: drawn.map((point) => point.visitors), stroke: "hsl(var(--chart-visitors))", dashed: true },
    ],
    [drawn]
  );
  // The card names each point in full: "Thu 17 Dec", "Thu 09:00", "December 2026"
  const labels = useMemo(
    () => drawn.map((point) => (unit === "hour" ? fullHour : unit === "month" ? fullMonth : fullDay).format(new Date(point.at))),
    [drawn, unit]
  );

  // With one point there is nothing to hover between, so it is always the one shown
  const index = single ? 0 : active;
  const shown = index === null ? null : (points[index] ?? null);
  const name = (at: string) => (unit === "hour" ? fullHour : unit === "month" ? fullMonth : fullDay).format(new Date(at));
  // Evenly spaced labels, first and last included, so they line up under the chart
  const count = Math.min(points.length, MAX_TICKS);
  const ticks = Array.from({ length: count }, (_, position) =>
    count > 1 ? Math.round((position * (points.length - 1)) / (count - 1)) : 0
  );
  const tick = (at: string) =>
    unit === "hour"
      ? hour.format(new Date(at))
      : unit === "month"
        ? month.format(new Date(at))
        : points.length > 7
          ? shortDate.format(new Date(at))
          : weekday.format(new Date(at));

  return (
    <div className="flex flex-col gap-3">
      <Legend>
        Peak: {plural(peak, "view")} in {unitName[unit]}
      </Legend>

      <GraphLight
        labels={labels}
        series={series}
        height={CHART_HEIGHT}
        format={(value) => number.format(value)}
        pill={false}
        table={false}
        className="font-sans"
        onActive={(at) => setActive(at === null || single ? null : at)}
        {...LIGHT}
      />

      {/* On a phone every other label is dropped: seven dates do not fit across it */}
      <div aria-hidden="true" className={cn("flex", single ? "justify-center" : "justify-between")}>
        {ticks.map((point, position) => (
          <Label
            key={points[point].at}
            tone={point === index ? "default" : "muted"}
            className={cn("whitespace-nowrap", count > 4 && position % 2 === 1 && "hidden sm:inline")}
          >
            {tick(points[point].at)}
          </Label>
        ))}
      </div>

      {/* For screen readers only, so it is left out of the wireframe drawing */}
      <table className="sr-only" data-t-generate-skip="">
        <caption>Views and visitors per {unit}</caption>
        <thead>
          <tr>
            <th scope="col">{columnName[unit]}</th>
            <th scope="col">Views</th>
            <th scope="col">Visitors</th>
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.at}>
              <th scope="row">{name(point.at)}</th>
              <td>{point.views}</td>
              <td>{point.visitors}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const devices = [
  { key: "desktop", label: "Desktop" },
  { key: "mobile", label: "Mobile" },
  { key: "tablet", label: "Tablet" },
] as const;

/**
 * The panel's shape while the numbers load: three figures, the chart, the device rows.
 * Measured against the loaded panel at 390px and 1440px: every row here is the height of
 * the row it stands for (figures 85 each; legend 36 on a phone and 16 from `sm`; chart 180;
 * dates 16; devices three rows of 20 on a phone and one from `sm`), so the reveal does not
 * move the page.
 */
function InsightsSkeleton() {
  return (
    <div>
      <div className="grid border-b border-line sm:grid-cols-3">
        {[0, 1, 2].map((cell) => (
          <div key={cell} className="flex flex-col gap-1 border-b border-line p-4 last:border-b-0 sm:border-b-0 sm:border-r sm:last:border-r-0">
            <div className="h-4 w-16 bg-fill-strong" />
            <div className="h-8 w-20 bg-fill-strong" />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-3 border-b border-line p-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:justify-between sm:gap-4">
          <div className="h-4 w-40 bg-fill-strong" />
          <div className="h-4 w-36 bg-fill-strong" />
        </div>
        <div className="bg-fill-strong" style={{ height: CHART_HEIGHT }} />
        <div className="h-4 bg-fill-strong" />
      </div>
      <div className="flex flex-col gap-2 p-4">
        <div className="h-4 w-16 bg-fill-strong" />
        <div className="grid gap-2 sm:grid-cols-3 sm:gap-6">
          {[0, 1, 2].map((row) => (
            <div key={row} className="h-5 w-28 bg-fill-strong" />
          ))}
        </div>
      </div>
    </div>
  );
}

/** A device's share of visitors. A handful among a million is "<1%", not "0%": zero would say nobody. */
function share(count: number, total: number) {
  if (!total || !count) return "0%";
  const percent = Math.round((count / total) * 100);
  return percent === 0 ? "<1%" : `${percent}%`;
}

const DEV = process.env.NODE_ENV !== "production";
const fixtureOptions: readonly { value: FixtureName; label: string }[] = [
  { value: "live", label: "Live" },
  { value: "worst", label: "Worst" },
  { value: "empty", label: "Empty" },
  { value: "one", label: "One" },
  { value: "huge", label: "Huge" },
];

/** Visits to this site, counted by the site itself. */
export function Insights() {
  const [state, setState] = useState<State>({ status: "loading" });
  // Development only: which data the panel is fed (see insights-fixtures.ts). Kept in the URL so a reload keeps it.
  const [source, setSource] = useState<FixtureName>("live");
  useEffect(() => {
    if (!DEV) return;
    const asked = new URLSearchParams(window.location.search).get("data");
    if (fixtureNames.includes(asked as FixtureName)) setSource(asked as FixtureName);
  }, []);
  const pickSource = (next: FixtureName) => {
    setSource(next);
    const url = new URL(window.location.href);
    if (next === "live") url.searchParams.delete("data");
    else url.searchParams.set("data", next);
    window.history.replaceState(null, "", url);
  };
  const [range, setRange] = useState<InsightsRange>("7d");
  // A change of range keeps the old figures on screen, dimmed, until the new ones land:
  // the skeleton is for the first arrival only
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setPending(true);
    const load: Promise<InsightsSummary> =
      DEV && source !== "live"
        ? import("./insights-fixtures").then((module) => module.fixture(source, range))
        : fetch(`/api/insights?range=${range}`).then((response) => (response.ok ? response.json() : Promise.reject()));
    load
      .then((data: InsightsSummary) => {
        if (!cancelled) setState({ status: "ready", data });
      })
      .catch(() => {
        if (!cancelled) setState({ status: "unavailable" });
      })
      .finally(() => {
        if (!cancelled) setPending(false);
      });
    return () => {
      cancelled = true;
    };
  }, [range, source]);

  const data = state.status === "ready" ? state.data : null;

  const empty = data !== null && data.totals.views === 0 && (data.previous?.views ?? 0) === 0;
  const deviceTotal = data ? devices.reduce((sum, device) => sum + data.devices[device.key], 0) : 0;

  return (
    <>
    {DEV && (
      <div className="fixed inset-x-0 bottom-4 z-50 flex justify-center" data-t-generate-skip="">
        <Segmented aria-label="Data fed to the Insights panel (development only)" options={fixtureOptions} value={source} onChange={pickSource} />
      </div>
    )}
    <Panel
      id="insights"
      label="Insights"
      meta={ranges.find((option) => option.value === range)?.meta}
      footer={
        <>
          <Label>Counted in-house</Label>
        </>
      }
    >
      <PanelSection className="flex items-center justify-between gap-4 py-2">
        {/* Five options and their name do not fit a 320px phone; the control's own label names it there */}
        <Label className="hidden sm:inline">Range</Label>
        <Segmented aria-label="Period shown" options={ranges} value={range} onChange={setRange} />
      </PanelSection>
      <SkeletonReveal loaded={state.status !== "loading"} skeleton={<InsightsSkeleton />}>
      {/* One layout for every outcome. A period with no visits, or no answer at all, keeps the
          figures, the chart's place and the device rows, so the panel is the same height whatever
          comes back and a change of period cannot move what is under it */}
      {state.status !== "loading" && (
        <div className={cn("transition-opacity duration-ui ease-out", pending && "opacity-50")} aria-busy={pending}>
          <div className="grid border-b border-line sm:grid-cols-3">
            <Stat tone="visitors" label="Visitors" value={data?.totals.visitors ?? null} delta={data ? change(data.totals.visitors, data.previous?.visitors) : undefined} />
            <Stat tone="views" label="Views" value={data?.totals.views ?? null} delta={data ? change(data.totals.views, data.previous?.views) : undefined} />
            <Stat label="New visitors" value={data?.totals.newVisitors ?? null} delta={data ? change(data.totals.newVisitors, data.previous?.newVisitors) : undefined} />
          </div>
          <PanelSection>
            {data && !empty ? (
              <Chart points={data.points} unit={data.unit} />
            ) : (
              <ChartNote>{empty ? "No visits recorded in this period yet." : "Insights are unavailable right now."}</ChartNote>
            )}
          </PanelSection>
          <PanelSection label="Devices">
            {/* A row each on a phone, a column each from `sm`. Three never fit across a phone, and where they
                broke depended on the figures; in columns, one count growing a digit does not push the next along */}
            <dl className="grid gap-2 sm:grid-cols-3 sm:gap-6">
              {devices.map((device) => (
                <div key={device.key} className="flex items-baseline gap-2">
                  <Label as="dt">{device.label}</Label>
                  <dd className="whitespace-nowrap text-sm tabular-nums">
                    {data ? number.format(data.devices[device.key]) : "--"}
                    {data && (
                      <span className="text-muted-foreground">
                        {" "}
                        · {share(data.devices[device.key], deviceTotal)}
                      </span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </PanelSection>
        </div>
      )}
      </SkeletonReveal>
    </Panel>
    </>
  );
}
