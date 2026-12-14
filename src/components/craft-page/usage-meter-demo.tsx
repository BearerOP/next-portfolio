"use client";

import { STORAGE_SAMPLE, UsageMeter, type UsageItem } from "@/components/craft/usage-meter";

/** Square, like everything else drawn on the sheet. */
export const meterStyle = { "--um-radius": "0px" } as const;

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
