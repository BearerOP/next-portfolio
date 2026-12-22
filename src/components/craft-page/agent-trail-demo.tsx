"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { RotateCcw } from "lucide-react";
import { AgentTrail, TrailMark, type TrailStep } from "@/components/craft/agent-trail";
import { Button } from "@/components/ds";

const marks = "/images/marks";

// Outside the component: the trail restarts its timer when the list changes
const steps: TrailStep[] = [
  {
    label: "Read the bug report",
    mark: <TrailMark src={`${marks}/linear.svg`} darkSrc={`${marks}/linear-dark.svg`} />,
    took: "8s",
    doing: "Reading",
    subs: [{ text: "Opened WEB-482", detail: "Linear" }],
  },
  {
    label: "Reproduce the crash",
    mark: <TrailMark src={`${marks}/vercel.svg`} darkSrc={`${marks}/vercel-dark.svg`} />,
    took: "34s",
    doing: "Running",
    subs: [
      { text: "Opened the preview build", detail: "pr-212" },
      { text: "Crashed on an empty cart", detail: "checkout" },
    ],
  },
  {
    label: "Patch the checkout form",
    mark: <TrailMark src={`${marks}/github.svg`} darkSrc={`${marks}/github-dark.svg`} />,
    took: "52s",
    doing: "Editing",
    subs: [
      { text: "Guarded the empty cart", detail: "form.tsx" },
      { text: "Added a test for it", detail: "form.test.tsx" },
    ],
  },
  {
    label: "Write the release note",
    mark: <TrailMark src={`${marks}/notion.svg`} />,
    took: "9s",
    doing: "Writing",
    subs: [
      { text: "Added a 2.4.1 entry", detail: "CHANGELOG.md" },
      { text: "Linked the fix", detail: "WEB-482" },
    ],
  },
  {
    label: "Open a pull request",
    mark: <TrailMark src={`${marks}/github.svg`} darkSrc={`${marks}/github-dark.svg`} />,
    took: "3s",
    doing: "Opening",
    approval: true,
  },
];

// The most lines one step opens under itself while it runs
const lines = Math.max(...steps.map((step) => step.subs?.length ?? 0));

/** Room for the trail at its tallest. A running step opens its lines and closes them when it is
    done, so the card is a different height at every beat; the room keeps the tallest and the card
    grows into it from the top, so nothing under the figure moves. Sized in `globals.css`
    (`figure-trail`) from the list above. */
export function TrailRoom({ children }: { children: ReactNode }) {
  return (
    <div className="figure-trail" style={{ "--trail-rows": steps.length, "--trail-lines": lines } as CSSProperties}>
      {children}
    </div>
  );
}

/** The trail as it would sit in a product: part-way through, waiting on its last step. */
export function AgentTrailFigure({ start = 3, round = 0 }: { start?: number; round?: number }) {
  return (
    <AgentTrail
      key={round}
      className="trail-sheet"
      title="Fix the checkout crash"
      agent="Claude Code"
      agentMark={<TrailMark src={`${marks}/claude.svg`} />}
      steps={steps}
      start={start}
    />
  );
}

export function AgentTrailDemo() {
  const [round, setRound] = useState(0);

  return (
    <div className="flex flex-col">
      <div className="bg-hatch px-2 py-8 sm:py-12">
        <TrailRoom>
          <AgentTrailFigure start={round === 0 ? 3 : 0} round={round} />
        </TrailRoom>
      </div>
      <div className="-mt-px flex items-center justify-between gap-2 border-t border-line p-4">
        <Button size="sm" variant="secondary" icon={<RotateCcw className="size-4" />} onClick={() => setRound((value) => value + 1)}>
          Run from the top
        </Button>
      </div>
    </div>
  );
}
