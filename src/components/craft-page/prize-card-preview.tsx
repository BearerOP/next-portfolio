"use client";

import { ArrowRight, RotateCcw } from "lucide-react";
import { Button, Label } from "@/components/ds";
import { Prize, usePrizes } from "./prize-card-demo";

/** The Prize Card figure on the home page: one card to hold, and the way to the next of the nine. */
export function PrizeCardPreview() {
  const { variant, round, label, reset, next } = usePrizes();
  return (
    <div className="bg-hatch">
      <div className="flex justify-center overflow-hidden px-4 py-12">
        <Prize key={round} variant={variant} as="p" />
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-line bg-background p-3">
        <Label>{label}</Label>
        <div className="flex gap-2">
          <Button size="sm" variant="ghost" aria-label="Start this prize over" icon={<RotateCcw className="size-4" />} onClick={reset} />
          <Button size="sm" icon={<ArrowRight className="size-4" />} onClick={next}>
            Next prize
          </Button>
        </div>
      </div>
    </div>
  );
}
