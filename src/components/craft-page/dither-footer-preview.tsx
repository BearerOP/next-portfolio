"use client";

import { useEffect, useRef, useState } from "react";
import { DitherFooter } from "@/components/craft/dither-footer";
import { DITHER_BUTTERFLY, DITHER_IMAGE, DITHER_TITLE, sheetStyle } from "./dither-footer-demo";

/**
 * The Dither Footer's figure on the home page: the real component, live.
 * It is mounted only once the figure is near the screen, so the picture
 * and the canvas cost nothing to a visitor who never scrolls that far.
 */
export function DitherFooterPreview() {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        observer.disconnect();
      },
      { rootMargin: "600px 0px" }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    // Held at the footer's own height until it mounts (`figure-dither` in globals.css)
    <div ref={box} className="figure-stage bg-hatch font-sans">
      <div className="figure-dither">
        {near && (
          <DitherFooter title={DITHER_TITLE} image={DITHER_IMAGE} butterfly={DITHER_BUTTERFLY} style={sheetStyle} />
        )}
      </div>
    </div>
  );
}
