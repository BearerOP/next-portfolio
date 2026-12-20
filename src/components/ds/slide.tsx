"use client";

import { motion } from "motion/react";
import { useId, useRef } from "react";
import { motionTokens } from "./tokens";

/**
 * Names one row's sliding marker (a tab's underline, a segmented control's
 * fill), so only that row's marker slides between its items.
 */
export function useMarkerGroup() {
  return useId();
}

/**
 * The marker, rendered inside the selected item and sized by CSS, so at rest it
 * always fits its item exactly: nothing is measured, so nothing can go stale when
 * fonts or styles arrive late. When the selection moves, Motion slides it from the
 * item it left (a shared layout animation), turning round if it changes mid-slide.
 * Nothing slides on the first paint, and reduced motion drops the slide.
 */
export function SlidingMarker({ group, className }: { group: string; className: string }) {
  return (
    <motion.span
      aria-hidden="true"
      layoutId={group}
      className={className}
      transition={{ type: "tween", duration: 0.2, ease: motionTokens.easeOut }}
    />
  );
}

/**
 * Which way a change of selection went, for content that enters from that side:
 * 1 to a later item, -1 to an earlier one, 0 before anything has changed (so
 * nothing animates on the first paint). Worked out while rendering, so the
 * panels of the same render already see the new direction.
 */
export function useDirection(index: number): Direction {
  const previous = useRef(index);
  const direction = useRef<Direction>(0);
  if (index !== previous.current) {
    direction.current = index > previous.current ? 1 : -1;
    previous.current = index;
  }
  return direction.current;
}

export type Direction = 1 | -1 | 0;
