"use client";

import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Button, IconSwap, Label, motionTokens } from "@/components/ds";
import { cn } from "@/lib/utils";

export interface RulerItem {
  key: string;
  name: string;
  current: boolean;
  isNew?: boolean;
  onSelect: () => void;
}

export interface RulerNavProps {
  /** The screen edge it is pinned to; the ticks sit against that edge and the shell grows out of it. */
  side: "left" | "right";
  label: string;
  title: string;
  items: readonly RulerItem[];
  /** `aria-current` on the current row: "location" for a place on this page, "page" for another page. */
  currentAs: "location" | "page";
  /** Long lists scroll inside the shell, fading at both ends. */
  scroll?: boolean;
  /** A toggle in the header keeps it open, remembered under this localStorage key; leave out for a ruler that only unfolds on hover. */
  pinKey?: string;
  /** With `pinKey`: open until the visitor folds it. */
  pinnedByDefault?: boolean;
}

/** Unfolding is quick; folding away is quicker, since the reader has already moved on. */
const OPEN_S = 0.22;
const CLOSE_S = 0.15;
/** The pointer can cross a gap between ticks without the shell folding under it. */
const CLOSE_DELAY_MS = 150;

const pad = (value: number) => String(value).padStart(2, "0");

/**
 * A floating ruler pinned to one edge of the screen, centred vertically: every
 * item is a tick and the current one is the long, bright tick.
 *
 * Folded by default, it is only the ticks, so it reads as a scale of the page
 * (or of the index) without covering the gutter. Hovering it or moving focus
 * into it unfolds the rounded shell out of that edge (origin-aware) with the
 * names sliding in. The ticks never move between the two states, so the
 * current one reads the same either way. Shown from `xl` up.
 */
export function RulerNav({ side, label, title, items, currentAs, scroll = false, pinKey, pinnedByDefault = false }: RulerNavProps) {
  const [pointer, setPointer] = useState(false);
  const [focus, setFocus] = useState(false);
  const [pinned, setPinned] = useState(Boolean(pinKey && pinnedByDefault));
  const open = pinned || pointer || focus;

  // Read after mounting, so the server's markup (the default) matches the first paint
  useEffect(() => {
    if (!pinKey) return;
    const saved = window.localStorage.getItem(pinKey);
    setPinned(saved === null ? pinnedByDefault : saved === "1");
  }, [pinKey, pinnedByDefault]);
  const togglePin = () => {
    if (!pinKey) return;
    const next = !pinned;
    setPinned(next);
    window.localStorage.setItem(pinKey, next ? "1" : "0");
  };
  const leave = useRef<number>();
  const list = useRef<HTMLUListElement>(null);
  const left = side === "left";

  useEffect(() => () => window.clearTimeout(leave.current), []);

  // Keep the current row inside a scrolling list, without moving the page
  const currentKey = items.find((item) => item.current)?.key;
  useEffect(() => {
    const box = list.current;
    if (!scroll || !box || !currentKey) return;
    const row = box.querySelector<HTMLElement>(`[data-key="${CSS.escape(currentKey)}"]`);
    if (!row) return;
    const target = row.offsetTop - box.clientHeight / 2 + row.offsetHeight / 2;
    box.scrollTo({ top: target, behavior: "instant" });
  }, [scroll, currentKey]);

  const ease = { duration: open ? OPEN_S : CLOSE_S, ease: motionTokens.easeOut };

  return (
    <nav
      aria-label={label}
      onPointerEnter={(event) => {
        if (event.pointerType === "touch") return;
        window.clearTimeout(leave.current);
        setPointer(true);
      }}
      onPointerLeave={() => {
        window.clearTimeout(leave.current);
        leave.current = window.setTimeout(() => setPointer(false), CLOSE_DELAY_MS);
      }}
      onFocus={() => setFocus(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocus(false);
      }}
      data-open={open ? "" : undefined}
      className={cn(
        "group/ruler fixed top-1/2 z-30 hidden w-56 -translate-y-1/2 xl:block",
        left ? "left-4" : "right-4",
        // Folded, only the strip of ticks takes the pointer, so the rest of the gutter stays the page's
        !open && "pointer-events-none"
      )}
    >
      {/* The shell: grows out of the edge the ruler is pinned to */}
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={open ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.94 }}
        transition={ease}
        style={{ transformOrigin: left ? "0% 50%" : "100% 50%" }}
        className="absolute inset-0 rounded-2xl border border-line-strong bg-fill-solid"
      />
      {/* Hover target while folded: the ticks only */}
      <span
        aria-hidden="true"
        className={cn("absolute inset-y-0 w-16", left ? "left-0" : "right-0", open ? "pointer-events-none" : "pointer-events-auto")}
      />

      <div className="relative p-1">
        <div
          className={cn(
            "flex h-8 items-center gap-2 px-3 transition-opacity duration-ui ease-out motion-reduce:transition-none",
            !left && "flex-row-reverse",
            open ? "opacity-100" : "opacity-0"
          )}
        >
          <Label tone="default" className={cn("flex-1", !left && "text-right")}>
            {title}
          </Label>
          <Label>{pad(items.length)}</Label>
          {pinKey && (
            // Clipped to the shell's inner corner, so the hover tint is rounded like the box; unclipped while focused, for the ring
            <span className={cn("-my-1 overflow-hidden rounded-xl focus-within:overflow-visible", left ? "-mr-2" : "-ml-2")}>
              <Button
                variant="ghost"
                size="sm"
                onClick={togglePin}
                aria-pressed={pinned}
                aria-label={pinned ? `Let ${title.toLowerCase()} fold away` : `Keep ${title.toLowerCase()} open`}
                icon={<IconSwap name={pinned ? "close" : "open"}>{pinned ? <PanelLeftClose className="size-4" /> : <PanelLeftOpen className="size-4" />}</IconSwap>}
              />
            </span>
          )}
        </div>
        <ul
          ref={list}
          className={cn(
            "mt-1 rounded-xl border py-2 transition-[background-color,border-color] duration-panel ease-out motion-reduce:transition-none",
            open ? "border-line bg-background" : "border-transparent bg-transparent",
            scroll && "fade-y max-h-96 overflow-y-auto overscroll-contain scrollbar-hide"
          )}
        >
          {items.map((item) => (
            <li key={item.key} data-key={item.key}>
              {/* ds-lint-disable-next-line raw-html -- a ruler row: the tick and the name are one target, which Button's ruled rectangle cannot draw */}
              <button
                type="button"
                onClick={item.onSelect}
                aria-current={item.current ? currentAs : undefined}
                data-hover-sound=""
                className={cn(
                  "group/tick relative flex h-9 w-full items-center px-3 font-sans text-sm transition-colors duration-panel ease-out focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring",
                  left ? "text-left" : "flex-row-reverse text-right",
                  item.current ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {/* Minor ticks above and below, so the ruler keeps an even pitch from row to row */}
                <span aria-hidden="true" className={cn("absolute top-1.5 h-px w-5 bg-line-strong", left ? "left-3" : "right-3")} />
                <span aria-hidden="true" className={cn("absolute bottom-1.5 h-px w-5 bg-line-strong", left ? "left-3" : "right-3")} />
                {/* The tick grows by transform only, so nothing reflows */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-px w-10 shrink-0 transition-[transform,background-color] duration-panel ease-out motion-reduce:transition-none",
                    left ? "origin-left" : "origin-right",
                    item.current
                      ? "scale-x-100 bg-foreground"
                      : "scale-x-50 bg-line-strong group-hover/tick:scale-x-75 group-hover/tick:bg-muted-foreground"
                  )}
                />
                {/* The name: slides in from the ruler as the shell unfolds, and hides while folded */}
                <span
                  className={cn(
                    "flex min-w-0 items-center gap-2 transition-[opacity,transform] ease-out motion-reduce:transition-none",
                    left ? "ml-3" : "mr-3 flex-row-reverse",
                    open
                      ? "translate-x-0 opacity-100 duration-panel"
                      : cn("opacity-0 duration-press", left ? "-translate-x-2" : "translate-x-2")
                  )}
                >
                  <span
                    className={cn(
                      "truncate transition-transform duration-panel ease-out motion-reduce:transition-none",
                      item.current ? "translate-x-0" : left ? "-translate-x-3 group-hover/tick:-translate-x-1.5" : "translate-x-3 group-hover/tick:translate-x-1.5"
                    )}
                  >
                    {item.name}
                  </span>
                  {item.isNew && (
                    <span className="size-1.5 shrink-0 rounded-full bg-highlight">
                      <span className="sr-only">New</span>
                    </span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
