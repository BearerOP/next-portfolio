"use client";

import { ArrowDown } from "lucide-react";
import { useRef, useState } from "react";
import { STRETCHY_FOOTER_PLAY, StretchyFooter } from "@/components/craft/stretchy-footer";
import { OCEAN } from "@/components/craft/stretchy-footer-palettes";
import { Button } from "@/components/ds";
import { cn } from "@/lib/utils";

const DEMO_ID = "stretchy-footer-craft";
const HOLD_MS = 900;
/** Travel out and spring home, on top of the hold. */
const SETTLE_MS = 900;

/**
 * The stretchy footer in a card with its own scroller: scroll past the end
 * of the card, or press the button to play the stretch in place.
 */
export function StretchyFooterDemo({ className = "h-96" }: { className?: string } = {}) {
  const frame = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);

  const play = () => {
    if (playing) return;
    setPlaying(true);
    // Jump to the end without smooth scrolling, so the stretch starts from the floor at once
    const scroller = frame.current?.querySelector<HTMLElement>('[role="region"]');
    scroller?.scrollTo({ top: scroller.scrollHeight, behavior: "instant" });
    window.dispatchEvent(
      new CustomEvent(STRETCHY_FOOTER_PLAY, { detail: { target: DEMO_ID, amount: 0.9, holdMs: HOLD_MS } })
    );
    window.setTimeout(() => setPlaying(false), HOLD_MS + SETTLE_MS);
  };

  return (
    <div ref={frame} data-stretchy-demo className={cn("w-full", className)}>
      <StretchyFooter
        demoId={DEMO_ID}
        colors={OCEAN}
        maxStretch={220}
        label="Stretchy footer demo"
        className="h-full bg-background"
      >
        <div className="flex min-h-full flex-col items-center justify-center gap-4 px-6 py-32 text-center">
          <p className="max-w-sm text-sm text-muted-foreground">
            Scroll past the end of this card, or play the rubber band from here.
          </p>
          <Button onClick={play} disabled={playing} icon={<ArrowDown className="size-4" />}>
            {playing ? "Playing" : "Show effect"}
          </Button>
          <p className="text-xs text-muted-foreground">Tip: keep scrolling after you hit the bottom.</p>
        </div>
      </StretchyFooter>
    </div>
  );
}
