"use client";

import { useEffect } from "react";

/** How long after arriving the page is still allowed to settle. */
const SETTLE_MS = 4000;
const POLL_MS = 250;
/** How far off, in px, still counts as on target. */
const TOLERANCE = 8;

/**
 * Keeps a `#section` link pointing at its section while the page settles.
 *
 * The browser jumps to the anchor as soon as the HTML arrives, but sections
 * above it change height afterwards (the saved projects layout, the
 * contribution graph, the Spotify panel), which leaves the reader somewhere
 * else. For a few seconds after arriving, every change in page height
 * re-aligns the target, until the reader scrolls for themselves.
 */
export function HashAnchor() {
  useEffect(() => {
    let observer: ResizeObserver | undefined;
    let timer: number | undefined;
    let poll: number | undefined;
    const inputs = ["wheel", "touchstart", "keydown", "pointerdown"] as const;

    const stop = () => {
      observer?.disconnect();
      window.clearTimeout(timer);
      window.clearInterval(poll);
      for (const type of inputs) window.removeEventListener(type, stop);
    };

    const follow = () => {
      stop();
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!id) return;
      // Where the browser itself would put the section: below the sticky navbar
      const rest = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const align = () => {
        const target = document.getElementById(id);
        if (!target) return;
        const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
        const off = target.getBoundingClientRect().top - rest;
        // Too far down is always wrong; too far up is fine when the page simply ends there
        if (off < -TOLERANCE || (off > TOLERANCE && !atEnd)) target.scrollIntoView({ block: "start", behavior: "instant" });
      };
      observer = new ResizeObserver(align);
      observer.observe(document.body);
      // The browser's own smooth scroll can still be heading for the old position, so check on a beat too
      poll = window.setInterval(align, POLL_MS);
      timer = window.setTimeout(stop, SETTLE_MS);
      for (const type of inputs) window.addEventListener(type, stop, { passive: true });
    };

    follow();
    window.addEventListener("hashchange", follow);
    return () => {
      stop();
      window.removeEventListener("hashchange", follow);
    };
  }, []);

  return null;
}
