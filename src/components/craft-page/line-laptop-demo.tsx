"use client";

import { useState, type CSSProperties } from "react";
import { LineLaptop } from "@/components/craft/line-laptop";
import { Label, Slider } from "@/components/ds";
import { cn } from "@/lib/utils";

/** The site's own sound switch, read before each sound. */
const muted = () => window.localStorage.getItem("kobra-sound-muted") === "1";
/** Filled with the sheet's own colour, so only its lines show. */
const onSheet = { "--lap-paper": "hsl(var(--background))" } as CSSProperties;

/** The laptop alone, in the middle of the box it is given. */
export function LaptopFigure({ intensity, onKey, className }: { intensity?: number; onKey?: (name: string | null) => void; className?: string }) {
  return (
    <div className={cn("flex w-full items-center justify-center bg-background px-6 py-10", className)}>
      <LineLaptop intensity={intensity} onKey={onKey} muted={muted} className="max-w-lg" style={onSheet} />
    </div>
  );
}

/** The laptop with the key it is on, and how far a touch reaches. */
export function LineLaptopDemo() {
  const [key, setKey] = useState<string | null>(null);
  const [intensity, setIntensity] = useState(2.6);
  return (
    <div className="w-full">
      <div className="relative">
        <LaptopFigure intensity={intensity} onKey={setKey} />
        <div className="absolute right-4 top-4">
          <Label tone="default">{key ?? "At rest"}</Label>
        </div>
      </div>
      <div className="flex items-center gap-4 border-t border-line p-4">
        <Label>Intensity</Label>
        <Slider aria-label="Intensity" value={intensity} max={5} step={0.1} onChange={setIntensity} />
        <Label tone="default">{intensity.toFixed(1)}</Label>
      </div>
    </div>
  );
}
