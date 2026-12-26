"use client";

import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { Mailbox } from "@/components/craft/mailbox";
import { Button } from "@/components/ds";
import { cn } from "@/lib/utils";

/** The site's own sound switch, read before each sound. */
const muted = () => window.localStorage.getItem("kobra-sound-muted") === "1";

/** The mailbox on the sheet, with the way to fill it again in the corner. */
export function MailboxDemo({ as, className }: { as?: "h3" | "p"; className?: string }) {
  // A new number is a new mailbox, full again
  const [round, setRound] = useState(0);
  return (
    <div className={cn("relative flex w-full items-center justify-center bg-background px-4 py-12 font-sans", className)}>
      <Mailbox key={round} as={as} muted={muted} />
      <div className="absolute right-3 top-3">
        <Button size="sm" onClick={() => setRound((value) => value + 1)} aria-label="Fill the mailbox again" icon={<RotateCcw className="size-4" />} />
      </div>
    </div>
  );
}
