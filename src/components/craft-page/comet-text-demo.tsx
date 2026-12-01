"use client";

import { useState } from "react";
import { CometText } from "@/components/craft/comet-text";
import { Label, Slider } from "@/components/ds";

const TEXT =
  "Streaming is a small lie told well. The whole answer does not exist yet, so the interface shows the part that does, and lets the edge of it glow like a comet until the words have landed.";

/** The comet stream on a paragraph, looping, with its speed on a slider. */
export function CometTextDemo() {
  const [speed, setSpeed] = useState(70);

  return (
    <div data-comet-demo className="flex w-full max-w-xl flex-col gap-8">
      <p className="min-h-32 font-mono text-base leading-relaxed">
        <CometText text={TEXT} speed={speed} loop />
      </p>
      <div className="flex items-center gap-4">
        <Label>Speed</Label>
        <Slider aria-label="Characters per second" value={speed} min={20} max={240} step={10} onChange={setSpeed} />
        <Label tone="default">{speed}/s</Label>
      </div>
    </div>
  );
}
