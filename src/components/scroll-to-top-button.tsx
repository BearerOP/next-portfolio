"use client";

import { ChevronUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ds";
import { cn } from "@/lib/utils";

/** The flower `PageFrame` puts in the bottom-right corner of a page's end, which is this button's corner too. */
const FLOWER = "[data-gutter] > [data-lotus='bottom-right']";

export const ScrollToTopButton = () => {
  const [visible, setVisible] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 500);
      // At the end of a page with a flower in this corner, the button rides up on the flower instead of
      // sitting on it: lifted by exactly as much of the flower as is on screen, so it moves with the page
      // (never by itself) and comes to rest just above it. Written to the element, not to state: it
      // changes on every frame of the last stretch of a scroll.
      const flower = document.querySelector(FLOWER)?.getBoundingClientRect();
      // No box: the gutters are hidden (below `lg`) and so is the flower
      const lift = flower && flower.width > 0 ? Math.max(0, window.innerHeight - flower.top) : 0;
      if (box.current) box.current.style.transform = lift > 0 ? `translateY(${-lift}px)` : "";
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div
      ref={box}
      aria-hidden={!visible}
      className={cn(
        "fixed bottom-4 right-4 z-40 transition-opacity duration-ui ease-out",
        visible ? "opacity-100" : "pointer-events-none opacity-0"
      )}
    >
      <Button
        aria-label="Scroll to top"
        disabled={!visible}
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        icon={<ChevronUp className="size-4" />}
      />
    </div>
  );
};
