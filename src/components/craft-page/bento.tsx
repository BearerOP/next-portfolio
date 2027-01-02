"use client";

import { Pause, Play } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useLayoutEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { Button, IconSwap } from "@/components/ds";
import { cn } from "@/lib/utils";
import type { BentoId } from "./bento-frame";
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
const SoftReaderTile = tile("SoftReaderTile");
const LineLaptopTile = tile("LineLaptopTile");
const SubscriptionCalendarTile = tile("SubscriptionCalendarTile");
const CardSpreadTile = tile("CardSpreadTile");
const MailboxTile = tile("MailboxTile");
const PrizeCardTile = tile("PrizeCardTile");
const EmptyStateTile = tile("EmptyStateTile");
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
          icon={<IconSwap name={playing ? "pause" : "play"}>{playing ? <Pause className="size-4" /> : <Play className="size-4" />}</IconSwap>}
        />
      </div>
    </div>
  );
}

export interface BentoTile {
  /** The live component. Drawn for its tile, it fills it as it is; give `fit` to scale one laid out wider. */
  live?: ComponentType;
  /** Lay it out at `width` px and scale it to the tile: `contain` shows all of it, `cover` fills and crops (a scene). */
  fit?: { width: number; mode?: "contain" | "cover" };
  /** A recording, for a craft that does not run on the site. */
  video?: string;
}

/**
 * What runs in each tile of the bento. The tiles themselves (which crafts, how big, in what
 * order) are `bentoSizes` in bento-frame.tsx, and this names exactly the same crafts. Only App
 * Icon Switcher plays a recording: it is an iOS app. The small tiles are drawn for their size
 * in bento-tiles.tsx rather than scaled down.
 */
export const bentoTiles: Record<BentoId, BentoTile> = {
  "soft-reader": { live: SoftReaderTile },
  "line-laptop": { live: LineLaptopTile },
  "subscription-calendar": { live: SubscriptionCalendarTile },
  "card-spread": { live: CardSpreadTile },
  mailbox: { live: MailboxTile },
  "prize-card": { live: PrizeCardTile },
  "graph-light": { live: GraphLightTile },
  "empty-state": { live: EmptyStateTile },
  "memory-board": { live: MemoryBoardPreview, fit: { width: 760 } },
  "agent-trail": { live: AgentTrailTile, fit: { width: 330 } },
  folder: { live: FolderTile },
  "soft-icons": { live: SoftIconsTile },
  "feature-cards": { live: FeatureCardTile, fit: { width: 820 } },
  "tactile-button": { live: TactileTile },
  "blossom-footer": { live: BlossomFooterPreview, fit: { width: 1152, mode: "cover" } },
  "app-icon-switcher": { video: "/videos/demo/app-icon-switcher-13s.mp4" },
  "peek-card": { live: PeekTile },
  "toast-notification": { live: ToastTile },
  "dia-footer": { live: DiaFooterTile },
  "usage-meter": { live: UsageMeterPreview, fit: { width: 760 } },
  "dia-text": { live: DiaTextDemo, fit: { width: 560 } },
  "comet-text": { live: CometTextDemo, fit: { width: 520 } },
  "dither-footer": { live: DitherFooterPreview, fit: { width: 1152, mode: "cover" } },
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
 * One tile's craft, live and usable, at the size it reads best. It goes inside a tile of
 * `BentoFrame` (bento-frame.tsx), which is on the page before this file has loaded.
 */
export function BentoLive({ id, name }: { id: BentoId; name: string }) {
  const tile = bentoTiles[id];
  const Live = tile.live;
  return (
    <WhenNear>
      {Live && tile.fit ? (
        <Fit width={tile.fit.width} mode={tile.fit.mode}>
          <Live />
        </Fit>
      ) : Live ? (
        <Live />
      ) : tile.video ? (
        <TileVideo src={tile.video} label={`${name} demo`} />
      ) : null}
    </WhenNear>
  );
}
