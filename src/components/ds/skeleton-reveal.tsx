"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { hasDrawn, joinDrawQueue, loadDrawRuntime, markDrawn, ON_SCREEN } from "./draw-queue";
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
   * placeholder. `draw` waits until the box is on screen and it is its turn
   * (drawings start in page order, see draw-queue.ts), then traces the content
   * as a dotted wireframe (outline, boxes, text lines, with guides and size
   * labels) and reveals it behind a scan line. `draw` is a moment, not a
   * loader: never for list rows or anything that appears often.
   */
  reveal?: "fade" | "draw";
  /**
   * Names a `draw` reveal so it plays once per page load. On a return to the
   * page the content fades in from the placeholder instead.
   */
  name?: string;
  /** Layout only (how the box sits in its parent). */
  className?: string;
}

/** Must match `--reveal-dur` in globals.css. */
const REVEAL_MS = 400;
/** Length of the wireframe drawing; the whole run is a little longer. */
const DRAW_MS = 1600;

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
export function SkeletonReveal({
  loaded,
  skeleton,
  children,
  reveal: asked = "fade",
  name,
  className,
}: SkeletonRevealProps) {
  // Decided once, on mount: a named drawing that has already played fades instead
  const [seen] = useState(() => name !== undefined && hasDrawn(name));
  const reveal = seen ? "fade" : asked;
  const host = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  // In `draw` mode the reveal waits for its turn in the page's drawing queue, not just for the data
  const [started, setStarted] = useState(false);
  const revealed = loaded && (reveal === "fade" || started);
  // Once the reveal has played the skeleton is taken out, so it cannot hold the box open
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (!revealed) return setGone(false);
    const timer = window.setTimeout(() => setGone(true), REVEAL_MS + 50);
    return () => window.clearTimeout(timer);
  }, [revealed]);

  // Draw the content in, when the queue says so. The runtime hides the element, traces it,
  // reveals it and puts its styles back.
  useEffect(() => {
    if (reveal !== "draw" || !loaded) return;
    const box = host.current;
    const element = content.current;
    if (!box || !element) return;
    let run: { cancel: () => void; finished: Promise<unknown> } | undefined;
    let generate: Awaited<ReturnType<typeof loadDrawRuntime>>["generate"] | undefined;
    let cancelled = false;

    const ticket = joinDrawQueue(box, () => {
      // Its inline opacity goes to 0 in this same frame, so showing the box cannot flash the content
      if (name !== undefined) markDrawn(name);
      run = generate?.(element, { mode: "skeleton", duration: DRAW_MS, keys: 3 });
      setStarted(true);
      return run?.finished;
    });

    const observer = new IntersectionObserver(([entry]) => ticket.setVisible(entry.isIntersecting), ON_SCREEN);
    observer.observe(box);

    Promise.all([loadDrawRuntime(), document.fonts.ready])
      .then(([module]) => {
        if (cancelled) return;
        generate = module.generate;
        ticket.setReady(true);
      })
      // Without the drawing the content simply shows
      .catch(() => {
        ticket.leave();
        setStarted(true);
      });

    return () => {
      cancelled = true;
      observer.disconnect();
      ticket.leave();
      run?.cancel();
    };
  }, [reveal, loaded, name]);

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
