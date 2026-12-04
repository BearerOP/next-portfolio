"use client";

import { Archive, Link2, Pin, Trash2 } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Button, Label, motionTokens } from "@/components/ds";
import { cn } from "@/lib/utils";

/** One step of the blink. Lit, unlit, lit: three steps, 180ms in all. */
const STEP_MS = 60;

const items = [
  { label: "Pin", icon: <Pin className="size-4" /> },
  { label: "Copy link", icon: <Link2 className="size-4" /> },
  { label: "Archive", icon: <Archive className="size-4" /> },
  { label: "Delete", icon: <Trash2 className="size-4" /> },
] as const;

/**
 * Blinks the picked row, then reports the pick. `blink` is the row in flight
 * and whether its highlight is lit; `pick` starts it and ignores a second
 * pick until the first has finished.
 */
function useBlinkPick(onDone: (label: string) => void) {
  const [blink, setBlink] = useState<{ label: string; lit: boolean } | null>(null);
  const timers = useRef<number[]>([]);
  // Reduced motion: hold the highlight for the same time instead of flashing it
  const still = useReducedMotion();

  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);

  const pick = (label: string) => {
    if (blink) return;
    setBlink({ label, lit: true });
    timers.current = [
      window.setTimeout(() => setBlink({ label, lit: Boolean(still) }), STEP_MS),
      window.setTimeout(() => setBlink({ label, lit: true }), STEP_MS * 2),
      window.setTimeout(() => {
        setBlink(null);
        onDone(label);
      }, STEP_MS * 3),
    ];
  };

  return { blink, pick };
}

function DemoMenu({ title, blinks }: { title: string; blinks: boolean }) {
  const [open, setOpen] = useState(true);
  const [result, setResult] = useState<{ label: string; ms: number } | null>(null);
  const clickedAt = useRef(0);
  const list = useRef<HTMLDivElement>(null);

  const finish = (label: string) => {
    setOpen(false);
    setResult({ label, ms: Math.round(performance.now() - clickedAt.current) });
  };
  const { blink, pick } = useBlinkPick(finish);

  const choose = (label: string) => {
    clickedAt.current = performance.now();
    if (blinks) pick(label);
    else finish(label);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") return setOpen(false);
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const rows = Array.from(list.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    const current = rows.indexOf(document.activeElement as HTMLElement);
    rows[(current + step + rows.length) % rows.length]?.focus();
  };

  return (
    <div className="flex flex-col border-b border-line last:border-b-0 sm:border-b-0 sm:border-r sm:last:border-r-0">
      <div className="flex h-8 items-center border-b border-line bg-fill px-3">
        <Label>{title}</Label>
      </div>
      <div className="flex h-64 flex-col items-start gap-2 p-4">
        <Button size="sm" onClick={() => setOpen((value) => !value)} aria-expanded={open}>
          Actions
        </Button>
        <AnimatePresence>
          {open && (
            <motion.div
              ref={list}
              role="menu"
              aria-label={title}
              onKeyDown={onKeyDown}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={motionTokens.popover}
              className="w-52 origin-top-left rounded-2xl border border-line-strong bg-fill-solid p-1"
            >
              {items.map((item) => {
                const blinking = blink?.label === item.label;
                return (
                  // ds-lint-disable-next-line raw-html -- a menu row, as in ds/menu.tsx: Button is a ruled rectangle, this is a full-width list item
                  <button
                    key={item.label}
                    type="button"
                    role="menuitem"
                    onClick={() => choose(item.label)}
                    className={cn(
                      "flex h-10 w-full items-center gap-3 rounded-xl px-3 text-left font-sans text-sm text-foreground focus-visible:outline-none",
                      // During the blink the highlight is switched in hard steps: no hover, no fade
                      blinking
                        ? blink.lit && "bg-fill-strong"
                        : "transition-colors duration-press ease-out hover:bg-fill-strong focus-visible:bg-fill-strong"
                    )}
                  >
                    <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center text-muted-foreground">
                      {item.icon}
                    </span>
                    {item.label}
                  </button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="flex h-8 items-center border-t border-line px-3" aria-live="polite">
        {result ? (
          <Label tone="default">
            Picked {result.label} {"//"} closed after {result.ms}ms
          </Label>
        ) : (
          <Label>Pick a row</Label>
        )}
      </div>
    </div>
  );
}

/**
 * The figure in the post "Why Mac menus blink before they close": the same
 * menu twice, one closing the instant a row is picked, one blinking the row
 * first. Each reports what was picked and how long the menu stayed up.
 */
export function MenuBlinkDemo() {
  return (
    <figure className="border border-line-strong">
      <div className="grid sm:grid-cols-2">
        <DemoMenu title="A // Closes at once" blinks={false} />
        <DemoMenu title="B // Blinks, then closes" blinks />
      </div>
      <figcaption className="border-t border-line p-3 text-xs leading-relaxed text-muted-foreground">
        Pick a row in each menu, then press Actions to open it again. Aim for Archive and watch whether you can
        tell it was not Delete.
      </figcaption>
    </figure>
  );
}
