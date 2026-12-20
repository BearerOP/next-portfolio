"use client";

import { ArrowUpRight, Pause, Play } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { Button } from "@/components/ds";
import { cn } from "@/lib/utils";
import {
  BlossomFooterPreview,
  DitherFooterPreview,
  MemoryBoardPreview,
  UsageMeterPreview,
} from "./figures";



// The live tiles load apart from the index, each once its tile comes near the screen
const blank = () => <div className="size-full bg-hatch" />;
const tile = <Name extends string>(name: Name) =>
  dynamic(() => import("./bento-tiles").then((m) => m[name as keyof typeof m] as ComponentType), { ssr: false, loading: blank });
const FolderTile = tile("FolderTile");
const GraphLightTile = tile("GraphLightTile");
const SoftIconsTile = tile("SoftIconsTile");
const TactileTile = tile("TactileTile");
const PeekTile = tile("PeekTile");
const ToastTile = tile("ToastTile");
const DiaFooterTile = tile("DiaFooterTile");
const AgentTrailTile = tile("AgentTrailTile");
const DiaTextDemo = dynamic(() => import("./dia-text-demo").then((m) => m.DiaTextDemo), { ssr: false, loading: blank });
const CometTextDemo = dynamic(() => import("./comet-text-demo").then((m) => m.CometTextDemo), { ssr: false, loading: blank });
const FeatureCardGrid = dynamic(() => import("./feature-cards-demo").then((m) => m.FeatureCardGrid), {
  ssr: false,
  loading: blank,
});
/** One scene, inspector and all: two would each be too small to read in a tile. */
const FeatureCardTile = () => <FeatureCardGrid count={1} />;

/**
 * Lays a component out at the width it was designed for and scales it to its
 * tile, so it reads as itself rather than squeezed. `contain` shows all of it
 * (never larger than life); `cover` fills the tile and crops, for scenes.
 * Scaled with a transform, so it stays live: pointer, keyboard and canvases
 * all work as on its own page.
 */
function Fit({ width, mode = "contain", children }: { width: number; mode?: "contain" | "cover"; children: ReactNode }) {
  const contain = mode === "contain";
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number | null>(null);

  useLayoutEffect(() => {
    const box = outer.current;
    const content = inner.current;
    if (!box || !content) return;
    const measure = () => {
      const w = box.clientWidth / width;
      const h = content.offsetHeight ? box.clientHeight / content.offsetHeight : w;
      setScale(mode === "cover" ? Math.max(w, h) : Math.min(1, w, h));
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(box);
    watch.observe(content);
    return () => watch.disconnect();
  }, [width, mode]);

  return (
    // Contained, it keeps clear of the tile's edges and of the name in its corner
    <div className={cn("size-full overflow-hidden", contain && "px-6 pb-6 pt-12")}>
     <div ref={outer} className="relative size-full">
      <div
        ref={inner}
        // A transform, so whatever the component pins to the screen (toasts) stays in its tile
        style={{
          width,
          transform: `translate(-50%, -50%) scale(${scale ?? 1})`,
          visibility: scale === null ? "hidden" : undefined,
        }}
        className="absolute left-1/2 top-1/2 origin-center"
      >
        {children}
      </div>
     </div>
    </div>
  );
}

/** A craft with no live version on the site: its recording, with the site's pause control. */
function TileVideo({ src, label }: { src: string; label: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(true);
  return (
    <div className="relative size-full overflow-hidden bg-fill-strong">
      <video
        ref={video}
        src={src}
        autoPlay
        loop
        muted
        playsInline
        preload="metadata"
        aria-label={label}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="absolute inset-0 size-full object-cover"
      />
      <div className="absolute bottom-3 right-3 z-20">
        <Button
          size="sm"
          onClick={() => {
            const element = video.current;
            if (!element) return;
            if (element.paused) void element.play();
            else element.pause();
          }}
          aria-label={playing ? `Pause ${label}` : `Play ${label}`}
          icon={playing ? <Pause className="size-4" /> : <Play className="size-4" />}
        />
      </div>
    </div>
  );
}

export type BentoSize = "1x1" | "2x2" | "3x2";

export interface BentoTile {
  size: BentoSize;
  /** The live component. Drawn for its tile, it fills it as it is; give `fit` to scale one laid out wider. */
  live?: ComponentType;
  /** Lay it out at `width` px and scale it to the tile: `contain` shows all of it, `cover` fills and crops (a scene). */
  fit?: { width: number; mode?: "contain" | "cover" };
  /** A recording, for a craft that does not run on the site. */
  video?: string;
}

/**
 * Each craft, live, in the order the grid packs them: every 2x2 beside two
 * 1x1s, and the footers on rows of their own. A craft missing here is left
 * out of the bento (Family Style Modal, Origin Aware Cards and Package My
 * Work: each needs more room than a tile). Only App Icon Switcher plays a
 * recording: it is an iOS app. The small tiles are drawn for their size in
 * bento-tiles.tsx rather than scaled down.
 */
export const bentoTiles: Record<string, BentoTile> = {
  "graph-light": { size: "3x2", live: GraphLightTile },
  "memory-board": { size: "2x2", live: MemoryBoardPreview, fit: { width: 760 } },
  "agent-trail": { size: "1x1", live: AgentTrailTile, fit: { width: 330 } },
  folder: { size: "1x1", live: FolderTile },
  "soft-icons": { size: "1x1", live: SoftIconsTile },
  "feature-cards": { size: "2x2", live: FeatureCardTile, fit: { width: 820 } },
  "tactile-button": { size: "1x1", live: TactileTile },
  "blossom-footer": { size: "3x2", live: BlossomFooterPreview, fit: { width: 1152, mode: "cover" } },
  "app-icon-switcher": { size: "2x2", video: "/videos/demo/app-icon-switcher-13s.mp4" },
  "peek-card": { size: "1x1", live: PeekTile },
  "toast-notification": { size: "1x1", live: ToastTile },
  "dia-footer": { size: "3x2", live: DiaFooterTile },
  "usage-meter": { size: "2x2", live: UsageMeterPreview, fit: { width: 760 } },
  "dia-text": { size: "1x1", live: DiaTextDemo, fit: { width: 560 } },
  "comet-text": { size: "1x1", live: CometTextDemo, fit: { width: 520 } },
  "dither-footer": { size: "3x2", live: DitherFooterPreview, fit: { width: 1152, mode: "cover" } },
};

/** Grid spans per size: one column on a phone, two from `md`, three from `lg`. On a phone every tile is one row. */
export const bentoSpan: Record<BentoSize, string> = {
  "1x1": "row-span-1",
  "2x2": "row-span-1 md:col-span-2 md:row-span-2",
  "3x2": "row-span-1 md:col-span-2 md:row-span-2 lg:col-span-3",
};

/** Mounts its tile once it comes near the screen, so a page of live demos does not start them all at once. */
function WhenNear({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || near) return;
    const watch = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: "400px 0px" });
    watch.observe(element);
    return () => watch.disconnect();
  }, [near]);

  return (
    <div ref={ref} className="size-full">
      {near ? children : <div className="size-full bg-hatch" />}
    </div>
  );
}

/**
 * The crafts as a bento: every tile the craft itself, live and usable, at the
 * size it reads best, packed densely so the grid has no holes.
 *
 * A tile is for playing with, so it is not one big link (a press inside a demo
 * would leave the page). Its name, in the top-left corner, is the way in:
 * always shown, with an arrow, and lit along with its tile on hover.
 */
export function BentoShowcase({ crafts }: { crafts: readonly { id: string; name: string; isNew?: boolean }[] }) {
  const byId = new Map(crafts.map((craft) => [craft.id, craft]));
  const tiles = Object.entries(bentoTiles).filter(([id]) => byId.has(id));

  return (
    // The grid's own right and bottom rules double the panel edge; pull them under it
    <ul className="-mb-px -mr-px grid grid-flow-row-dense auto-rows-bento md:grid-cols-2 lg:grid-cols-3">
      {tiles.map(([id, tile]) => {
        const craft = byId.get(id)!;
        const Live = tile.live;
        return (
          <li
            key={id}
            className={cn("group/tile relative overflow-hidden border-b border-r border-line bg-hatch", bentoSpan[tile.size])}
          >
            <WhenNear>
              {Live && tile.fit ? (
                <Fit width={tile.fit.width} mode={tile.fit.mode}>
                  <Live />
                </Fit>
              ) : Live ? (
                <Live />
              ) : tile.video ? (
                <TileVideo src={tile.video} label={`${craft.name} demo`} />
              ) : null}
            </WhenNear>
            <Link
              href={`/craft/${id}`}
              className={cn(
                "absolute left-3 top-3 z-20 flex items-center gap-2 border border-line bg-background py-1 pl-2 pr-1.5 font-mono text-label uppercase tracking-wider",
                "text-muted-foreground transition-[color,border-color] duration-ui ease-out",
                "hover:border-line-strong hover:text-foreground group-hover/tile:text-foreground",
                "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              )}
            >
              {craft.name}
              {craft.isNew && <span aria-label="new" role="img" className="size-1.5 rounded-full bg-highlight" />}
              <ArrowUpRight
                aria-hidden="true"
                className="size-3.5 transition-transform duration-ui ease-out group-hover/tile:-translate-y-px group-hover/tile:translate-x-px motion-reduce:transition-none"
              />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
