"use client";

import { useEffect, useState } from "react";
import { Label, SkeletonReveal } from "@/components/ds";

const format = new Intl.NumberFormat("en-US");

/**
 * "Visitors: 12,345" in the footer. The line is there from the start, one label tall, so the
 * number arriving does not make the page 32px longer (which moved everything pinned to its end).
 * If the count is unavailable the line stays empty: a missing token never shows as a broken or
 * zero counter.
 */
export function VisitorCount() {
  // `undefined` while asking; `null` once it is clear there is no count to show
  const [visitors, setVisitors] = useState<number | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/visitors")
      .then((response) => (response.ok ? response.json() : null))
      .then((json) => {
        if (!cancelled) setVisitors(typeof json?.visitors === "number" ? json.visitors : null);
      })
      .catch(() => {
        if (!cancelled) setVisitors(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <SkeletonReveal
      loaded={visitors !== undefined}
      // The label and a count, where they will be
      skeleton={<div className="mx-auto h-4 w-28 bg-fill-strong" />}
    >
      <p className="flex h-4 items-center justify-center gap-2">
        {typeof visitors === "number" && (
          <>
            <Label>Visitors</Label>
            <Label tone="default">{format.format(visitors)}</Label>
          </>
        )}
      </p>
    </SkeletonReveal>
  );
}
