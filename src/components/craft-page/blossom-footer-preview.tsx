"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { BlossomFooter } from "@/components/craft/blossom-footer";
import { BLOSSOM_DEFAULTS } from "./blossom-footer-demo";

// On a phone the stage is shorter than the footer's own 400px
const short = { "--bf-height": "300px" } as CSSProperties & Record<`--bf-${string}`, string>;

/**
 * The Blossom Footer's figure on the home page: the real component, live.
 * The bough is a wide picture; on a narrow stage only its trunk was left in
 * frame, so there it becomes one whole tree in the middle.
 */
export function BlossomFooterPreview() {
  const box = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = useState(false);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const watch = new ResizeObserver(() => setNarrow(element.clientWidth < 520));
    watch.observe(element);
    return () => watch.disconnect();
  }, []);

  return (
    <div ref={box} className="font-sans">
      {narrow ? (
        <BlossomFooter {...BLOSSOM_DEFAULTS} layout="grove" trees={1} positions={[0.5]} style={short} />
      ) : (
        <BlossomFooter {...BLOSSOM_DEFAULTS} positions={BLOSSOM_DEFAULTS.positions ?? undefined} />
      )}
    </div>
  );
}
