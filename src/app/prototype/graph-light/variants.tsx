"use client";

import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { GraphLight, type GraphLightProps } from "@/components/craft/graph-light";
import { Button, Label, Panel } from "@/components/ds";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Thirty days to 19 Dec 2026, labelled the way the readout says them: "Wed, 2 Dec". */
export const labels = Array.from({ length: 30 }, (_, i) => {
  const day = new Date(Date.UTC(2026, 10, 20 + i));
  return `${DAYS[day.getUTCDay()]}, ${day.getUTCDate()} ${MONTHS[day.getUTCMonth()]}`;
});

/** A month of page views with a weekly rhythm and one good day; 2 Dec is 2,268, as in the reference. */
export const views = labels.map((label, i) => {
  if (label === "Wed, 2 Dec") return 2268;
  const weekly = Math.sin((i / 7) * Math.PI * 2) * 220;
  const drift = i * 18;
  const wobble = Math.sin(i * 2.7) * 120 + Math.cos(i * 1.3) * 90;
  const spike = i === 21 ? 1300 : i === 22 ? 520 : 0;
  return Math.round(1350 + weekly + drift + wobble + spike);
});
export const visitors = views.map((value, i) => Math.round(value * (0.42 + Math.sin(i * 0.9) * 0.04)));

const variants: { id: string; title: string; note: string; props: Omit<GraphLightProps, "labels" | "replay"> }[] = [
  {
    id: "ember",
    title: "A · Ember",
    note: "The reference: a warm light sweeps the line in, the fill washes after it, and a pool follows the readout.",
    props: { series: [{ name: "Page views", values: views }], palette: "ember" },
  },
  {
    id: "comet",
    title: "B · Comet",
    note: "A narrow, white-hot head with a long tail, only on the line; the fill stays dark.",
    props: {
      series: [{ name: "Page views", values: views }],
      palette: "ember",
      band: 10,
      trail: 320,
      wash: 0,
      intensity: 1.35,
      hoverRadius: 60,
    },
  },
  {
    id: "halftone",
    title: "C · Halftone",
    note: "The light through a dot screen, like the site's dithered footers.",
    props: { series: [{ name: "Page views", values: views }], palette: "ember", halftone: 5, wash: 0.9, intensity: 1.2 },
  },
  {
    id: "insights",
    title: "D · Insights",
    note: "The home page's chart as it is: views and visitors in their own colours, lit softly in the petal's blue and green.",
    props: {
      series: [
        { name: "Views", values: views, stroke: "hsl(var(--chart-views))" },
        { name: "Visitors", values: visitors, stroke: "hsl(var(--chart-visitors))", dashed: true },
      ],
      palette: ["hsl(var(--chart-views))", "hsl(var(--chart-views))", "hsl(var(--chart-visitors))", "hsl(var(--chart-views))"],
      intensity: 0.75,
      wash: 0.35,
    },
  },
];

function Variant({ title, note, props }: (typeof variants)[number]) {
  const [replay, setReplay] = useState(0);
  return (
    <Panel
      label={title}
      meta={
        <Button size="sm" variant="ghost" icon={<RotateCcw className="size-4" />} onClick={() => setReplay((n) => n + 1)}>
          Replay
        </Button>
      }
    >
      <p className="border-b border-line px-4 py-3 text-sm text-muted-foreground">{note}</p>
      {/* Room above the plot for the readout, which sits over the point being read */}
      <div className="px-4 pb-4 pt-20 font-sans">
        <GraphLight labels={labels} replay={replay} {...props} />
      </div>
      <div className="flex items-center gap-2 border-t border-line px-4 py-3">
        <Label>Hover the line to light it</Label>
      </div>
    </Panel>
  );
}

/** The four ways to light the chart, one panel each; each replays on its own. */
export function GraphLightVariants() {
  return (
    <div className="flex flex-col gap-6">
      {variants.map((variant) => (
        <Variant key={variant.id} {...variant} />
      ))}
    </div>
  );
}
