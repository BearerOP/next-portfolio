"use client";

import { useState, type ReactNode } from "react";
import {
  AgentScene,
  ApprovalScene,
  AppsScene,
  ComposerScene,
  DiffScene,
  FeatureTile,
  FleetScene,
  RunScene,
  VoiceScene,
} from "@/components/craft/feature-cards";
import { Label, Segmented } from "@/components/ds";

const inspectors = [
  { value: "on", label: "On" },
  { value: "off", label: "Off" },
] as const;

/** The scenes as one features grid, as they would sit on a home page. */
export function FeatureCardGrid({ inspect = true, count }: { inspect?: boolean; count?: number }) {
  const tiles: { title: string; description: string; scene: ReactNode }[] = [
    {
      title: "Agents you can watch",
      description: "Who is on the task, how far along it is, and what it has cost.",
      scene: <AgentScene inspect={inspect} />,
    },
    {
      title: "Works where your files are",
      description: "Point it at a folder, connect your apps, and ask.",
      scene: <ComposerScene inspect={inspect} />,
    },
    {
      title: "Talk instead of typing",
      description: "Hold a key and speak. The words land where the cursor is.",
      scene: <VoiceScene />,
    },
    {
      title: "A plan you can follow",
      description: "Every step, the app it touched, and how long it took.",
      scene: <RunScene />,
    },
    {
      title: "Asks before it acts",
      description: "Anything that ships, sends or deletes waits for you.",
      scene: <ApprovalScene />,
    },
    {
      title: "Changes you can read",
      description: "Edits arrive as a diff, line by line, ready to review.",
      scene: <DiffScene />,
    },
    {
      title: "Your apps, connected",
      description: "Switch on the tools the agents are allowed to use.",
      scene: <AppsScene />,
    },
    {
      title: "Run them side by side",
      description: "Twenty agents at once, each on its own task.",
      scene: <FleetScene />,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {tiles.slice(0, count).map((tile) => (
        <FeatureTile key={tile.title} className="feature-sheet" title={tile.title} description={tile.description}>
          {tile.scene}
        </FeatureTile>
      ))}
    </div>
  );
}

export function FeatureCardsDemo() {
  const [inspect, setInspect] = useState<(typeof inspectors)[number]["value"]>("on");

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4 border-b border-line pb-4">
        <Label>Inspector</Label>
        <Segmented aria-label="Inspector" options={inspectors} value={inspect} onChange={setInspect} />
      </div>
      <FeatureCardGrid inspect={inspect === "on"} />
    </div>
  );
}
