"use client";

import { RulerNav } from "./ruler-nav";

export interface CraftSidebarProps {
  items: readonly { id: string; name: string; isNew?: boolean }[];
  selected: string;
  onSelect: (id: string) => void;
}

/**
 * The craft index (the "Index" panel) as a ruler on the left edge of the
 * screen: every craft is a tick, the open one is the long tick, and a blue dot
 * marks a new one. Folded to its ticks until hovered or focused, then the
 * shell grows out of the edge (see `RulerNav`); the list scrolls inside it,
 * kept on the open craft. It opens expanded; the toggle in its header folds it
 * to its ticks (unfolding on hover), remembered from visit to visit.
 *
 * Shown from `xl` up, where the gutter is wide enough; below that the index
 * panel in the column does the job.
 */
export function CraftSidebar({ items, selected, onSelect }: CraftSidebarProps) {
  return (
    <RulerNav
      side="left"
      label="Crafts"
      title="Index"
      currentAs="page"
      scroll
      pinKey="craft-index-pinned"
      pinnedByDefault
      items={items.map((item) => ({
        key: item.id,
        name: item.name,
        isNew: item.isNew,
        current: item.id === selected,
        onSelect: () => onSelect(item.id),
      }))}
    />
  );
}
