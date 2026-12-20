"use client";

import { cn } from "@/lib/utils";
import { useSlidingMarker } from "./slide";

export interface SegmentedOption<Value extends string> {
  value: Value;
  label: string;
}

export interface SegmentedProps<Value extends string> {
  options: readonly SegmentedOption<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  /** Names the setting for assistive tech, e.g. "Number of parts". */
  "aria-label": string;
}

/**
 * Picks one value of a setting from a short, fixed set (2 to 5 options).
 * One fill slides from the option you left to the one you picked, and the
 * labels change colour with it.
 * Use `Tabs` to switch between views, and `Button` for actions.
 */
export function Segmented<Value extends string>({
  options,
  value,
  onChange,
  ...rest
}: SegmentedProps<Value>) {
  const marker = useSlidingMarker(value);

  return (
    <div
      ref={marker.row}
      role="radiogroup"
      aria-label={rest["aria-label"]}
      className="relative isolate inline-flex w-fit max-w-full border border-line-strong"
    >
      <span
        aria-hidden="true"
        style={marker.style}
        className={cn(
          "pointer-events-none absolute inset-y-0 left-0 -z-10 w-px origin-left bg-foreground",
          marker.ready && "transition-transform duration-ui ease-out motion-reduce:transition-none"
        )}
      />
      {options.map((option) => {
        const selected = option.value === value;
        return (
          // ds-lint-disable-next-line raw-html -- Segmented owns its own joined cells; Button is a free-standing control
          <button
            key={option.value}
            ref={marker.register(option.value)}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            data-hover-sound=""
            data-sound="select"
            className={cn(
              "h-8 select-none border-r border-line-strong px-3 font-mono text-label uppercase last:border-r-0",
              "transition-[background-color,color] duration-ui ease-out",
              "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring",
              selected ? "text-background" : "text-muted-foreground hover:bg-fill-strong hover:text-foreground"
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
