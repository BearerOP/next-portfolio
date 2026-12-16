"use client";

import { useEffect, useState } from "react";
import { SOFT_ICONS, type SoftIconName } from "@/components/craft/soft-icons";
import { SoftIconGrid } from "./soft-icons-demo";

const none = Object.fromEntries(SOFT_ICONS.map(({ name }) => [name, false])) as Record<SoftIconName, boolean>;

/** The Soft Icons figure on the home page: the real icons, turning one after another until one is clicked. */
export function SoftIconsPreview() {
  const [shown, setShown] = useState(none);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (touched || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let step = 0;
    const timer = window.setInterval(() => {
      const { name } = SOFT_ICONS[step++ % SOFT_ICONS.length];
      setShown((value) => ({ ...value, [name]: !value[name] }));
    }, 700);
    return () => window.clearInterval(timer);
  }, [touched]);

  return (
    <div className="flex justify-center bg-hatch p-4 sm:p-10">
      <div className="w-full max-w-lg border border-line bg-background p-2">
        <SoftIconGrid
          size={32}
          shown={shown}
          onChange={(next) => {
            setTouched(true);
            setShown(next);
          }}
        />
      </div>
    </div>
  );
}
