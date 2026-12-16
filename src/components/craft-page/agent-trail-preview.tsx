"use client";

import { AgentTrailFigure } from "./agent-trail-demo";

/** The Agent Trail figure on the home page: the real trail, working by itself. */
export function AgentTrailPreview() {
  return (
    <div className="flex justify-center bg-hatch px-2 py-6 sm:py-10">
      <AgentTrailFigure />
    </div>
  );
}
