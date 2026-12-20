"use client";

import { GraphLight } from "@/components/craft/graph-light";
import { graphLightSample } from "./graph-light-demo";

/** The Graph Light figure on the home page and the /craft index: the real chart, lit through its dot screen. */
export function GraphLightPreview() {
  return (
    <div className="px-4 pb-2 pt-16 font-sans sm:px-8">
      <GraphLight {...graphLightSample} halftone={4} wash={0.6} height={220} />
    </div>
  );
}
