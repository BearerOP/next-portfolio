"use client";

import { ArrowRight, RotateCcw } from "lucide-react";
import { useState } from "react";
import { PRIZE_VARIANTS, PrizeCard, type PrizeCardProps, type PrizeVariant } from "@/components/craft/prize-card";
import { Button, Label, Segmented, Select } from "@/components/ds";
import { cn } from "@/lib/utils";
import { prizeFont } from "./prize-card-font";

const prizes: Record<PrizeVariant, { label: string; note: string }> = {
  rattle: { label: "Rattle", note: "The plate shakes harder the longer you hold, then flips over." },
  unscrew: { label: "Unscrew", note: "Four screws come out one by one, and the plate drops off the number." },
  slam: { label: "Slam", note: "Holding winds the plate up. At the end it comes down hard." },
  reels: { label: "Reels", note: "The reels spin while you hold and land one at a time." },
  vault: { label: "Vault", note: "The wheel turns, the bolts draw in, and the door swings open." },
  scratch: { label: "Scratch", note: "Scratch the foil by hand, or hold the button and it is done for you." },
  ticket: { label: "Ticket", note: "Holding tears the stub off. You can also pull it off to the right." },
  envelope: { label: "Envelope", note: "The flap lifts, the letter slides out, and the bubble gets its tick." },
  holo: { label: "Holo", note: "Holding floods the foil with colour, then the card turns to its code." },
};
const options = PRIZE_VARIANTS.map((value) => ({ value, label: prizes[value].label }));
const tones = [
  { value: "auto", label: "Theme" },
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
] as const;

/** The site's own sound switch, read before each sound. */
const muted = () => window.localStorage.getItem("kobra-sound-muted") === "1";

/** The craft as this site shows it: in its own font, and quiet when the site is. */
export function Prize({ className, ...props }: PrizeCardProps) {
  return <PrizeCard {...props} muted={muted} className={cn(prizeFont.variable, className)} />;
}

/** One prize at a time, with a way on to the next one and back to the start. */
export function usePrizes(first: PrizeVariant = "rattle") {
  const [variant, setVariant] = useState<PrizeVariant>(first);
  // A new number is a new card, back at the start
  const [round, setRound] = useState(0);
  const reset = () => setRound((value) => value + 1);
  return {
    variant,
    round,
    reset,
    ...prizes[variant],
    show: (next: PrizeVariant) => {
      setVariant(next);
      reset();
    },
    next: () => {
      setVariant(PRIZE_VARIANTS[(PRIZE_VARIANTS.indexOf(variant) + 1) % PRIZE_VARIANTS.length]);
      reset();
    },
  };
}

export function PrizeCardDemo() {
  const { variant, round, note, reset, show, next } = usePrizes();
  const [tone, setTone] = useState<(typeof tones)[number]["value"]>("auto");

  return (
    <div className="w-full">
      <div className="flex justify-center overflow-hidden bg-hatch px-4 py-16">
        <Prize key={`${round}-${tone}`} variant={variant} tone={tone} />
      </div>
      <p className="border-t border-line px-4 py-3 text-center text-sm text-muted-foreground" aria-live="polite">
        {note}
      </p>
      <div className="flex flex-wrap items-end gap-x-6 gap-y-4 border-t border-line p-4">
        <div className="flex flex-col items-start gap-2">
          <Label>Prize</Label>
          <Select aria-label="Prize" options={options} value={variant} onChange={show} />
        </div>
        <div className="flex flex-col items-start gap-2">
          <Label>Card</Label>
          <Segmented aria-label="Tone of the card" options={tones} value={tone} onChange={setTone} />
        </div>
        <div className="ml-auto flex gap-2">
          <Button size="sm" icon={<RotateCcw className="size-4" />} onClick={reset}>
            Reset
          </Button>
          <Button size="sm" icon={<ArrowRight className="size-4" />} onClick={next}>
            Next prize
          </Button>
        </div>
      </div>
    </div>
  );
}
