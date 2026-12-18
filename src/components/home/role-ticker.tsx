"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

/** How long each one is held. */
const HOLD_MS = 2600;

/**
 * One slot that says a different thing every few seconds. The old line leaves
 * upwards and the new one comes up from below, both through a blur, like a
 * ticker; the slot's width follows the words. It waits while it is pointed at
 * or the tab is hidden. A screen reader hears the whole list once.
 */
export function RoleTicker({ roles }: { roles: readonly string[] }) {
  const [index, setIndex] = useState(0);
  const [width, setWidth] = useState<number>();
  const sizers = useRef<(HTMLSpanElement | null)[]>([]);
  const held = useRef(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!held.current && !document.hidden) setIndex((now) => (now + 1) % roles.length);
    }, HOLD_MS);
    return () => window.clearInterval(timer);
  }, [roles.length]);

  // The slot is as wide as the words in it, measured from a hidden copy
  useLayoutEffect(() => {
    const measure = () => setWidth(sizers.current[index]?.offsetWidth);
    measure();
    // The webfont arrives after the first measure, with other widths
    document.fonts?.ready.then(measure);
  }, [index]);

  return (
    <span
      // Width is animated, against the usual rule: one short line, with nothing after it to push
      className="relative inline-block whitespace-nowrap align-bottom transition-[width] duration-panel ease-out motion-reduce:transition-none"
      style={{ width }}
      onPointerEnter={() => (held.current = true)}
      onPointerLeave={() => (held.current = false)}
    >
      <span className="sr-only">{roles.join(", ")}</span>
      <span aria-hidden="true" className="invisible absolute left-0 top-0">
        {roles.map((role, at) => (
          <span
            key={role}
            ref={(element) => {
              sizers.current[at] = element;
            }}
            className="absolute left-0 top-0 font-portfolio"
          >
            {role}
          </span>
        ))}
      </span>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={roles[index]}
          aria-hidden="true"
          className="inline-block"
          initial={{ y: "70%", opacity: 0, filter: "blur(6px)" }}
          animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
          exit={{ y: "-70%", opacity: 0, filter: "blur(6px)" }}
          transition={{ duration: 0.42, ease: [0.23, 1, 0.32, 1] }}
        >
          {roles[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
