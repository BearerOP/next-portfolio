"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import "@/vendor/transitions-ui-generation/ui-generation.css";

export interface SkeletonRevealProps {
  /** False while the data is on its way; flip it to true once and the content is revealed. */
  loaded: boolean;
  /**
   * The placeholder: the same boxes the content will fill, drawn with
   * `bg-fill-strong`. Match the content's size, or the panel will jump.
   */
  skeleton: ReactNode;
  /** The loaded content. May be empty while `loaded` is false. */
  children: ReactNode;
  /**
   * How the content arrives. `fade` (default) cross-fades from the
   * placeholder. `draw` waits until the box is on screen, then traces the
   * content as a dotted wireframe (outline, boxes, text lines, with guides and
   * size labels) and reveals it behind a scan line. `draw` is a moment, not a
   * loader: use it for a few panels on a page, never for list rows or
   * anything that appears often.
   */
  reveal?: "fade" | "draw";
  /** Layout only (how the box sits in its parent). */
  className?: string;
}

/** Must match `--reveal-dur` in globals.css. */
const REVEAL_MS = 400;
/** Length of the wireframe drawing; the whole run is a little longer. */
const DRAW_MS = 1600;
/** How much of the box has to be on screen before it is drawn. */
const IN_VIEW = 0.4;

/**
 * A placeholder that gives way to the content it stood in for. Both sit in
 * the same grid cell, so the swap never shifts the layout: the skeleton
 * pulses while loading, then fades and blurs out as the content comes in.
 *
 * Use it for anything fetched after the page has loaded. The cross-fade and
 * the wireframe drawing both come from transitions.dev (Jakub Antalik): the
 * styles are the `skel-*` classes in globals.css, and the drawing is his
 * runtime, vendored unmodified in src/vendor/transitions-ui-generation.
 */
export function SkeletonReveal({ loaded, skeleton, children, reveal = "fade", className }: SkeletonRevealProps) {
  const host = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  // In `draw` mode the reveal waits for the box to be on screen, not just for the data
  const [onScreen, setOnScreen] = useState(false);
  const revealed = loaded && (reveal === "fade" || onScreen);
  // Once the reveal has played the skeleton is taken out, so it cannot hold the box open
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (reveal !== "draw" || !host.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setOnScreen(true);
        observer.disconnect();
      },
      { threshold: IN_VIEW }
    );
    observer.observe(host.current);
    return () => observer.disconnect();
  }, [reveal]);

  useEffect(() => {
    if (!revealed) return setGone(false);
    const timer = window.setTimeout(() => setGone(true), REVEAL_MS + 50);
    return () => window.clearTimeout(timer);
  }, [revealed]);

  // Draw the content in. The runtime hides the element, traces it, reveals it and puts its styles back.
  useEffect(() => {
    if (reveal !== "draw" || !revealed) return;
    const element = content.current;
    if (!element) return;
    let run: { cancel: () => void } | undefined;
    let cancelled = false;
    // Held back until the runtime has it, so the content cannot flash in first
    element.style.opacity = "0";

    Promise.all([import("@/vendor/transitions-ui-generation/ui-generation.js"), document.fonts.ready])
      .then(([{ generate }]) => {
        if (cancelled) return;
        element.style.opacity = "";
        run = generate(element, { mode: "skeleton", duration: DRAW_MS, keys: 3 });
      })
      // Without the drawing the content simply shows
      .catch(() => {
        element.style.opacity = "";
      });

    return () => {
      cancelled = true;
      run?.cancel();
      element.style.opacity = "";
    };
  }, [reveal, revealed]);

  return (
    <div
      ref={host}
      className={cn("skel", className)}
      data-loaded={revealed ? "" : undefined}
      data-reveal={reveal}
      aria-busy={!loaded}
    >
      {!gone && (
        <div aria-hidden="true" className="skel-skeleton">
          {skeleton}
        </div>
      )}
      <div ref={content} className="skel-content">
        {children}
      </div>
    </div>
  );
}
