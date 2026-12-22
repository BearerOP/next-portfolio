"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { whenContentIsIn } from "./draw-queue";
import { lotusTints } from "./tokens";

// The flower of the home page's link preview (`public/images/ankit-lotus-sage-green.png`), whole:
// 440px square on a transparent ground, its seed pod exactly in the middle, so it turns about its
// own centre. The page's edge crops it, never the file.
const FLOWER = { src: "/images/lotus.png", size: 440 } as const;

export interface LotusProps {
  /** The corner of the sheet the flower grows in from. Its parent must be `relative` and clip (`overflow-hidden`). */
  corner: "top-left" | "bottom-right";
  /** Layout only. The corner, the size and the motion are set by `corner`. */
  className?: string;
}

/**
 * The lotus of the link previews, in a corner of the sheet: the one soft, coloured thing on the
 * page. `PageFrame` places it.
 *
 * It comes last. The box is in its corner from the start and empty; the flower fades into it once
 * the content on screen is in (`whenContentIsIn`: the splash, the panels' entrances and any drawing
 * on screen are over) and its own picture has arrived. Until then it cannot be seen, pressed or
 * tabbed to.
 *
 * It turns very slowly, one turn in two minutes (a CSS animation on the wrapper, so nothing runs
 * in script). A press moves the petals to the next colour and does nothing else: the new colour
 * fades in over the old one, and the yellow pod keeps its own.
 *
 * The box is a square pinned to its corner with the pod where the corner's flower has always been,
 * so most of the flower hangs outside the margin and the margin's `overflow-hidden` cuts it at the
 * page's edge. It is above everything the frame draws there (the margin's grid and hatched strip,
 * and the rules a panel runs across the margin: the content column is `z-10`, this is `z-20`) and
 * under the navbar (`z-40`). Sizes, places and the slow turn are in `globals.css` (`.lotus`).
 */
export function Lotus({ corner, className }: LotusProps) {
  // The petals, one picture per colour still on screen: a press puts the next colour on top and
  // fades it in, and the ones under it go once it has arrived. So fast presses never jump or queue,
  // and the colour showing at the end is always the last one asked for.
  const [layers, setLayers] = useState([{ id: 0, tint: 0 }]);
  // After the content, and never as an empty box that fills in late
  const [contentIn, setContentIn] = useState(false);
  const [pictureIn, setPictureIn] = useState(false);
  useEffect(() => whenContentIsIn(() => setContentIn(true)), []);

  const press = () =>
    setLayers((current) => {
      const top = current[current.length - 1];
      return [...current, { id: top.id + 1, tint: (top.tint + 1) % lotusTints.length }];
    });

  const picture = {
    src: FLOWER.src,
    width: FLOWER.size,
    height: FLOWER.size,
    draggable: false,
    sizes: "(min-width: 1280px) 224px, 144px",
    // The top-left one is on screen as the page opens: fetched with the page (not ahead of its
    // content, so no `priority`) to be here when its turn comes. The other is at the page's end
    loading: corner === "top-left" ? "eager" : "lazy",
  } as const;

  return (
    // ds-lint-disable-next-line raw-html -- the flower is the control: Button is a ruled rectangle with a label
    <button
      type="button"
      aria-label="Change the lotus colour"
      // Read by the back-to-top button, which rides up on the flower at the page's end instead of covering it
      data-lotus={corner}
      data-arrived={contentIn && pictureIn ? "" : undefined}
      onClick={press}
      className={cn(
        "lotus select-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className
      )}
    >
      <span className="lotus-drift">
        {layers.map((layer, index) => {
          const tint = lotusTints[layer.tint];
          return (
            <Image
              key={layer.id}
              {...picture}
              alt=""
              style={tint.hue ? { filter: `hue-rotate(${tint.hue}deg) saturate(${tint.saturate})` } : undefined}
              className={cn("lotus-petals", layer.id > 0 && "lotus-petals-in")}
              // Arrived: everything under it is covered, so it goes
              onAnimationEnd={index > 0 ? () => setLayers((current) => current.slice(current.findIndex((l) => l.id === layer.id))) : undefined}
            />
          );
        })}
        {/* The pod and its stamens, in their own yellow whatever the petals are doing */}
        <Image {...picture} alt="" className="lotus-petals lotus-pod" onLoad={() => setPictureIn(true)} />
      </span>
    </button>
  );
}
