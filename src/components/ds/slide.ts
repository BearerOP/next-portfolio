"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

/**
 * Where the selected item of a row sits, for one marker that slides between
 * items (a tab's underline, a segmented control's fill). It moves by
 * transform alone, from wherever it was, so a change mid-slide simply turns
 * it around. Nothing slides on the first paint: the marker starts in place.
 */
export function useSlidingMarker<Key extends string>(selected: Key) {
  const row = useRef<HTMLDivElement>(null);
  const items = useRef(new Map<Key, HTMLElement>());
  const [box, setBox] = useState<{ x: number; width: number } | null>(null);
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    const element = row.current;
    if (!element) return;
    const measure = () => {
      const item = items.current.get(selected);
      if (item) setBox({ x: item.offsetLeft, width: item.offsetWidth });
    };
    measure();
    // Labels change width when the font loads or the row wraps. Watch every item, not only the
    // row: a full-width row (Tabs) keeps its size while the labels inside it change theirs.
    const watch = new ResizeObserver(measure);
    watch.observe(element);
    items.current.forEach((item) => watch.observe(item));
    let live = true;
    void document.fonts?.ready.then(() => live && measure());
    return () => {
      live = false;
      watch.disconnect();
    };
  }, [selected]);

  // Only once the marker has been placed does it animate
  useEffect(() => {
    if (!box || ready) return;
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, [box, ready]);

  const register = (key: Key) => (element: HTMLElement | null) => {
    if (element) items.current.set(key, element);
    else items.current.delete(key);
  };

  /** A 1px-wide element stretched by scaleX, so the marker never changes layout. */
  const style: CSSProperties = box
    ? { transform: `translateX(${box.x}px) scaleX(${box.width})` }
    : { opacity: 0 };

  return { row, register, style, ready };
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
