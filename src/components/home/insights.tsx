"use client";

import { animate, useReducedMotion } from "motion/react";
import { useEffect, useId, useMemo, useRef, useState, type PointerEvent } from "react";
import { Label, motionTokens, Panel, PanelSection, Segmented, SkeletonReveal } from "@/components/ds";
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
/** How long the lines take to move to a new period's shape. */
const MORPH_S = 0.5;
/**
 * Every line is drawn through this many evenly spaced samples, whatever the
 * period: a day of hours and three months of days then have the same number
 * of points, so one can be moved into the other.
 */
const SAMPLES = 280;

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

function Stat({ label, value, delta, tone = "plain" }: { label: string; value: number; delta?: string; tone?: keyof typeof statTones }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 border-b border-line p-4 last:border-b-0 sm:border-b-0 sm:border-r sm:last:border-r-0">
      <Label>{label}</Label>
      <p className="flex flex-wrap items-baseline gap-x-2">
        {/* The figure takes its series' colour, so the number and its line read as one thing */}
        <span className={cn("font-sans text-2xl font-semibold tabular-nums tracking-tight", statTones[tone])}>
          {number.format(value)}
        </span>
        {delta && <span className="text-caption tabular-nums text-muted-foreground">{delta}</span>}
      </p>
    </div>
  );
}

// Chart box, in SVG units. The SVG stretches to its container, so only the
// proportions matter; strokes keep their screen width (non-scaling-stroke).
const WIDTH = 700;
const HEIGHT = 160;
const TOP = 8;

/**
 * The height of a smooth curve through the points at `SAMPLES` evenly spaced
 * places across the chart. The curve never overshoots the points (monotone
 * cubic), so a quiet day is not drawn dipping below zero.
 */
function sampleCurve(points: readonly { x: number; y: number }[]) {
  if (points.length === 1) return Array.from({ length: SAMPLES }, () => points[0].y);
  const slopes = points.slice(1).map((point, index) => (point.y - points[index].y) / (point.x - points[index].x));
  const tangents = points.map((_, index) => {
    if (index === 0) return slopes[0];
    if (index === points.length - 1) return slopes[slopes.length - 1];
    const before = slopes[index - 1];
    const after = slopes[index];
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  });
  let segment = 0;
  return Array.from({ length: SAMPLES }, (_, sample) => {
    const at = (sample / (SAMPLES - 1)) * WIDTH;
    while (segment < points.length - 2 && at > points[segment + 1].x) segment++;
    const from = points[segment];
    const to = points[segment + 1];
    const span = to.x - from.x;
    const t = Math.min(1, Math.max(0, (at - from.x) / span));
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * from.y +
      (t3 - 2 * t2 + t) * span * tangents[segment] +
      (-2 * t3 + 3 * t2) * to.y +
      (t3 - t2) * span * tangents[segment + 1]
    );
  });
}

const sampleX = (sample: number) => ((sample / (SAMPLES - 1)) * WIDTH).toFixed(1);
const linePath = (heights: readonly number[]) =>
  heights.map((height, sample) => `${sample ? "L" : "M"}${sampleX(sample)},${height.toFixed(2)}`).join(" ");
const areaPath = (heights: readonly number[]) => `${linePath(heights)} L${WIDTH},${HEIGHT} L0,${HEIGHT} Z`;

type Heights = { views: number[]; visitors: number[] };

function Chart({ points, unit }: Pick<InsightsSummary, "points" | "unit">) {
  const [active, setActive] = useState<number | null>(null);
  // Gradient and mask names must be unique in the page; React's ids carry colons, which `url(#…)` does not accept everywhere
  const id = useId().replace(/:/g, "");

  const peak = Math.max(0, ...points.map((point) => point.views));
  // A period with no views still needs a scale: its line is drawn along the floor
  const scale = Math.max(1, peak);
  const single = points.length === 1;
  const x = (index: number) => (single ? WIDTH / 2 : (index / (points.length - 1)) * WIDTH);
  const y = (value: number) => HEIGHT - (value / scale) * (HEIGHT - TOP);

  // Where the lines should be. One point has no line through it: it is drawn as a level across the chart
  const target = useMemo<Heights>(() => {
    const peakOf = Math.max(1, ...points.map((point) => point.views));
    const heights = (key: "views" | "visitors") =>
      sampleCurve(
        points.map((point, index) => ({
          x: points.length === 1 ? WIDTH / 2 : (index / (points.length - 1)) * WIDTH,
          y: HEIGHT - (point[key] / peakOf) * (HEIGHT - TOP),
        }))
      );
    return { views: heights("views"), visitors: heights("visitors") };
  }, [points]);

  // Where they are now. A new period moves them from here to the target, so a second
  // change in mid-move carries on from wherever the lines have got to.
  const first = useRef(target);
  const drawn = useRef(target);
  const paths = useRef<Partial<Record<"viewsLine" | "viewsArea" | "visitorsLine" | "visitorsArea", SVGPathElement | null>>>({});
  const still = useReducedMotion();
  useEffect(() => {
    const from = drawn.current;
    if (from === target) return;
    const put = (heights: Heights) => {
      drawn.current = heights;
      paths.current.viewsLine?.setAttribute("d", linePath(heights.views));
      paths.current.viewsArea?.setAttribute("d", areaPath(heights.views));
      paths.current.visitorsLine?.setAttribute("d", linePath(heights.visitors));
      paths.current.visitorsArea?.setAttribute("d", areaPath(heights.visitors));
    };
    if (still) {
      put(target);
      return;
    }
    const mix = (key: keyof Heights, progress: number) =>
      target[key].map((to, sample) => from[key][sample] + (to - from[key][sample]) * progress);
    const run = animate(0, 1, {
      duration: MORPH_S,
      ease: motionTokens.easeInOut,
      onUpdate: (progress) => put({ views: mix("views", progress), visitors: mix("visitors", progress) }),
      onComplete: () => put(target),
    });
    return () => run.stop();
  }, [target, still]);

  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
    setActive(Math.round(ratio * (points.length - 1)));
  };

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
  const left = index === null ? 0 : (x(index) / WIDTH) * 100;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        {/* The legend: each series has its own colour, and the dash still tells them apart without it */}
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-0.5 w-4 bg-chart-views"
            />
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
        {/* On a phone the readout wraps to two lines; the room is kept, so touching the chart does not push it down */}
        <p className="min-h-8 w-full text-caption tabular-nums text-muted-foreground sm:min-h-0 sm:w-auto" aria-hidden="true">
          {shown
            ? `${name(shown.at)} · ${plural(shown.views, "view")} · ${plural(shown.visitors, "visitor")}`
            : `Peak: ${plural(peak, "view")} in ${unitName[unit]}`}
        </p>
      </div>

      <div
        className="relative h-40 touch-pan-y border-b border-line"
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setActive(null)}
      >
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={`Views and visitors per ${unit}. The table that follows has the figures.`}
          className="absolute inset-0 size-full overflow-visible"
          fill="none"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <defs>
            {/* The fill under each line fades out towards the floor */}
            <linearGradient id={`${id}-fade`} gradientUnits="userSpaceOnUse" x1="0" y1={TOP} x2="0" y2={HEIGHT}>
              <stop offset="0" stopColor="white" stopOpacity="1" />
              <stop offset="1" stopColor="white" stopOpacity="0" />
            </linearGradient>
            <mask id={`${id}-mask`} maskUnits="userSpaceOnUse" x="0" y="0" width={WIDTH} height={HEIGHT}>
              <rect width={WIDTH} height={HEIGHT} fill={`url(#${id}-fade)`} />
            </mask>
          </defs>
          <g mask={`url(#${id}-mask)`} stroke="none">
            {/* `d` is the first shape only: after that the effect above moves the paths itself */}
            <path ref={(node) => void (paths.current.viewsArea = node)} d={areaPath(first.current.views)} className="fill-chart-views" opacity="0.32" />
            <path ref={(node) => void (paths.current.visitorsArea = node)} d={areaPath(first.current.visitors)} className="fill-chart-visitors" opacity="0.22" />
          </g>
          <path
            ref={(node) => void (paths.current.visitorsLine = node)}
            d={linePath(first.current.visitors)}
            className="stroke-chart-visitors"
            strokeDasharray="6 5"
            vectorEffect="non-scaling-stroke"
          />
          <path
            ref={(node) => void (paths.current.viewsLine = node)}
            d={linePath(first.current.views)}
            className="stroke-chart-views"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {shown && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0" style={{ left: `${left}%` }}>
            <span className="absolute inset-y-0 -ml-px border-l border-line-strong" />
            {(["visitors", "views"] as const).map((key) => (
              <span
                key={key}
                className={cn(
                  "absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-background",
                  key === "views" ? "bg-chart-views" : "bg-chart-visitors"
                )}
                style={{ top: `${(y(shown[key]) / HEIGHT) * 100}%` }}
              />
            ))}
          </div>
        )}
      </div>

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
 * The panel's shape while the numbers load: three figures, the chart, the device row.
 * Box heights mirror the real rows line for line, so the reveal does not move the page.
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
        <div className="h-4 w-40 bg-fill-strong" />
        <div className="mb-px h-40 bg-fill-strong" />
        <div className="h-4 bg-fill-strong" />
      </div>
      <div className="flex flex-col gap-2 p-4">
        <div className="h-4 w-16 bg-fill-strong" />
        <div className="h-5 w-64 max-w-full bg-fill-strong" />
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
      {data && !empty ? (
        <div className={cn("transition-opacity duration-ui ease-out", pending && "opacity-50")} aria-busy={pending}>
          <div className="grid border-b border-line sm:grid-cols-3">
            <Stat tone="visitors" label="Visitors" value={data.totals.visitors} delta={change(data.totals.visitors, data.previous?.visitors)} />
            <Stat tone="views" label="Views" value={data.totals.views} delta={change(data.totals.views, data.previous?.views)} />
            <Stat label="New visitors" value={data.totals.newVisitors} delta={change(data.totals.newVisitors, data.previous?.newVisitors)} />
          </div>
          <PanelSection>
            <Chart points={data.points} unit={data.unit} />
          </PanelSection>
          <PanelSection label="Devices">
            <dl className="flex flex-wrap gap-x-6 gap-y-2">
              {devices.map((device) => (
                <div key={device.key} className="flex items-baseline gap-2">
                  <Label as="dt">{device.label}</Label>
                  <dd className="text-sm tabular-nums">
                    {number.format(data.devices[device.key])}
                    <span className="text-muted-foreground">
                      {" "}
                      · {share(data.devices[device.key], deviceTotal)}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          </PanelSection>
        </div>
      ) : (
        <PanelSection>
          {state.status !== "loading" && (
            <div className="flex min-h-40 items-center justify-center bg-hatch">
              <p className="border border-line bg-background px-4 py-2 text-xs text-muted-foreground">
                {empty ? "No visits recorded in this period yet." : "Insights are unavailable right now."}
              </p>
            </div>
          )}
        </PanelSection>
      )}
      </SkeletonReveal>
    </Panel>
    </>
  );
}
