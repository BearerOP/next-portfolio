"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Label, Panel, PanelSection, Segmented, SkeletonReveal } from "@/components/ds";
import type { InsightsRange, InsightsSummary } from "@/lib/insights";
import { cn } from "@/lib/utils";

type State = { status: "loading" } | { status: "unavailable" } | { status: "ready"; data: InsightsSummary };

const number = new Intl.NumberFormat("en-US");
// Days are whole UTC days, so they are named in UTC; hours are shown on the reader's own clock
const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" });
const shortDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const fullDay = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const hour = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
const fullHour = new Intl.DateTimeFormat("en-GB", { weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false });

const ranges: readonly { value: InsightsRange; label: string; meta: string }[] = [
  { value: "24h", label: "24 hours", meta: "Last 24 hours" },
  { value: "7d", label: "7 days", meta: "Last 7 days" },
  { value: "30d", label: "30 days", meta: "Last 30 days" },
];

/** At most this many labels under the chart; a month of them would not fit. */
const MAX_TICKS = 7;
/** Length of the chart's redraw when the period changes: quicker than a first arrival. */
const REDRAW_MS = 1300;

/** Change against the previous window, as text. No previous data means no claim. */
function change(current: number, previous: number) {
  if (previous === 0) return current === 0 ? "No change" : "New";
  const percent = ((current - previous) / previous) * 100;
  if (percent === 0) return "No change";
  return `${percent > 0 ? "▲" : "▼"} ${Math.abs(percent).toFixed(1)}%`;
}

function Stat({ label, value, delta }: { label: string; value: number; delta?: string }) {
  return (
    <div className="flex flex-col gap-1 border-b border-line p-4 last:border-b-0 sm:border-b-0 sm:border-r sm:last:border-r-0">
      <Label>{label}</Label>
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className="font-sans text-2xl font-semibold tabular-nums tracking-tight">{number.format(value)}</span>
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
 * A smooth path through the points that never overshoots them (monotone
 * cubic), so a quiet day is not drawn dipping below zero.
 */
function smoothPath(points: readonly { x: number; y: number }[]) {
  if (points.length < 2) return "";
  const slopes = points.slice(1).map((point, index) => (point.y - points[index].y) / (point.x - points[index].x));
  const tangents = points.map((_, index) => {
    if (index === 0) return slopes[0];
    if (index === points.length - 1) return slopes[slopes.length - 1];
    const before = slopes[index - 1];
    const after = slopes[index];
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  });
  let path = `M${points[0].x},${points[0].y}`;
  for (let index = 0; index < points.length - 1; index++) {
    const from = points[index];
    const to = points[index + 1];
    const third = (to.x - from.x) / 3;
    path += ` C${from.x + third},${from.y + tangents[index] * third} ${to.x - third},${to.y - tangents[index + 1] * third} ${to.x},${to.y}`;
  }
  return path;
}

function Chart({ points, unit }: Pick<InsightsSummary, "points" | "unit">) {
  const [active, setActive] = useState<number | null>(null);

  const peak = Math.max(1, ...points.map((point) => point.views));
  const x = (index: number) => (points.length > 1 ? (index / (points.length - 1)) * WIDTH : WIDTH / 2);
  const y = (value: number) => HEIGHT - (value / peak) * (HEIGHT - TOP);
  const line = (key: "views" | "visitors") => smoothPath(points.map((point, index) => ({ x: x(index), y: y(point[key]) })));

  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
    setActive(Math.round(ratio * (points.length - 1)));
  };

  const shown = active === null ? null : (points[active] ?? null);
  const name = (at: string) => (unit === "hour" ? fullHour : fullDay).format(new Date(at));
  // Evenly spaced labels, first and last included, so they line up under the chart
  const count = Math.min(points.length, MAX_TICKS);
  const ticks = Array.from({ length: count }, (_, index) =>
    count > 1 ? Math.round((index * (points.length - 1)) / (count - 1)) : 0
  );
  const tick = (at: string) =>
    unit === "hour" ? hour.format(new Date(at)) : points.length > 7 ? shortDate.format(new Date(at)) : weekday.format(new Date(at));
  const left = active === null ? 0 : (x(active) / WIDTH) * 100;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        {/* The legend: lightness and dash tell the two lines apart, not hue */}
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-2">
            <span aria-hidden="true" className="h-0.5 w-4 bg-foreground" />
            <Label>Views</Label>
          </span>
          <span className="flex items-center gap-2">
            <span aria-hidden="true" className="w-4 border-t-2 border-dashed border-muted-foreground" />
            <Label>Visitors</Label>
          </span>
        </div>
        <p className="text-caption tabular-nums text-muted-foreground" aria-hidden="true">
          {shown
            ? `${name(shown.at)} · ${number.format(shown.views)} views · ${number.format(shown.visitors)} visitors`
            : `Peak: ${number.format(peak)} views in ${unit === "hour" ? "an hour" : "a day"}`}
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
          <path d={line("visitors")} className="stroke-muted-foreground" strokeDasharray="6 5" vectorEffect="non-scaling-stroke" />
          <path d={line("views")} className="stroke-foreground" vectorEffect="non-scaling-stroke" />
        </svg>
        {shown && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0" style={{ left: `${left}%` }}>
            <span className="absolute inset-y-0 -ml-px border-l border-line-strong" />
            {(["visitors", "views"] as const).map((key) => (
              <span
                key={key}
                className={cn(
                  "absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-background",
                  key === "views" ? "bg-foreground" : "bg-muted-foreground"
                )}
                style={{ top: `${(y(shown[key]) / HEIGHT) * 100}%` }}
              />
            ))}
          </div>
        )}
      </div>

      <div aria-hidden="true" className="flex justify-between">
        {ticks.map((index) => (
          <Label key={points[index].at} tone={index === active ? "default" : "muted"}>
            {tick(points[index].at)}
          </Label>
        ))}
      </div>

      {/* For screen readers only, so it is left out of the wireframe drawing */}
      <table className="sr-only" data-t-generate-skip="">
        <caption>Views and visitors per {unit}</caption>
        <thead>
          <tr>
            <th scope="col">{unit === "hour" ? "Hour" : "Day"}</th>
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

/** Visits to this site over the last week, counted by the site itself. */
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

export function Insights() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [range, setRange] = useState<InsightsRange>("7d");
  // A change of range keeps the old figures on screen, dimmed, until the new ones land:
  // the skeleton and its drawing are for the first arrival only
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setPending(true);
    fetch(`/api/insights?range=${range}`)
      .then((response) => (response.ok ? response.json() : Promise.reject()))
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
  }, [range]);

  const data = state.status === "ready" ? state.data : null;

  // A new period redraws the chart, and only the chart: a field of dots, the plot traced over it,
  // then the new lines. The first arrival is left to the panel's own drawing.
  const chart = useRef<HTMLDivElement>(null);
  const shownRange = useRef<InsightsRange | null>(null);
  useEffect(() => {
    if (!data) return;
    const previous = shownRange.current;
    shownRange.current = data.range;
    const element = chart.current;
    if (previous === null || previous === data.range || !element) return;

    let run: { cancel: () => void } | undefined;
    let cancelled = false;
    import("@/vendor/transitions-ui-generation/ui-generation.js")
      .then(({ generate }) => {
        if (!cancelled) run = generate(element, { mode: "skeleton", duration: REDRAW_MS, keys: 1 });
      })
      // Without the drawing the new chart simply shows
      .catch(() => {});
    return () => {
      cancelled = true;
      run?.cancel();
    };
  }, [data]);
  const empty = data !== null && data.totals.views === 0 && data.previous.views === 0;
  const deviceTotal = data ? devices.reduce((sum, device) => sum + data.devices[device.key], 0) : 0;

  return (
    <Panel
      id="insights"
      label="Stats // Insights"
      meta={ranges.find((option) => option.value === range)?.meta}
      footer={
        <>
          <Label>Sheet 08</Label>
          <Label>Counted in-house</Label>
        </>
      }
    >
      <PanelSection className="flex items-center justify-between gap-4 py-2">
        <Label>Range</Label>
        <Segmented aria-label="Period shown" options={ranges} value={range} onChange={setRange} />
      </PanelSection>
      <SkeletonReveal reveal="draw" loaded={state.status !== "loading"} skeleton={<InsightsSkeleton />}>
      {data && !empty ? (
        <div className={cn("transition-opacity duration-ui ease-out", pending && "opacity-50")} aria-busy={pending}>
          <div className="grid border-b border-line sm:grid-cols-3">
            <Stat label="Visitors" value={data.totals.visitors} delta={change(data.totals.visitors, data.previous.visitors)} />
            <Stat label="Views" value={data.totals.views} delta={change(data.totals.views, data.previous.views)} />
            <Stat label="New visitors" value={data.totals.newVisitors} delta={change(data.totals.newVisitors, data.previous.newVisitors)} />
          </div>
          <PanelSection>
            <div ref={chart}>
              <Chart points={data.points} unit={data.unit} />
            </div>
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
                      · {deviceTotal ? Math.round((data.devices[device.key] / deviceTotal) * 100) : 0}%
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
  );
}
