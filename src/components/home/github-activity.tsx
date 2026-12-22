"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { GithubMark } from "@/components/github-mark";
import { Label, Panel, PanelSection, Segmented, SkeletonReveal, TextLink } from "@/components/ds";
import { contactInfo } from "@/lib/resume";
import { cn } from "@/lib/utils";

interface Day {
  date: string;
  count: number;
  /** 0 (nothing) to 4 (a peak day), relative to the busiest day of the year. */
  level: 0 | 1 | 2 | 3 | 4;
}

interface ContributionData {
  totalContributions: number;
  activities: Day[];
}

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; data: ContributionData };

const modes = [
  { value: "hatch", label: "Hatch" },
  { value: "count", label: "Counts" },
] as const;

type Mode = (typeof modes)[number]["value"];

const WEEKDAYS = ["", "Mon", "", "Wed", "", "Fri", ""] as const;
const LEVELS = [0, 1, 2, 3, 4] as const;

/** How far, in tiles, a hover lifts its neighbours. */
const RIPPLE_RADIUS = 3.6;
/** Longest the mode-switch wave runs: the last tile's delay plus its animation (see globals.css). */
const WAVE_MS = 1100;

const utc = (date: string) => new Date(`${date}T00:00:00Z`);
const longDate = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const monthName = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });

/** Days in calendar order become columns of seven, Sunday first; the first and last columns may be part-empty. */
function toWeeks(days: Day[]) {
  const weeks: (Day | null)[][] = [];
  for (const day of days) {
    const weekday = utc(day.date).getUTCDay();
    if (weeks.length === 0 || weekday === 0) weeks.push(Array<Day | null>(7).fill(null));
    weeks[weeks.length - 1][weekday] = day;
  }
  return weeks;
}

/** One label where each month starts. A sliver of a month at the left edge is skipped so labels never collide. */
function toMonthLabels(weeks: (Day | null)[][]) {
  const labels: { name: string; week: number }[] = [];
  let previous = -1;
  weeks.forEach((week, index) => {
    const first = week.find(Boolean);
    if (!first) return;
    const month = utc(first.date).getUTCMonth();
    if (month !== previous) labels.push({ name: monthName.format(utc(first.date)), week: index });
    previous = month;
  });
  if (labels.length > 1 && labels[1].week - labels[0].week < 3) labels.shift();
  return labels;
}

/** Most years take 53 columns. What the server draws, before the browser can count for today. */
const USUAL_WEEKS = 53;

/**
 * How many columns the year ending today takes: the count `toWeeks` gives the real data. It is 54
 * when the year starts on a Saturday. The tiles are sized by the column count, so a placeholder
 * with one column fewer is a pixel or two taller than the graph that replaces it.
 */
function weeksInYear(today = new Date()) {
  const end = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const start = new Date(end);
  start.setUTCFullYear(start.getUTCFullYear() - 1);
  const days = Math.round((end - start.getTime()) / 86_400_000) + 1;
  return Math.ceil((start.getUTCDay() + days) / 7);
}

/** A year of empty tiles, laid out exactly like the real graph. */
function GraphSkeleton({ weeks }: { weeks: number }) {
  return (
    <div className="graph-sheet py-2">
      <div className="mb-1 ml-8 h-4" />
      <div className="pl-8">
        <div className="graph-grid" style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }}>
          {Array.from({ length: weeks }, (_, week) => (
            <div key={week} className="graph-week">
              {Array.from({ length: 7 }, (_, day) => (
                <span key={day} className="graph-cell" />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function GithubActivity() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [mode, setMode] = useState<Mode>("hatch");
  /** Bumped on every mode switch; its parity picks one of two identical animations so the wave restarts. */
  const [wave, setWave] = useState<{ id: number; reverse: boolean } | null>(null);
  const [tip, setTip] = useState<{ day: Day; x: number; y: number } | null>(null);

  const frame = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const cells = useRef<(HTMLSpanElement | null)[]>([]);
  const lifted = useRef<HTMLSpanElement[]>([]);

  const ready = state.status === "ready";
  const activities = ready ? state.data.activities : null;
  const weeks = useMemo(() => (activities ? toWeeks(activities) : []), [activities]);
  // The placeholder's columns: the usual count in the server's HTML, today's once the browser is here
  const [expected, setExpected] = useState(USUAL_WEEKS);
  useLayoutEffect(() => setExpected(weeksInYear()), []);
  const months = useMemo(() => toMonthLabels(weeks), [weeks]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/github/contributions")
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((json) => {
        if (cancelled || json.error) throw new Error();
        const activities: Day[] = json.activities.map((activity: Omit<Day, "level"> & { level?: Day["level"] }) => ({
          ...activity,
          level: activity.level ?? Math.min(4, Math.floor(activity.count / 5)),
        }));
        setState({ status: "ready", data: { ...json, activities } });
      })
      .catch(() => {
        if (!cancelled) setState({ status: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // On a narrow screen the graph is wider than the panel: open it on the most recent weeks
  useEffect(() => {
    const element = scroller.current;
    if (ready && element) element.scrollLeft = element.scrollWidth;
  }, [ready]);

  useEffect(() => {
    if (!wave) return;
    const timer = setTimeout(() => setWave(null), WAVE_MS);
    return () => clearTimeout(timer);
  }, [wave]);

  const choose = (next: Mode) => {
    if (next === mode) return;
    setMode(next);
    // Counts sweep in from the left, hatching sweeps back from the right
    setWave((current) => ({ id: (current?.id ?? 0) + 1, reverse: next === "hatch" }));
  };

  const settle = () => {
    for (const cell of lifted.current) {
      cell.style.transform = "";
      cell.style.zIndex = "";
      cell.style.transitionDelay = "";
      delete cell.dataset.lifted;
      delete cell.dataset.active;
    }
    lifted.current = [];
  };

  // The hovered tile rises and its neighbours follow, less with distance.
  // Written straight to the tiles: re-rendering 371 of them per pointer move would stutter.
  const ripple = (week: number, weekday: number) => {
    settle();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const cell = cells.current[week * 7 + weekday];
      if (cell) {
        cell.dataset.active = "";
        lifted.current = [cell];
      }
      return;
    }
    const reach = Math.ceil(RIPPLE_RADIUS);
    for (let w = Math.max(0, week - reach); w <= Math.min(weeks.length - 1, week + reach); w++) {
      for (let d = Math.max(0, weekday - reach); d <= Math.min(6, weekday + reach); d++) {
        const cell = cells.current[w * 7 + d];
        const distance = Math.hypot(w - week, d - weekday);
        if (!cell || distance >= RIPPLE_RADIUS) continue;
        // Cosine falloff: full at the centre, easing to nothing at the edge of the radius
        const strength = 0.5 * (1 - Math.cos(Math.PI * (1 - distance / RIPPLE_RADIUS)));
        cell.style.transform = `translate3d(0, ${(-5 * strength).toFixed(2)}px, 0) scale(${(1 + 0.5 * strength).toFixed(3)})`;
        cell.style.zIndex = String(Math.round(10 + strength * 30));
        cell.style.transitionDelay = `${Math.round(distance * 16)}ms`;
        cell.dataset.lifted = "";
        if (distance === 0) cell.dataset.active = "";
        lifted.current.push(cell);
      }
    }
  };

  const handleMove = (event: PointerEvent<HTMLDivElement>) => {
    const cell = (event.target as HTMLElement).closest<HTMLElement>("[data-week]");
    const box = frame.current;
    if (!cell || !box) return;
    const week = Number(cell.dataset.week);
    const weekday = Number(cell.dataset.weekday);
    const day = weeks[week]?.[weekday];
    if (!day || (tip && tip.day.date === day.date)) return;
    ripple(week, weekday);
    const cellBox = cell.getBoundingClientRect();
    const frameBox = box.getBoundingClientRect();
    setTip({ day, x: cellBox.left - frameBox.left + cellBox.width / 2, y: cellBox.top - frameBox.top });
  };

  const handleLeave = () => {
    settle();
    setTip(null);
  };

  // Built once per data and mode, so showing the readout does not rebuild the tiles
  const grid = useMemo(
    () =>
      weeks.map((week, w) => (
        <div key={w} className="graph-week">
          {week.map((day, d) => (
            <span
              key={d}
              ref={(element) => {
                cells.current[w * 7 + d] = element;
              }}
              data-week={w}
              data-weekday={d}
              data-level={day?.level}
              // Two digits need a narrower face to stay inside the tile
              data-wide={day && day.count > 9 ? "" : undefined}
              className={cn("graph-cell", !day && "invisible")}
              style={{ "--col": w, "--col-back": weeks.length - 1 - w, "--row": d } as CSSProperties}
            >
              {mode === "count" && day && (day.count > 0 ? day.count : "·")}
            </span>
          ))}
        </div>
      )),
    [weeks, mode]
  );

  return (
    <Panel
      id="activity"
      label="GitHub Contributions"
      meta={
        <TextLink href={contactInfo.github} tone="muted" aria-label="BearerOP on GitHub">
          <GithubMark className="size-3.5" />
          @BearerOP
        </TextLink>
      }
      footer={
        <>
          {/* The hatching matrix follows the contribution graph on Parminder's portfolio */}
          <Label>
            Graph design by{" "}
            <TextLink href="https://parminder.pro" tone="muted">
              parminder.pro
            </TextLink>
          </Label>
        </>
      }
    >
      <PanelSection className="flex items-center justify-between gap-4 py-2">
        {/* Two lines on a phone and one from `sm`, with the count's place held by dashes until it lands.
            As one string that grew when the count arrived, it wrapped on a phone only once loaded */}
        <Label className="flex flex-col sm:flex-row sm:gap-2">
          <span>Total: {ready ? state.data.totalContributions : <span aria-hidden="true">----</span>}</span>
          <span>
            <span className="hidden sm:inline">{"// "}</span>Last 12 months
          </span>
        </Label>
        <Segmented aria-label="What each cell shows" options={modes} value={mode} onChange={choose} />
      </PanelSection>
      <PanelSection>
        {/* The readout is positioned against this box, outside the scrolling area, so it is never clipped */}
        <div ref={frame} className="relative">
          {/* The skeleton is the same grid with empty tiles, so the graph lands exactly where it stood */}
          <div ref={scroller} className="overflow-x-auto scrollbar-hide">
            <SkeletonReveal reveal="draw" name="contributions" loaded={state.status !== "loading"} skeleton={<GraphSkeleton weeks={expected} />}>
            {/* No data: the empty year stays, so the panel keeps the graph's height at every width. The note
                is laid over it from outside this box, which scrolls sideways on a phone */}
            {state.status === "error" && <GraphSkeleton weeks={expected} />}
            {ready && (
              <div
                role="img"
                aria-label={`${state.data.totalContributions} contributions in the last year`}
                className="graph-sheet py-2"
              >
                <div aria-hidden="true" className="relative mb-1 ml-8 h-4">
                  {months.map(({ name, week }) => (
                    <span
                      key={`${name}-${week}`}
                      className="absolute top-0 text-label text-muted-foreground"
                      style={{ left: `${(week / weeks.length) * 100}%` }}
                    >
                      {name}
                    </span>
                  ))}
                </div>
                {/* The day names take their row heights from the tiles, never the other way round */}
                <div className="relative pl-8">
                  <div aria-hidden="true" className="graph-week absolute inset-y-0 left-0 w-8">
                    {WEEKDAYS.map((name, index) => (
                      <span key={index} className="flex min-h-0 items-center text-label leading-none text-muted-foreground">
                        {name}
                      </span>
                    ))}
                  </div>
                  <div
                    aria-hidden="true"
                    data-mode={mode}
                    className={cn(
                      "graph-grid",
                      wave && (wave.id % 2 ? "graph-wave-a" : "graph-wave-b"),
                      wave?.reverse && "graph-wave-back"
                    )}
                    style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}
                    onPointerMove={handleMove}
                    onPointerLeave={handleLeave}
                  >
                    {grid}
                  </div>
                </div>
              </div>
            )}
            </SkeletonReveal>
          </div>
          {state.status === "error" && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <p className="border border-line bg-background px-4 py-2 text-xs text-muted-foreground">
                Couldn&apos;t load contribution data.
              </p>
            </div>
          )}
          {tip && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute z-50 -translate-x-1/2 -translate-y-full pb-2"
              style={{ left: tip.x, top: tip.y }}
            >
              <div className="flex flex-col items-center gap-1 whitespace-nowrap bg-foreground px-3 py-2 text-background animate-in fade-in duration-press">
                <span className="text-caption font-semibold">
                  {tip.day.count} contribution{tip.day.count === 1 ? "" : "s"}
                </span>
                <span className="text-label opacity-70">{longDate.format(utc(tip.day.date))}</span>
              </div>
            </div>
          )}
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-dashed border-line pt-3">
          <Label>
            {mode === "hatch" ? "Hatching spec" : "Numeric spec"} · Grid: {ready ? weeks.length : expected}_weeks x 7_days
          </Label>
          <div className="flex items-center gap-2">
            <Label>Less</Label>
            <span aria-hidden="true" data-mode={mode} className="graph-legend">
              {LEVELS.map((level) => (
                <span key={level} data-level={level} className="graph-cell" />
              ))}
            </span>
            <Label>More</Label>
          </div>
        </div>
      </PanelSection>
    </Panel>
  );
}
