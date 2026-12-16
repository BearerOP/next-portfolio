"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { motionTokens } from "./tokens";

export interface MenuItem {
  label: string;
  /** 16px icon shown before the label. */
  icon?: ReactNode;
  /** A link: opens in a new tab. Give this or `onSelect`. */
  href?: string;
  /** An action. The menu closes first. */
  onSelect?: () => void;
}

export interface MenuProps {
  /** Names the trigger for assistive tech, e.g. "Share this quote". */
  label: string;
  /** The trigger's icon. */
  icon: ReactNode;
  /** Visible trigger text. Leave out for an icon-only trigger. */
  children?: string;
  items: readonly MenuItem[];
  /** Which side of the trigger the menu opens on. */
  side?: "top" | "bottom";
  /** Which edge of the trigger it lines up with. */
  align?: "start" | "end";
  size?: "sm" | "md";
  variant?: "secondary" | "ghost";
}

const placement = {
  top: { start: "bottom-full left-0 mb-2 origin-bottom-left", end: "bottom-full right-0 mb-2 origin-bottom-right" },
  bottom: { start: "top-full left-0 mt-2 origin-top-left", end: "top-full right-0 mt-2 origin-top-right" },
} as const;

const itemClass =
  "flex h-10 w-full items-center gap-3 whitespace-nowrap rounded-xl px-3 text-left font-sans text-sm text-foreground transition-colors duration-press ease-out hover:bg-fill-strong focus-visible:bg-fill-strong focus-visible:outline-none";

/**
 * A button that opens a short list of links and actions (share targets,
 * "open in" destinations). Origin-aware: it grows from the corner nearest its
 * trigger. Arrow keys move through it, Escape closes it and returns focus.
 *
 * Like the command menu it floats above the sheet, so it takes the same
 * rounded shell. For choosing one of a few values use `Segmented`; for
 * navigation use `Button` links.
 */
export function Menu({
  label,
  icon,
  children,
  items,
  side = "bottom",
  align = "end",
  size = "sm",
  variant = "ghost",
}: MenuProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLSpanElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const id = useId();

  // Close on a press anywhere else; focus the first item on opening
  useEffect(() => {
    if (!open) return;
    list.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const onPointerDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) root.current?.querySelector<HTMLElement>("button")?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      return close(true);
    }
    if (event.key === "Tab") return setOpen(false);
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const entries = Array.from(list.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    const current = entries.indexOf(document.activeElement as HTMLElement);
    entries[(current + step + entries.length) % entries.length]?.focus();
  };

  return (
    <span ref={root} className="relative inline-flex">
      {children === undefined ? (
        <Button
          size={size}
          variant={variant}
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-label={label}
          icon={icon}
          dataAttributes={{ "data-slot": "menu-trigger" }}
        />
      ) : (
        <Button
          size={size}
          variant={variant}
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-label={label}
          icon={icon}
          dataAttributes={{ "data-slot": "menu-trigger" }}
        >
          {children}
        </Button>
      )}
      <AnimatePresence>
        {open && (
          <motion.div
            ref={list}
            id={id}
            role="menu"
            aria-label={label}
            onKeyDown={onKeyDown}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={motionTokens.popover}
            className={cn(
              "absolute z-50 min-w-52 rounded-2xl border border-line-strong bg-fill-solid p-1",
              placement[side][align]
            )}
          >
            {items.map((item) =>
              item.href ? (
                // ds-lint-disable-next-line raw-html -- a menu row: Button is a ruled rectangle, this is a full-width list item
                <a
                  key={item.label}
                  role="menuitem"
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setOpen(false)}
                  data-hover-sound=""
                  data-slot="menu-item"
                  className={itemClass}
                >
                  <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center text-muted-foreground">
                    {item.icon}
                  </span>
                  {item.label}
                </a>
              ) : (
                // ds-lint-disable-next-line raw-html -- a menu row: Button is a ruled rectangle, this is a full-width list item
                <button
                  key={item.label}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    close(true);
                    item.onSelect?.();
                  }}
                  data-hover-sound=""
                  data-slot="menu-item"
                  className={itemClass}
                >
                  <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center text-muted-foreground">
                    {item.icon}
                  </span>
                  {item.label}
                </button>
              )
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </span>
  );
}
