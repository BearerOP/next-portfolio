"use client";

import { AgentTrailFigure, TrailRoom } from "./agent-trail-demo";

/** The Agent Trail figure on the home page: the real trail, working by itself. */
export function AgentTrailPreview() {
  return (
    <div className="bg-hatch px-2 py-6 sm:py-10">
      <TrailRoom>
        <AgentTrailFigure />
      </TrailRoom>
    </div>
  );
}
