"use client";

import { useEffect, useRef, type ReactNode } from "react";
import "@/vendor/transitions-ui-generation/ui-generation.css";

export interface DrawInProps {
  children: ReactNode;
  /** Length of the wireframe drawing, in ms. The whole run is a little longer. */
  duration?: number;
}

/** The splash on a first visit, and a panel's own fade-up, have to finish before anything is measured. */
const AFTER_SPLASH_MS = 1050;
const AFTER_ENTRANCE_MS = 380;
/** How much of the box has to be on screen before it is drawn. */
const IN_VIEW = 0.2;

/**
 * Draws its content in: a dotted wireframe traced from the content itself
 * (outline, boxes, text lines, icons, with guides, handles and size labels),
 * then the real thing revealed behind a scan line. For content that is
 * already in the page; for content that is fetched, use `SkeletonReveal`
 * with `reveal="draw"`.
 *
 * A moment, not a pattern: one or two per page. The content is hidden until
 * the drawing starts, so it never flashes in first; without JavaScript, or if
 * the runtime fails to load, it simply shows. The runtime is transitions.dev's
 * UI generation, vendored in src/vendor/transitions-ui-generation.
 */
export function DrawIn({ children, duration = 2400 }: DrawInProps) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let run: { cancel: () => void } | undefined;
    let cancelled = false;
    let timer: number | undefined;
    const show = () => element.setAttribute("data-draw", "done");

    const draw = () => {
      const wait = document.documentElement.dataset.splash === "seen" ? AFTER_ENTRANCE_MS : AFTER_SPLASH_MS;
      const settled = new Promise((resolve) => (timer = window.setTimeout(resolve, wait)));
      Promise.all([import("@/vendor/transitions-ui-generation/ui-generation.js"), document.fonts.ready, settled])
        .then(([{ generate }]) => {
          if (cancelled) return;
          // The runtime hides the element itself from here on, in the same frame, so there is no flash
          show();
          run = generate(element, { mode: "skeleton", duration });
        })
        .catch(show);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        draw();
      },
      { threshold: IN_VIEW }
    );
    observer.observe(element);

    return () => {
      cancelled = true;
      observer.disconnect();
      window.clearTimeout(timer);
      run?.cancel();
      // Back to waiting, not shown: if the effect runs again (as it does twice in development),
      // the content must not show in between
      element.setAttribute("data-draw", "pending");
    };
  }, [duration]);

  return (
    <div ref={host} data-draw="pending">
      {children}
      {/* No script, no drawing: show the content */}
      <noscript>
        <style>{`[data-draw="pending"] { opacity: 1 !important; }`}</style>
      </noscript>
    </div>
  );
}
