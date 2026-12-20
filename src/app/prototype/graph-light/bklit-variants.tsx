"use client";

import { RotateCcw } from "lucide-react";
import { useTheme } from "next-themes";
import { type ReactNode, useState } from "react";
import { Area, AreaChart } from "@/components/charts/area-chart";
import { Grid } from "@/components/charts/grid";
import { Line, LineChart } from "@/components/charts/line-chart";
import { ChartShaderReveal, type ChartShaderRevealProps } from "@/components/charts/shader-reveal";
import { ChartTooltip } from "@/components/charts/tooltip";
import { XAxis } from "@/components/charts/x-axis";
import { Button, Label, Panel } from "@/components/ds";
import { labels, views, visitors } from "./variants";

/** The same month as the hand-built variants, keyed the way the Bklit charts read it */
const data = views.map((value, i) => ({
  date: new Date(Date.UTC(2026, 10, 20 + i)),
  views: value,
  visitors: visitors[i],
}));

const EMBER = "hsl(var(--chart-ember))";
const VIEWS = "hsl(var(--chart-views))";
const VISITORS = "hsl(var(--chart-visitors))";

const count = (value: unknown) => Number(value).toLocaleString("en-US");
const pageViews = (point: Record<string, unknown>) => [{ color: EMBER, label: "Page views", value: count(point.views) }];
const insights = (point: Record<string, unknown>) => [
  { color: VIEWS, label: "Views", value: count(point.views) },
  { color: VISITORS, label: "Visitors", value: count(point.visitors) },
];

type Shader = Omit<ChartShaderRevealProps, "blend">;

/** Area chart lit by the shader: the Bklit example, with this site's data and tokens */
function LitArea({ shader, dither }: { shader: Shader; dither?: boolean }) {
  return (
    <AreaChart data={data} aspectRatio="2.6 / 1">
      <Grid horizontal />
      <Area dataKey="views" fill={EMBER} stroke={EMBER} dither={dither} />
      <XAxis />
      <ChartTooltip rows={pageViews} dateLabels={labels} />
      <Reveal {...shader} />
    </AreaChart>
  );
}

/** Plus-lighter only adds light, which vanishes on a white sheet; paint normally there */
function Reveal(props: Shader) {
  const { resolvedTheme } = useTheme();
  return <ChartShaderReveal {...props} blend={resolvedTheme === "light" ? "normal" : "plus-lighter"} />;
}

const variants: { id: string; title: string; note: string; chart: ReactNode }[] = [
  {
    id: "aurora",
    title: "E · Bklit Aurora",
    note: "Bklit's default effect in the ember palette: an iridescent front, a white core, and a pool under the pointer.",
    chart: <LitArea shader={{ effect: "aurora", palette: "ember" }} />,
  },
  {
    id: "strings",
    title: "F · Strings",
    note: "A line chart with no fill. The light runs along it as vibrating strings that flash where they cross.",
    chart: (
      <LineChart data={data} aspectRatio="2.6 / 1">
        <Grid horizontal />
        <Line dataKey="views" stroke={EMBER} />
        <XAxis />
        <ChartTooltip rows={pageViews} dateLabels={labels} />
        <Reveal effect="strings" palette="ember" fill={false} />
      </LineChart>
    ),
  },
  {
    id: "electric",
    title: "G · Electric",
    note: "Bolts strike ahead of the front and the fill blooms behind them; the hover throws sparks.",
    chart: <LitArea shader={{ effect: "electric", palette: "ember", intensity: 0.8 }} />,
  },
  {
    id: "glitch",
    title: "H · Glitch",
    note: "The reveal tears the chart into split rows and blocks, with scanlines, then settles clean.",
    chart: <LitArea shader={{ effect: "glitch", palette: "ember" }} />,
  },
  {
    id: "matrix",
    title: "I · Matrix",
    note: "Glyph rain falls through the area as it fills, in the line's own colour.",
    chart: <LitArea shader={{ effect: "matrix", palette: "series" }} />,
  },
  {
    id: "dither",
    title: "J · Dithered fill",
    note: "The fill is a dither pattern, read live from the SVG, so the light picks out each dot.",
    chart: <LitArea dither shader={{ effect: "aurora", palette: "ember", shape: "dom" }} />,
  },
  {
    id: "insights",
    title: "K · Insights",
    note: "The home page's two series in their own colours, lit per series, with the grid and crosshair catching the light.",
    chart: (
      <AreaChart data={data} aspectRatio="2.6 / 1">
        <Grid horizontal />
        <Area dataKey="views" fill={VIEWS} stroke={VIEWS} />
        <Area dataKey="visitors" fill={VISITORS} stroke={VISITORS} />
        <XAxis />
        <ChartTooltip rows={insights} dateLabels={labels} />
        <Reveal effect="aurora" palette="series" intensity={0.75} affect={{ grid: true, crosshair: true }} />
      </AreaChart>
    ),
  },
];

function Variant({ title, note, chart }: (typeof variants)[number]) {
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
      {/* Remounting replays the reveal from the start */}
      <div key={replay} className="px-4 pb-4 pt-12 font-sans">
        {chart}
      </div>
      <div className="flex items-center gap-2 border-t border-line px-4 py-3">
        <Label>Hover the chart to light it</Label>
      </div>
    </Panel>
  );
}

/** Bklit's Shader Reveal on its own charts, one effect per panel */
export function BklitVariants() {
  return (
    <div className="flex flex-col gap-6">
      {variants.map((variant) => (
        <Variant key={variant.id} {...variant} />
      ))}
    </div>
  );
}
