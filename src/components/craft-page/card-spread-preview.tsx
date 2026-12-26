"use client";

import { CardSpread } from "@/components/craft/card-spread";
import { spreadCards } from "./card-spread-demo";

/** The Card Spread figure on the home page: five photographs in a stack, ready to spread. */
export function CardSpreadPreview() {
  return (
    <div className="overflow-hidden bg-background px-4 py-10 text-foreground">
      <CardSpread cards={spreadCards} label="Photographs" />
    </div>
  );
}
