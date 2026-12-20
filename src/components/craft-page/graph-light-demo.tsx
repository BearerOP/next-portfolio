"use client";

import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { GraphLight, type GraphLightProps } from "@/components/craft/graph-light";
import { Button, Segmented } from "@/components/ds";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Thirty days to 19 Dec 2026, labelled the way the readout says them: "Wed, 2 Dec". */
const labels = Array.from({ length: 30 }, (_, i) => {
  const day = new Date(Date.UTC(2026, 10, 20 + i));
  return `${DAYS[day.getUTCDay()]}, ${day.getUTCDate()} ${MONTHS[day.getUTCMonth()]}`;
});

/** A month of page views with a weekly rhythm and one good day. */
const views = labels.map((_, i) => {
  const weekly = Math.sin((i / 7) * Math.PI * 2) * 220;
  const wobble = Math.sin(i * 2.7) * 120 + Math.cos(i * 1.3) * 90;
  const spike = i === 21 ? 1300 : i === 22 ? 520 : 0;
  return Math.round(1350 + weekly + i * 18 + wobble + spike);
});
const visitors = views.map((value, i) => Math.round(value * (0.42 + Math.sin(i * 0.9) * 0.04)));

/** Views and visitors in the site's chart colours: the series the home page's Insights draws. */
export const graphLightSample: Pick<GraphLightProps, "labels" | "series" | "palette"> = {
  labels,
  series: [
    { name: "Views", values: views, stroke: "hsl(var(--chart-views))" },
    { name: "Visitors", values: visitors, stroke: "hsl(var(--chart-visitors))", dashed: true },
  ],
  palette: ["hsl(var(--chart-views))", "hsl(var(--chart-views))", "hsl(var(--chart-visitors))", "hsl(var(--chart-views))"],
};

const screens = [
  { value: "dots", label: "Dots" },
  { value: "smooth", label: "Smooth" },
] as const;

/** The chart on a month of traffic. Replay draws it in again; the switch takes the dot screen off. */
export function GraphLightDemo() {
  const [replay, setReplay] = useState(0);
  const [screen, setScreen] = useState<(typeof screens)[number]["value"]>("dots");
  return (
    <div className="flex w-full flex-col gap-4 font-sans">
      <div className="flex items-center justify-between gap-4">
        <Segmented aria-label="Light" options={screens} value={screen} onChange={setScreen} />
        <Button size="sm" variant="ghost" icon={<RotateCcw className="size-4" />} onClick={() => setReplay((n) => n + 1)}>
          Replay
        </Button>
      </div>
      <GraphLight {...graphLightSample} halftone={screen === "dots" ? 4 : 0} wash={0.6} replay={replay} />
    </div>
  );
}
