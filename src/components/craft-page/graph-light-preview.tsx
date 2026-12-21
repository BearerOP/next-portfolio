"use client";

import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { GraphLight } from "@/components/craft/graph-light";
import { Button } from "@/components/ds";
import { graphLightSample } from "./graph-light-demo";

/** The Graph Light figure on the home page and the /craft index: the real chart, lit through its dot screen. */
export function GraphLightPreview() {
  const [replay, setReplay] = useState(0);
  return (
    <div className="relative px-4 pb-2 pt-16 font-sans sm:px-8">
      <ReplayButton onReplay={() => setReplay((n) => n + 1)} className="absolute right-4 top-4 sm:right-8" />
      <GraphLight {...graphLightSample} halftone={4} wash={0.6} height={220} replay={replay} />
    </div>
  );
}

/** Draws the chart in again: the light sweeps the line from the left. */
export function ReplayButton({ onReplay, className }: { onReplay: () => void; className?: string }) {
  return (
    <div className={className}>
      <Button size="sm" onClick={onReplay} aria-label="Replay the chart" icon={<RotateCcw className="size-4" />} />
    </div>
  );
}
