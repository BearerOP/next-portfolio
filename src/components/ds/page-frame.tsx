import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Lotus } from "./lotus";

function Gutter({ side, flower }: { side: "left" | "right"; flower: boolean }) {
  return (
    <div
      // Not hidden from assistive technology as a whole: the flower in it is a button
      data-gutter={side}
      className={cn(
        "relative hidden overflow-hidden bg-grid bg-grid-cell lg:block",
        side === "left" ? "col-start-1" : "col-start-3"
      )}
    >
      {/* Pinned to a corner, so its box holds still while the page's height settles */}
      {flower && <Lotus corner={side === "left" ? "top-left" : "bottom-right"} />}
      {/* The flower waits for a script to say the content is in. No script: it is simply there */}
      {flower && (
        <noscript>
          <style>{`.lotus { opacity: 1 !important; visibility: visible !important; }`}</style>
        </noscript>
      )}
      {/* Hatched strip on the edge that touches the content column */}
      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-y-0 w-4 border-x border-line bg-hatch",
          side === "left" ? "right-0" : "left-0"
        )}
      />
    </div>
  );
}

/**
 * The drawing sheet: a centred content column between two gridded gutters.
 * Used once per page. Pages render their Panels inside it; each Panel's top
 * and bottom rules run on across both gutters (`cross-rules`).
 */
export function PageFrame({
  children,
  lotus = "none",
  width = "column",
}: {
  children: ReactNode;
  /**
   * The flowers in the margins, at most two on a page. `corners` is for the home
   * page alone: one top left, where the page starts, and one bottom right, where it
   * ends. `corner` is the bottom-right one by itself, for a page that is a single
   * notice (404, offline). Every other page keeps its margins empty.
   */
  lotus?: "corners" | "corner" | "none";
  /** @deprecated The leaves are gone and this does nothing. Use `lotus`. */
  petals?: "full" | "few";
  /** `wide` (72rem) for a page that is a gallery, the /craft index; everything else keeps the 48rem column. */
  width?: "column" | "wide";
}) {
  return (
    <div className={cn("grid min-h-screen", width === "wide" ? "grid-cols-frame-wide" : "grid-cols-frame")}>
      <Gutter side="left" flower={lotus === "corners"} />
      {/* Above the gutters, so the cross rules read the same on both sides */}
      <div className="relative z-10 col-start-2 flex min-w-0 flex-col gap-6 px-4 py-8">{children}</div>
      <Gutter side="right" flower={lotus !== "none"} />
    </div>
  );
}
