"use client";

import { Check, ChevronDown } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import type { SegmentedOption } from "./segmented";
import { motionTokens } from "./tokens";

export interface SelectProps<Value extends string> {
  options: readonly SegmentedOption<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  /** Names the setting for assistive tech, e.g. "Light". */
  "aria-label": string;
  /** Which edge of the trigger the list lines up with. */
  align?: "start" | "end";
}

/**
 * Picks one value of a setting from a list too long for `Segmented`, or where
 * the row has no room for every option. The trigger is ruled like Segmented
 * and names the current value; the list grows out of the trigger's corner
 * (origin-aware), opens on the current value with a tick beside it, and goes
 * away quicker than it came. Arrow keys, Home and End move, Enter or Space
 * picks, Escape closes and returns focus. Typing a letter jumps to the
 * option starting with it.
 */
export function Select<Value extends string>({ options, value, onChange, align = "start", ...rest }: SelectProps<Value>) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLSpanElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const id = useId();
  const current = options.find((option) => option.value === value);

  useEffect(() => {
    if (!open) return;
    // Open on the current value, so the eye starts where the choice is
    list.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus();
    const onPointerDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) trigger.current?.focus();
  };

  const pick = (next: Value) => {
    close(true);
    if (next !== value) onChange(next);
  };

  const onTriggerKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
    }
  };

  const onListKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const entries = Array.from(list.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? []);
    const at = entries.indexOf(document.activeElement as HTMLElement);
    const focus = (index: number) => entries[(index + entries.length) % entries.length]?.focus();
    if (event.key === "Escape") {
      event.stopPropagation();
      return close(true);
    }
    if (event.key === "Tab") return setOpen(false);
    const target = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: entries.length - 1 }[event.key];
    if (target !== undefined) {
      event.preventDefault();
      return focus(target);
    }
    if (event.key.length === 1) {
      const letter = event.key.toLowerCase();
      const found = options.findIndex(
        (option, index) => index > at && option.label.toLowerCase().startsWith(letter)
      );
      const wrapped = found >= 0 ? found : options.findIndex((option) => option.label.toLowerCase().startsWith(letter));
      if (wrapped >= 0) focus(wrapped);
    }
  };

  return (
    <span ref={root} className="relative inline-flex">
      {/* ds-lint-disable-next-line raw-html -- a value picker: ruled like Segmented, with the value and a turning chevron */}
      <button
        ref={trigger}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={`${rest["aria-label"]}: ${current?.label ?? value}`}
        onClick={() => setOpen((was) => !was)}
        onKeyDown={onTriggerKey}
        data-hover-sound=""
        data-slot="select-trigger"
        className={cn(
          "flex h-8 select-none items-center gap-2 border border-line-strong pl-3 pr-2 font-mono text-label uppercase",
          "transition-[background-color,color] duration-press ease-out",
          "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
          open ? "bg-fill-strong text-foreground" : "text-foreground hover:bg-fill-strong"
        )}
      >
        {current?.label ?? value}
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "size-3.5 text-muted-foreground transition-transform duration-ui ease-out motion-reduce:transition-none",
            open && "rotate-180"
          )}
        />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            ref={list}
            id={id}
            role="listbox"
            aria-label={rest["aria-label"]}
            onKeyDown={onListKey}
            initial={{ opacity: 0, scale: 0.96, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0, transition: motionTokens.popover }}
            exit={{ opacity: 0, scale: 0.98, y: -2, transition: { duration: 0.1, ease: motionTokens.easeOut } }}
            className={cn(
              "absolute top-full z-50 mt-1 min-w-full rounded-xl border border-line-strong bg-fill-solid p-1",
              align === "start" ? "left-0 origin-top-left" : "right-0 origin-top-right"
            )}
          >
            {options.map((option) => {
              const selected = option.value === value;
              return (
                // ds-lint-disable-next-line raw-html -- a list row: Button is a ruled rectangle, this is a full-width option
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => pick(option.value)}
                  data-hover-sound=""
                  data-sound="select"
                  data-slot="select-item"
                  className={cn(
                    "flex h-8 w-full items-center gap-3 whitespace-nowrap rounded-lg pl-2.5 pr-2 text-left font-mono text-label uppercase",
                    "transition-colors duration-press ease-out hover:bg-fill-strong focus-visible:bg-fill-strong focus-visible:outline-none",
                    selected ? "text-foreground" : "text-muted-foreground hover:text-foreground focus-visible:text-foreground"
                  )}
                >
                  <span className="flex-1">{option.label}</span>
                  <Check aria-hidden="true" className={cn("size-3.5 shrink-0", !selected && "invisible")} />
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </span>
  );
}
