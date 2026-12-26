"use client";

import { useState } from "react";
import { CardSpread, type SpreadCard } from "@/components/craft/card-spread";
import { Label, Segmented } from "@/components/ds";

// Photographs from /photography. The small copy is for the card, the large one for the preview
const photo = (file: string, alt: string): SpreadCard => {
  const copy = (width: number) => `/_next/image?url=${encodeURIComponent(`/images/photography/${file}.jpg`)}&w=${width}&q=75`;
  return { src: copy(640), full: copy(1600), alt };
};
export const spreadCards: readonly SpreadCard[] = [
  photo("img-7301", "The wing of a plane through its window, over the clouds"),
  photo("img-4929", "A mustard flower in front of a yellow field"),
  photo("img-5550", "A lake at dusk, with a town along the far shore"),
  photo("img-7141", "A cup of coffee with a leaf drawn in its milk"),
  photo("img-9347", "The sun going down over rooftops, under a grey sky"),
];

const spreads = [
  { value: "5", label: "Tight" },
  { value: "8.5", label: "Medium" },
  { value: "11", label: "Wide" },
] as const;
const counts = [
  { value: "3", label: "3" },
  { value: "5", label: "5" },
] as const;

export function CardSpreadDemo() {
  const [spread, setSpread] = useState<(typeof spreads)[number]["value"]>("8.5");
  const [count, setCount] = useState<(typeof counts)[number]["value"]>("5");
  return (
    <div className="w-full">
      <div className="flex min-h-72 sm:min-h-96 items-center overflow-hidden bg-background px-4 py-10 text-foreground">
        <CardSpread cards={count === "3" ? spreadCards.slice(1, 4) : spreadCards} label="Photographs" angle={Number(spread)} />
      </div>
      <div className="flex flex-wrap items-end gap-x-6 gap-y-4 border-t border-line p-4">
        <div className="flex flex-col items-start gap-2">
          <Label>Spread</Label>
          <Segmented aria-label="How far the cards spread" options={spreads} value={spread} onChange={setSpread} />
        </div>
        <div className="flex flex-col items-start gap-2">
          <Label>Cards</Label>
          <Segmented aria-label="Number of cards" options={counts} value={count} onChange={setCount} />
        </div>
      </div>
    </div>
  );
}
