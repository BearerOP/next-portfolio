"use client";

import { RotateCcw } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { SubscriptionCalendar } from "@/components/craft/subscription-calendar";
import { Button } from "@/components/ds";
import { cn } from "@/lib/utils";

/** The site's own sound switch, read before each sound. */
const muted = () => window.localStorage.getItem("kobra-sound-muted") === "1";
const receiptFont = { "--rc-mono": "var(--font-geist-mono)" } as CSSProperties;

/** The calendar on the sheet, with the way back to where it started under it. */
export function SubscriptionCalendarDemo({ as, className }: { as?: "h3" | "p"; className?: string }) {
  // A new number is a new calendar, as it was at first
  const [round, setRound] = useState(0);
  return (
    <div className={cn("w-full bg-background px-4 pb-6 pt-10 font-sans", className)}>
      <SubscriptionCalendar key={round} as={as} muted={muted} style={receiptFont} />
      <div className="flex justify-center pt-2">
        <Button size="sm" variant="ghost" onClick={() => setRound((value) => value + 1)} icon={<RotateCcw className="size-4" />}>
          Start over
        </Button>
      </div>
    </div>
  );
}

/** The calendar in a bento tile: beside its month where there is room, small enough for six weeks where there is not. */
export function SubscriptionCalendarTileView() {
  return (
    <div className="flex size-full items-center bg-background px-4 pb-3 pt-12 font-sans md:py-4 lg:px-6">
      <SubscriptionCalendar as="p" layout="side" muted={muted} className="mx-auto max-w-72 md:max-w-none" style={receiptFont} />
    </div>
  );
}
