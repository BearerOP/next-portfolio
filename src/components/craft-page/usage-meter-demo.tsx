"use client";

import { STORAGE_SAMPLE, UsageMeter, type UsageItem } from "@/components/craft/usage-meter";

/** Square, like everything else drawn on the sheet, and in the site's colours, so it follows light and dark. */
export const meterStyle = {
  "--um-radius": "0px",
  "--um-surface": "hsl(var(--background))",
  "--um-ink": "hsl(var(--foreground))",
  "--um-muted": "hsl(var(--muted-foreground))",
  "--um-edge": "var(--line)",
  "--um-dot": "var(--line-strong)",
} as const;

/** A fresh reading: every figure a little off the sample, as a real disk would be. */
export const measure = () =>
  new Promise<UsageItem[]>((resolve) =>
    window.setTimeout(
      () =>
        resolve(
          STORAGE_SAMPLE.map((item) => ({ ...item, value: Math.round(item.value * (0.7 + Math.random() * 0.55) * 10) / 10 }))
        ),
      500
    )
  );

/** The meter on a sample disk. Rescan measures it again; Caches, Developer and Trash can be cleared. */
export function UsageMeterDemo() {
  return <UsageMeter items={STORAGE_SAMPLE} capacity={512} onRescan={measure} style={meterStyle} />;
}
