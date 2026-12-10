"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { hasDrawn, joinDrawQueue, loadDrawRuntime, markDrawn, ON_SCREEN } from "./draw-queue";
import "@/vendor/transitions-ui-generation/ui-generation.css";

export interface DrawInProps {
  /** Names this drawing. It plays once per page load: on a return to the page the content just shows. */
  name: string;
  children: ReactNode;
  /** Length of the wireframe drawing, in ms. The whole run is a little longer. */
  duration?: number;
}

/** The splash on a first visit, and a panel's own fade-up, have to finish before anything is measured. */
const AFTER_SPLASH_MS = 1050;
const AFTER_ENTRANCE_MS = 380;

/**
 * Draws its content in: a dotted wireframe traced from the content itself
 * (outline, boxes, text lines, icons, with guides, handles and size labels),
 * then the real thing revealed behind a scan line. For content that is
 * already in the page; for content that is fetched, use `SkeletonReveal`
 * with `reveal="draw"`.
 *
 * Wrap what is on a sheet, not the panel itself: the frame is layout and
 * stays solid (`Panel` does this with its `draw` prop). Drawings on a page
 * start in page order, a beat apart (see draw-queue.ts). The content is
 * hidden until its drawing starts, so it never flashes in first; without
 * JavaScript, or if the runtime fails to load, it simply shows. The runtime
 * is transitions.dev's UI generation, vendored in
 * src/vendor/transitions-ui-generation.
 */
export function DrawIn({ name, children, duration = 1600 }: DrawInProps) {
  const host = useRef<HTMLDivElement>(null);
  // Decided once, on mount: already played means this is a return to the page
  const [seen] = useState(() => hasDrawn(name));

  useEffect(() => {
    const element = host.current;
    if (!element || seen) return;
    let run: { cancel: () => void } | undefined;
    let generate: Awaited<ReturnType<typeof loadDrawRuntime>>["generate"] | undefined;
    let timer: number | undefined;
    const show = () => element.setAttribute("data-draw", "done");

    const ticket = joinDrawQueue(element, () => {
      // The runtime hides the element itself from here on, in the same frame, so there is no flash
      show();
      markDrawn(name);
      run = generate?.(element, { mode: "skeleton", duration });
    });

    const observer = new IntersectionObserver(([entry]) => ticket.setVisible(entry.isIntersecting), ON_SCREEN);
    observer.observe(element);

    const wait = document.documentElement.dataset.splash === "seen" ? AFTER_ENTRANCE_MS : AFTER_SPLASH_MS;
    const settled = new Promise((resolve) => (timer = window.setTimeout(resolve, wait)));
    let cancelled = false;
    Promise.all([loadDrawRuntime(), document.fonts.ready, settled])
      .then(([module]) => {
        if (cancelled) return;
        generate = module.generate;
        ticket.setReady(true);
      })
      .catch(() => {
        ticket.leave();
        show();
      });

    return () => {
      cancelled = true;
      observer.disconnect();
      window.clearTimeout(timer);
      ticket.leave();
      run?.cancel();
      // Back to waiting, not shown: if the effect runs again (as it does twice in development),
      // the content must not show in between. Once it has played it stays shown.
      if (!hasDrawn(name)) element.setAttribute("data-draw", "pending");
    };
  }, [name, seen, duration]);

  return (
    <div ref={host} data-draw={seen ? "done" : "pending"}>
      {children}
      {/* No script, no drawing: show the content */}
      <noscript>
        <style>{`[data-draw="pending"] { opacity: 1 !important; }`}</style>
      </noscript>
    </div>
  );
}
