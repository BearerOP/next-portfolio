import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type BentoSize = "1x1" | "1x2" | "2x2" | "3x1" | "3x2";

/**
 * Which crafts are in the bento, how big each tile is, and the order the grid packs them in:
 * every 2x2 beside two 1x1s or a 1x2, and the footers, the prize cards and the empty states on
 * rows of their own. A craft missing here is left out (Family Style Modal, Origin Aware Cards and
 * Package My Work: each needs more room than a tile; and Seek Preview, by choice). What runs inside
 * each tile is in bento.tsx (`bentoTiles`), which must name the same crafts.
 */
export const bentoSizes = {
  "subscription-calendar": "2x2",
  "line-laptop": "1x2",
  "card-spread": "2x2",
  mailbox: "1x2",
  "prize-card": "3x2",
  "graph-light": "2x2",
  "soft-reader": "1x2",
  "empty-state": "3x1",
  "memory-board": "2x2",
  "agent-trail": "1x1",
  folder: "1x1",
  "soft-icons": "1x1",
  "feature-cards": "2x2",
  "tactile-button": "1x1",
  "blossom-footer": "3x2",
  "app-icon-switcher": "2x2",
  "peek-card": "1x1",
  "toast-notification": "1x1",
  "dia-footer": "3x2",
  "usage-meter": "2x2",
  "dia-text": "1x1",
  "comet-text": "1x1",
  "dither-footer": "3x2",
} as const satisfies Record<string, BentoSize>;

export type BentoId = keyof typeof bentoSizes;

/** Grid spans per size: one column on a phone, two from `md`, three from `lg`. On a phone every tile is one row, but for Subscription Calendar, Line Laptop, Mailbox and Prize Card, which take two (below). */
export const bentoSpan: Record<BentoSize, string> = {
  "1x1": "row-span-1",
  "1x2": "row-span-2",
  "2x2": "row-span-1 md:col-span-2 md:row-span-2",
  "3x1": "row-span-1 md:col-span-2 lg:col-span-3",
  "3x2": "row-span-1 md:col-span-2 md:row-span-2 lg:col-span-3",
};

/**
 * The bento without what runs in it: the grid, every tile at its size, and each craft's name.
 * It imports none of the crafts, so it is in the server's HTML and the page has its full height
 * from the first paint; the live components (`BentoLive` in bento.tsx, a chunk of its own) then
 * fill tiles that are already there. Loaded with them instead, the whole grid arrived late and
 * pushed the footer down by some 2,700px.
 *
 * A tile is for playing with, so it is not one big link (a press inside a demo would leave the
 * page). Its name, in the top-left corner, is the way in: always shown, with an arrow, and lit
 * along with its tile on hover.
 */
export function BentoFrame({
  crafts,
  children,
}: {
  crafts: readonly { id: string; name: string; isNew?: boolean }[];
  /** What goes in a tile. An empty tile shows the sheet's hatching. */
  children: (id: BentoId, name: string) => ReactNode;
}) {
  const byId = new Map(crafts.map((craft) => [craft.id, craft]));
  const tiles = (Object.keys(bentoSizes) as BentoId[]).filter((id) => byId.has(id));

  return (
    // The grid's own right and bottom rules double the panel edge; pull them under it
    <ul className="-mb-px -mr-px grid grid-flow-row-dense auto-rows-bento md:grid-cols-2 lg:grid-cols-3">
      {tiles.map((id) => {
        const craft = byId.get(id)!;
        return (
          <li
            key={id}
            data-craft-item={id}
            className={cn("group/tile relative overflow-hidden border-b border-r border-line bg-hatch", bentoSpan[bentoSizes[id]], (id === "prize-card" || id === "subscription-calendar") && "row-span-2")}
          >
            {children(id, craft.name)}
            <Link
              href={`/craft/${id}`}
              data-craft-name=""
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
