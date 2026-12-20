"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";

// Each live figure loads apart from the page that shows it: the Stageshow kit,
// the canvas engines and the photographs are only needed once a figure is drawn.
const loading = () => <div className="aspect-video w-full bg-hatch" />;

export const TactileButtonPreview = dynamic(
  () => import("./tactile-button-preview").then((module) => module.TactileButtonPreview),
  { ssr: false, loading }
);
export const DitherFooterPreview = dynamic(
  () => import("./dither-footer-preview").then((module) => module.DitherFooterPreview),
  { ssr: false, loading }
);
export const GraphLightPreview = dynamic(
  () => import("./graph-light-preview").then((module) => module.GraphLightPreview),
  { ssr: false, loading }
);
export const UsageMeterPreview = dynamic(
  () => import("./usage-meter-preview").then((module) => module.UsageMeterPreview),
  { ssr: false, loading }
);
export const BlossomFooterPreview = dynamic(
  () => import("./blossom-footer-preview").then((module) => module.BlossomFooterPreview),
  { ssr: false, loading }
);
export const FolderPreview = dynamic(() => import("./folder-preview").then((module) => module.FolderPreview), {
  ssr: false,
  loading,
});
export const MemoryBoardPreview = dynamic(
  () => import("./memory-board-preview").then((module) => module.MemoryBoardPreview),
  { ssr: false, loading }
);
export const AgentTrailPreview = dynamic(
  () => import("./agent-trail-preview").then((module) => module.AgentTrailPreview),
  { ssr: false, loading }
);
export const FeatureCardsPreview = dynamic(
  () => import("./feature-cards-preview").then((module) => module.FeatureCardsPreview),
  { ssr: false, loading }
);
export const SoftIconsPreview = dynamic(
  () => import("./soft-icons-preview").then((module) => module.SoftIconsPreview),
  { ssr: false, loading }
);

export interface CraftFigure {
  /** A live figure, drawn from the real component. */
  preview?: ComponentType;
  /** A recorded clip, for a craft that cannot run here or reads better played. */
  video?: string;
  /** For a clip whose subject is colour itself; everything else is greyscale at rest. */
  inColour?: boolean;
}

/** What stands for each craft wherever several are listed (the home page, the /craft index), by catalog id. */
export const craftFigures: Record<string, CraftFigure> = {
  "graph-light": { preview: GraphLightPreview },
  folder: { preview: FolderPreview },
  "memory-board": { preview: MemoryBoardPreview },
  "agent-trail": { preview: AgentTrailPreview },
  "feature-cards": { preview: FeatureCardsPreview },
  "soft-icons": { preview: SoftIconsPreview },
  "peek-card": { video: "/videos/demo/peek-card-8s.mp4" },
  "blossom-footer": { preview: BlossomFooterPreview },
  "usage-meter": { preview: UsageMeterPreview },
  "dither-footer": { preview: DitherFooterPreview },
  "app-icon-switcher": { video: "/videos/demo/app-icon-switcher-13s.mp4", inColour: true },
  "tactile-button": { preview: TactileButtonPreview },
  "comet-text": { video: "/videos/demo/comet-text-5s.mp4" },
  "dia-footer": { video: "/videos/demo/dia-footer-7s.mp4", inColour: true },
  "dia-text": { video: "/videos/demo/dia-text-7s.mp4", inColour: true },
  "package-my-work": { video: "/videos/demo/package-my-work.mp4" },
  "family-style-modal": { video: "/videos/demo/family-style-modal-11s.mp4" },
  "origin-aware-cards": { video: "/videos/demo/origin-aware-cards-11s.mp4" },
};
