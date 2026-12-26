"use client";

import { EmptyState } from "@/components/craft/empty-state";
import { mainPages, useTour } from "./empty-state-demo";

/** The Empty State figure on the home page: four empty pages, their drawings playing in turn until one is pointed at. */
export function EmptyStatePreview() {
  const { at, stop } = useTour(mainPages.length);
  return (
    <div className="bg-hatch p-4 sm:p-10" onPointerEnter={stop}>
      <ul className="grid grid-cols-2 gap-px border border-line-strong bg-fill-solid">
        {mainPages.map(({ drawing, title, text }, index) => (
          <li key={drawing} className="bg-background p-4 font-sans text-foreground sm:p-8">
            <EmptyState drawing={drawing} title={title} as="p" active={at === index} className="empty-sheet">
              {/* Half a phone is too narrow for the sentence */}
              <span className="hidden sm:inline">{text}</span>
            </EmptyState>
          </li>
        ))}
      </ul>
    </div>
  );
}
