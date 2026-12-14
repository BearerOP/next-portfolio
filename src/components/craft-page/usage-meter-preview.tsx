"use client";

import { STORAGE_SAMPLE, UsageMeter } from "@/components/craft/usage-meter";
import { measure, meterStyle } from "./usage-meter-demo";

/** The Usage Meter's figure on the home page: the real component, live, on the hatched stage. */
export function UsageMeterPreview() {
  return (
    <div className="flex justify-center bg-hatch p-4 font-sans sm:p-8">
      <UsageMeter items={STORAGE_SAMPLE} capacity={512} onRescan={measure} style={meterStyle} />
    </div>
  );
}
