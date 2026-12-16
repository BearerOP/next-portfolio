"use client";

import { FeatureCardGrid } from "./feature-cards-demo";

/** The Feature Cards figure on the home page: the first two scenes, playing by themselves. */
export function FeatureCardsPreview() {
  return (
    <div className="bg-hatch p-2 sm:p-6">
      <FeatureCardGrid count={2} />
    </div>
  );
}
