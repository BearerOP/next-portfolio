"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Label } from "./label";
import { useSlidingMarker, type Direction } from "./slide";

export interface TabItem<Id extends string> {
  id: Id;
  label: string;
  /** Small annotation above the label, e.g. "01 // Animation". `cells` variant only. */
  annotation?: string;
}

export interface TabsProps<Id extends string> {
  items: readonly TabItem<Id>[];
  value: Id;
  onChange: (id: Id) => void;
  /** Names the group for assistive tech, e.g. "Component". */
  "aria-label": string;
  /** `cells`: a ruled grid of choices (an index). `line`: compact text tabs above content. */
  variant?: "cells" | "line";
}

/**
 * Switches between views of the same thing. In `line` tabs one underline
 * slides from the tab you left to the tab you picked, so the change reads as
 * a move along the row. `cells` stay instant: an index is a grid, not a row.
 * Use `TabPanel` for the views, so they enter from the side the tab is on.
 * Use `Button href` for navigation to another page, not Tabs.
 */
export function Tabs<Id extends string>({
  items,
  value,
  onChange,
  variant = "line",
  ...rest
}: TabsProps<Id>) {
  const marker = useSlidingMarker(value);
  const line = variant === "line";

  return (
    <div
      ref={marker.row}
      role="tablist"
      aria-label={rest["aria-label"]}
      className={cn(line ? "relative flex border-b border-line" : "grid grid-cols-2 md:grid-cols-4")}
    >
      {items.map((item) => {
        const selected = item.id === value;
        return (
          // ds-lint-disable-next-line raw-html -- Tabs owns its own tab buttons; Button is a fixed-height control
          <button
            key={item.id}
            ref={marker.register(item.id)}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(item.id)}
            data-sound="select"
            className={cn(
              "text-left transition-colors duration-ui ease-out focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring",
              line
                ? "px-4 py-2 font-mono text-caption uppercase"
                : "flex flex-col gap-1 border-b border-r border-line p-4 hover:bg-fill",
              !line && selected && "bg-fill-strong",
              line && (selected ? "text-foreground" : "text-muted-foreground hover:text-foreground")
            )}
          >
            {line ? (
              item.label
            ) : (
              <>
                {item.annotation && <Label tone={selected ? "default" : "muted"}>{item.annotation}</Label>}
                <span
                  className={cn(
                    "font-sans text-sm font-semibold",
                    selected ? "text-foreground" : "text-muted-foreground"
                  )}
                >
                  {item.label}
                </span>
              </>
            )}
          </button>
        );
      })}
      {line && (
        <span
          aria-hidden="true"
          style={marker.style}
          className={cn(
            "pointer-events-none absolute -bottom-px left-0 h-px w-px origin-left bg-foreground",
            marker.ready && "transition-transform duration-ui ease-out motion-reduce:transition-none"
          )}
        />
      )}
    </div>
  );
}

/**
 * One view under `Tabs`. It enters from the side its tab is on (`direction`
 * from `useDirection`), with a short fade, and can stay mounted while hidden
 * (`keepMounted`) so a live demo keeps its state.
 */
export function TabPanel({
  active,
  direction,
  keepMounted = false,
  className,
  children,
  ...rest
}: {
  active: boolean;
  direction: Direction;
  keepMounted?: boolean;
  className?: string;
  children: ReactNode;
} & Record<`data-${string}`, string>) {
  const panel = useRef<HTMLDivElement>(null);
  // A panel that mounts already active has just been picked, unless nothing has been picked yet
  const was = useRef(keepMounted ? active : false);

  useLayoutEffect(() => {
    const element = panel.current;
    const entering = active && !was.current;
    was.current = active;
    if (!element || !entering || direction === 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    element.animate(
      [
        { opacity: 0, transform: `translateX(${direction * 8}px)` },
        { opacity: 1, transform: "none" },
      ],
      { duration: 200, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }
    );
  }, [active, direction]);

  if (!active && !keepMounted) return null;
  return (
    // `hidden` as a class too: a display utility in className would otherwise win over the attribute
    <div ref={panel} role="tabpanel" hidden={!active} className={cn(className, !active && "hidden")} {...rest}>
      {children}
    </div>
  );
}
