"use client";

import { useCallback, useEffect, useState } from "react";
import { Label } from "@/components/ds";
import { cn } from "@/lib/utils";

interface Section {
  name: string;
  top: number;
}

/** How far below the top of the screen a section counts as reached: under the navbar, with air. */
const REACHED = 120;

const pad = (value: number) => String(value).padStart(2, "0");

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
 * the one being read; a click scrolls to it.
 *
 * The same floating shell as the index and the command menu. Shown from
 * `xl` up, where the gutter is wide enough; below that the page is short
 * enough to scroll, and the panel headings say where you are.
 */
export function CraftOutline() {
  const { sections, active, jump } = usePageSections();
  if (sections.length < 2) return null;

  return (
    <nav aria-label="On this page" className="fixed right-4 top-1/2 z-30 hidden w-56 -translate-y-1/2 xl:block">
      <div className="rounded-2xl border border-line-strong bg-fill-solid p-1">
        <div className="flex h-8 items-center gap-2 px-3">
          <Label>{pad(sections.length)}</Label>
          <Label tone="default" className="flex-1 text-right">
            On this page
          </Label>
        </div>
        <ul className="mt-1 rounded-xl border border-line bg-background py-2">
          {sections.map((section, index) => {
            const current = index === active;
            return (
              <li key={section.name}>
                {/* ds-lint-disable-next-line raw-html -- a ruler row: the tick and the name are one target, which Button's ruled rectangle cannot draw */}
                <button
                  type="button"
                  onClick={() => jump(section)}
                  aria-current={current ? "location" : undefined}
                  data-hover-sound=""
                  className={cn(
                    "group/tick relative flex h-9 w-full flex-row-reverse items-center px-3 text-right font-sans text-sm transition-colors duration-panel ease-out focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring",
                    current ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {/* Minor ticks above and below, so the ruler keeps an even pitch from row to row */}
                  <span aria-hidden="true" className="absolute right-3 top-1.5 h-px w-5 bg-line-strong" />
                  <span aria-hidden="true" className="absolute bottom-1.5 right-3 h-px w-5 bg-line-strong" />
                  {/* The tick grows and the name slides by transform only, so nothing reflows */}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "h-px w-10 shrink-0 origin-right transition-[transform,background-color] duration-panel ease-out motion-reduce:transition-none",
                      current
                        ? "scale-x-100 bg-foreground"
                        : "scale-x-50 bg-line-strong group-hover/tick:scale-x-75 group-hover/tick:bg-muted-foreground"
                    )}
                  />
                  <span
                    className={cn(
                      "mr-3 truncate transition-transform duration-panel ease-out motion-reduce:transition-none",
                      current ? "translate-x-0" : "translate-x-5 group-hover/tick:translate-x-2.5"
                    )}
                  >
                    {section.name}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
