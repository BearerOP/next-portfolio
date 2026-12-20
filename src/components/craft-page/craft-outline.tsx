"use client";

import { useCallback, useEffect, useState } from "react";
import { RulerNav } from "./ruler-nav";

interface Section {
  name: string;
  top: number;
}

/** How far below the top of the screen a section counts as reached: under the navbar, with air. */
const REACHED = 120;

/**
 * The craft's panels and the one being read. Read from the page as it is
 * (every Panel is a named section), so a panel added to the craft page
 * appears here by itself.
 */
function usePageSections() {
  const [sections, setSections] = useState<Section[]>([]);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const main = document.querySelector("main");
    if (!main) return;
    let frame = 0;

    const read = () => {
      const found = Array.from(main.querySelectorAll<HTMLElement>("section[aria-label]"))
        // The index panel is another way around the site, not part of this craft
        .filter((element) => element.offsetParent !== null && element.getAttribute("aria-label") !== "Index")
        .map((element, index) => ({
          // The first panel is headed by the craft's category; here it is the way in
          name: index === 0 ? "Overview" : (element.getAttribute("aria-label") ?? ""),
          top: element.getBoundingClientRect().top + window.scrollY,
        }));
      let current = 0;
      found.forEach((section, index) => {
        if (section.top <= window.scrollY + REACHED) current = index;
      });
      // The last panels can be too short to ever reach the line
      if (found.length && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2)
        current = found.length - 1;
      setActive(current);
      // Scrolling changes only which one is current: keep the list itself, so the rows do not re-render
      setSections((previous) =>
        previous.length === found.length &&
        previous.every((section, index) => section.name === found[index].name && section.top === found[index].top)
          ? previous
          : found
      );
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(read);
    };

    read();
    // A demo that grows, a listing that expands, another craft chosen from the index
    const resize = new ResizeObserver(schedule);
    resize.observe(main);
    const mutation = new MutationObserver(schedule);
    mutation.observe(main, { childList: true, subtree: true });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      mutation.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  const jump = useCallback((section: Section) => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: section.top - REACHED + 24, behavior: still ? "instant" : "smooth" });
  }, []);

  return { sections, active, jump };
}

/**
 * "On this page": the craft index on the left, mirrored on the right edge of
 * the screen. Every panel of the open craft is a tick, and the long tick is
 * the one being read, folded or not; a click scrolls to it. Folded to its
 * ticks until hovered or focused (see `RulerNav`).
 *
 * Shown from `xl` up, where the gutter is wide enough; below that the page is
 * short enough to scroll, and the panel headings say where you are.
 */
export function CraftOutline() {
  const { sections, active, jump } = usePageSections();
  if (sections.length < 2) return null;

  return (
    <RulerNav
      side="right"
      label="On this page"
      title="On this page"
      currentAs="location"
      items={sections.map((section, index) => ({
        key: section.name,
        name: section.name,
        current: index === active,
        onSelect: () => jump(section),
      }))}
    />
  );
}
