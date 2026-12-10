"use client";

import { PanelRight } from "lucide-react";
import { useState } from "react";
import { Button, Label } from "@/components/ds";
import { cn } from "@/lib/utils";

/** Long enough to watch the lines break; the real transition is the 300ms panel token. */
const SLOW = { transitionDuration: "1800ms" };

interface DemoPanelProps {
  title: string;
  open: boolean;
  slow: boolean;
  /** `fluid`: the content is as wide as the panel. `fixed`: it keeps the panel's open width. */
  inner: "fluid" | "fixed";
}

function DemoPanel({ title, open, slow, inner }: DemoPanelProps) {
  return (
    <div className="flex flex-col border-b border-line last:border-b-0 sm:border-b-0 sm:border-r sm:last:border-r-0">
      <div className="flex h-8 items-center border-b border-line bg-fill px-3">
        <Label>{title}</Label>
      </div>
      <div className="p-4">
        <div className="flex h-64 overflow-hidden border border-line-strong bg-fill-solid">
          {/* The page beside the panel: it takes whatever width the panel leaves */}
          <div className="min-w-0 flex-1 bg-hatch" />
          <div
            style={slow ? SLOW : undefined}
            className={cn(
              "shrink-0 overflow-hidden transition-[width] duration-panel ease-out motion-reduce:transition-none",
              open ? "w-44" : "w-0"
            )}
          >
            <div
              // Closed, the panel is clipped away but still in the page: keep it from readers and the Tab key
              aria-hidden={!open}
              className={cn("flex h-full flex-col gap-2 border-l border-line p-3", inner === "fixed" ? "w-44" : "w-full")}
            >
              <span className="font-sans text-sm font-semibold tracking-tight">Drafts</span>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Three posts are waiting for a second read. The oldest was started in October and still has no
                ending.
              </p>
              <div className="mt-auto flex items-center justify-between border-t border-line pt-2">
                <Label>Words</Label>
                <Label tone="default">2,140</Label>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * The figure in the post "Don't animate the width of a box with text in it":
 * the same side panel twice, opened and closed together. In one the text is as
 * wide as the panel, so its lines break again on every frame; in the other it
 * keeps its final width and the panel uncovers it.
 */
export function PanelWidthDemo() {
  const [open, setOpen] = useState(true);
  const [slow, setSlow] = useState(false);

  return (
    <figure className="border border-line-strong">
      <div className="grid sm:grid-cols-2">
        <DemoPanel title="A // Content width 100%" open={open} slow={slow} inner="fluid" />
        <DemoPanel title="B // Content width 176px" open={open} slow={slow} inner="fixed" />
      </div>
      <figcaption className="flex items-center justify-between gap-4 border-t border-line p-3">
        <span className="text-xs leading-relaxed text-muted-foreground">
          Close both and watch the paragraph. Slow it down to see each line break.
        </span>
        <span className="flex shrink-0 items-center gap-2">
          <Button size="sm" variant="ghost" aria-pressed={slow} onClick={() => setSlow((value) => !value)}>
            {slow ? "Slow: on" : "Slow: off"}
          </Button>
          <Button
            size="sm"
            icon={<PanelRight className="size-4" />}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? "Close" : "Open"}
          </Button>
        </span>
      </figcaption>
    </figure>
  );
}
