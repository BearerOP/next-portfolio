"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState, type ReactNode } from "react";
import { motionTokens } from "./tokens";

// A swap answers the visitor. Until they have pressed or typed something, a change of icon is the
// page catching up with what the browser knew all along (the saved theme, sounds muted, a pinned
// index), and that is shown at once, not performed.
let acted = false;
if (typeof document !== "undefined") {
  const note = () => {
    acted = true;
  };
  document.addEventListener("pointerdown", note, { capture: true, once: true });
  document.addEventListener("keydown", note, { capture: true, once: true });
}

export interface IconSwapProps {
  /** Which icon is showing. When this changes, the old icon leaves as the new one arrives. */
  name: string;
  /** The icon for `name`. */
  children: ReactNode;
}

const away = { opacity: 0, scale: 0.25, filter: "blur(4px)" };
// `none`, not `blur(0px)`: an icon that has never been swapped carries no filter at all. After a swap
// Motion leaves it at `blur(0px)`, which draws the same
const here = { opacity: 1, scale: 1, filter: "none" };
// Reduced motion: the same cross-fade with nothing moving and nothing blurred
const faded = { opacity: 0 };

/**
 * One icon giving way to another in the same place: copy to a tick, play to pause,
 * sun to moon. The new icon comes in from a quarter of its size, transparent and
 * blurred by 4px, while the old one leaves the same way, both at once and both in
 * one grid cell, so the box is the size of one icon throughout and nothing beside
 * it moves. Pressed again before it is done, each icon turns round from where it is.
 * Before the visitor's first press on the page a change is shown at once: see `acted`.
 *
 * Pass the icon as the child and say which one it is in `name`:
 * `<IconSwap name={copied ? "check" : "copy"}>{copied ? <Check /> : <Copy />}</IconSwap>`.
 * Use it wherever state picks between icons. An icon that only turns (a chevron) or
 * only appears is not a swap.
 */
export function IconSwap({ name, children }: IconSwapProps) {
  const reduced = useReducedMotion();
  // A change before the first press starts the stage afresh, which shows the new icon with no entrance
  const [seen, setSeen] = useState({ name, fresh: 0 });
  if (seen.name !== name) setSeen({ name, fresh: acted ? seen.fresh : seen.fresh + 1 });

  return (
    <span className="inline-grid shrink-0 place-items-center">
      <AnimatePresence key={seen.fresh} initial={false}>
        <motion.span
          key={name}
          // On its own layer for the whole of its life, not only while it moves: an icon handed
          // to the compositor at the start of a swap and taken back at the end can land a pixel off
          className="col-start-1 row-start-1 inline-flex will-change-transform"
          initial={reduced ? faded : away}
          // The same resting values either way, so the server's HTML is right for everyone
          animate={here}
          exit={reduced ? faded : away}
          transition={motionTokens.swap}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
