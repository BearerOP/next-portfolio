"use client";

import { ChevronDown } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Button, Label, motionTokens } from "@/components/ds";

/** Both menus open in the same time; only the exit differs. */
const IN_S = 0.3;
const ease = motionTokens.easeOut;

const rows = ["Drafts", "Published", "Archive"] as const;

interface DemoMenuProps {
  title: string;
  open: boolean;
  /** How many times the menus have been toggled; restarts the timing bar. */
  runs: number;
  outS: number;
  onToggle: () => void;
}

function DemoMenu({ title, open, runs, outS, onToggle }: DemoMenuProps) {
  // The transition now running (or last run): the entrance when open, the exit when closed
  const seconds = open ? IN_S : outS;

  return (
    <div className="flex flex-col border-b border-line last:border-b-0 sm:border-b-0 sm:border-r sm:last:border-r-0">
      <div className="flex h-8 items-center border-b border-line bg-fill px-3">
        <Label>{title}</Label>
      </div>
      <div className="flex h-64 flex-col items-start gap-2 p-4">
        <Button size="sm" icon={<ChevronDown className="size-4" />} onClick={onToggle} aria-expanded={open}>
          Journal
        </Button>
        <div className="w-full flex-1">
          <AnimatePresence>
            {open && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1, transition: { duration: IN_S, ease } }}
                exit={{ opacity: 0, scale: 0.97, transition: { duration: outS, ease } }}
                className="w-52 origin-top-left rounded-2xl border border-line-strong bg-fill-solid p-1"
              >
                {rows.map((row) => (
                  <div key={row} className="flex h-10 items-center rounded-xl px-3 font-sans text-sm">
                    {row}
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        {/* A clock for the transition: it fills at one speed in both figures, so a shorter exit stops short */}
        <div className="h-1 w-full bg-fill-strong">
          <motion.div
            key={runs}
            initial={runs === 0 ? false : { scaleX: 0 }}
            animate={{ scaleX: seconds / IN_S }}
            transition={{ duration: seconds, ease: "linear" }}
            className="h-full origin-left bg-muted-foreground"
          />
        </div>
        <Label>
          {open ? "Open" : "Close"} {Math.round(seconds * 1000)}ms
        </Label>
      </div>
    </div>
  );
}

/**
 * The figure in the post "Closing should be quicker than opening": the same
 * menu twice, opened and closed together. One leaves as slowly as it arrived,
 * the other in a little over half the time; the bar under each runs for as
 * long as that menu is moving.
 */
export function ExitTimingDemo() {
  const [open, setOpen] = useState(true);
  const [runs, setRuns] = useState(0);

  const toggle = () => {
    setOpen((value) => !value);
    setRuns((value) => value + 1);
  };

  return (
    <figure className="border border-line-strong">
      <div className="grid sm:grid-cols-2">
        <DemoMenu title="A // 300ms in, 300ms out" open={open} runs={runs} outS={IN_S} onToggle={toggle} />
        <DemoMenu title="B // 300ms in, 180ms out" open={open} runs={runs} outS={0.18} onToggle={toggle} />
      </div>
      <figcaption className="flex items-center justify-between gap-4 border-t border-line p-3">
        <span className="text-xs leading-relaxed text-muted-foreground">
          Both menus open the same way. Close them and watch which one is still there when the other has gone.
        </span>
        <Button size="sm" onClick={toggle}>
          {open ? "Close" : "Open"}
        </Button>
      </figcaption>
    </figure>
  );
}
