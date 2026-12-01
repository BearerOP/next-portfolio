"use client";

import { PanelLeft } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Button, Label, motionTokens } from "@/components/ds";
import { cn } from "@/lib/utils";

export interface CraftSidebarProps {
  items: readonly { id: string; name: string; isNew?: boolean }[];
  selected: string;
  onSelect: (id: string) => void;
}

/** Unfolding is quick; folding away is quicker, since the reader has already moved on. */
const OPEN_S = 0.22;
const CLOSE_S = 0.15;

/**
 * The craft index ("Lab // Index") as a ruler on the left edge of the screen,
 * centred vertically: every craft is a tick, the open one is the long tick,
 * and a blue dot marks a new one.
 *
 * It folds away into its toggle and grows back out of it (origin-aware). The
 * toggle itself never moves or fades: only the panel behind it does, so the
 * control under the pointer stays put and a second click mid-animation simply
 * reverses it. The panel stays mounted while folded (transparent and inert), which
 * keeps the toggle from jumping as the box changes size.
 *
 * Styled like the command menu, the other surface that floats above the
 * sheet: a rounded shell around an inset list. Shown from `xl` up, where the
 * gutter is wide enough; below that the index panel in the column does the job.
 */
export function CraftSidebar({ items, selected, onSelect }: CraftSidebarProps) {
  const [open, setOpen] = useState(true);
  const panel = useRef<HTMLDivElement>(null);

  // Folded, the panel is only transparent, so take it out of focus order and the accessibility
  // tree too. Set on the element: React 18 does not pass an `inert` prop through.
  useEffect(() => {
    if (panel.current) panel.current.inert = !open;
  }, [open]);

  return (
    <nav aria-label="Crafts" className="fixed left-4 top-1/2 z-30 hidden w-56 -translate-y-1/2 xl:block">
      <div className="relative">
        {/* The toggle: fixed in the corner, above both states of the box behind it */}
        {/* Clipped to the shell's inner corner, so the hover tint is rounded like the box it sits in;
            unclipped while focused, so the focus ring is not cut off */}
        <div className="absolute left-1 top-1 z-10 overflow-hidden rounded-xl focus-within:overflow-visible">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-label={open ? "Hide craft index" : "Show craft index"}
            icon={<PanelLeft className="size-4" />}
          />
        </div>

        {/* Folded: just a chip around the toggle */}
        <motion.div
          aria-hidden="true"
          initial={false}
          animate={{ opacity: open ? 0 : 1 }}
          transition={{ duration: open ? CLOSE_S : OPEN_S, ease: motionTokens.easeOut }}
          className="absolute left-0 top-0 size-10 rounded-2xl border border-line-strong bg-fill-solid"
        />

        {/* Unfolded: grows out of the toggle's centre, which is 20px in from the corner */}
        <motion.div
          initial={false}
          ref={panel}
          animate={open ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.94 }}
          transition={{ duration: open ? OPEN_S : CLOSE_S, ease: motionTokens.easeOut }}
          style={{ transformOrigin: "20px 20px" }}
          className={cn("rounded-2xl border border-line-strong bg-fill-solid p-1", !open && "pointer-events-none")}
        >
          <div className="flex h-8 items-center gap-2 pl-10 pr-3">
            <Label tone="default" className="flex-1">
              Lab {"//"} Index
            </Label>
            <Label>{String(items.length).padStart(2, "0")}</Label>
          </div>
          <ul className="mt-1 max-h-96 overflow-y-auto rounded-xl border border-line bg-background py-2 scrollbar-hide">
            {items.map((item) => {
              const active = item.id === selected;
              return (
                <li key={item.id}>
                  {/* ds-lint-disable-next-line raw-html -- a ruler row: the tick and the name are one target, which Button's ruled rectangle cannot draw */}
                  <button
                    type="button"
                    onClick={() => onSelect(item.id)}
                    aria-current={active ? "true" : undefined}
                    data-hover-sound=""
                    className={cn(
                      "group/tick relative flex h-9 w-full items-center px-3 text-left font-sans text-sm transition-colors duration-panel ease-out focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring",
                      active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {/* Minor ticks above and below, so the ruler keeps an even pitch from row to row */}
                    <span aria-hidden="true" className="absolute left-3 top-1.5 h-px w-5 bg-line-strong" />
                    <span aria-hidden="true" className="absolute bottom-1.5 left-3 h-px w-5 bg-line-strong" />
                    {/* The tick grows and the name slides by transform only, so nothing reflows */}
                    <span
                      aria-hidden="true"
                      className={cn(
                        "h-px w-10 shrink-0 origin-left transition-[transform,background-color] duration-panel ease-out",
                        active
                          ? "scale-x-100 bg-foreground"
                          : "scale-x-50 bg-line-strong group-hover/tick:scale-x-75 group-hover/tick:bg-muted-foreground"
                      )}
                    />
                    <span
                      className={cn(
                        "ml-3 flex min-w-0 items-center gap-2 transition-transform duration-panel ease-out",
                        active ? "translate-x-0" : "-translate-x-5 group-hover/tick:-translate-x-2.5"
                      )}
                    >
                      <span className="truncate">{item.name}</span>
                      {item.isNew && (
                        <span className="size-1.5 shrink-0 rounded-full bg-highlight">
                          <span className="sr-only">New</span>
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </motion.div>
      </div>
    </nav>
  );
}
