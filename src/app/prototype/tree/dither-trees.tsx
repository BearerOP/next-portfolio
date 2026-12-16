"use client";

import { Wind } from "lucide-react";
import { useRef, useState } from "react";
import { DitherBlossom, type DitherBlossomHandle, type DitherBlossomOptions } from "@/components/craft/dither-blossom";
import { Button, Tabs } from "@/components/ds";

const trees = [
  {
    id: "drawn",
    label: "As drawn",
    note: "The new drawing as it came: 228 by 179 pixels on flat paper, someone sitting under the tree. The crown is thirty-five swept ellipses shaded through nine pinks by noise and a Bayer matrix, lit from the upper right.",
    props: { artWidth: 228, trees: [{ at: 0.4 }] },
  },
  {
    id: "wide",
    label: "Across the sheet",
    note: "The same tree with the meadow carried to both edges, under a sky dithered from blue down to pink. This is the footer shape: the tree stands off-centre and leaves the sky for words.",
    props: { palette: "day", trees: [{ at: 0.72 }] },
  },
  {
    id: "pair",
    label: "A pair",
    note: "An old tree and a young one. The second is mirrored, smaller, and its boughs are moved about, so it has an outline of its own. Each drops its own petals and keeps its own fallen ones.",
    props: { palette: "day", trees: [{ at: 0.36, scale: 1.25 }, { at: 0.8, flip: true, scale: 0.72 }], character: false, petals: 24, pixelSize: 2, height: 208 },
  },
  {
    id: "dusk",
    label: "Dusk, wind reversed",
    note: "Every colour moved towards the evening: the pinks warmed, the meadow cooled. The wind blows hard to the left, with more petals in it.",
    props: { palette: "dusk", trees: [{ at: 0.3, flip: true }], wind: -1.4, petals: 60 },
  },
  {
    id: "night",
    label: "Night",
    note: "After the reference: one large tree with smaller ones around it, one running off the edge, under a moon and stars, with flowers still showing in the dark grass. The same ramp, pulled towards lilac.",
    props: { palette: "night", trees: [{ at: 0.4, scale: 1.45 }, { at: 0.13, scale: 0.58, flip: true }, { at: 0.8, scale: 0.85, flip: true }, { at: 1, scale: 0.68 }], wind: 0.35, petals: 10, character: false, pixelSize: 2, height: 236 },
  },
  {
    id: "grove",
    label: "Grove",
    note: "Three across at dusk, each its own size and outline. The closest this drawing comes to our Grove layout.",
    props: { palette: "dusk", trees: [{ at: 0.18, scale: 0.8 }, { at: 0.52, flip: true, scale: 1.2 }, { at: 0.87, scale: 0.66 }], character: false, petals: 16, pixelSize: 2, height: 205 },
  },
] as const satisfies readonly { id: string; label: string; note: string; props: DitherBlossomOptions }[];

/** The dithered tree in a few settings. Sweep the pointer across one to push the air. */
export function DitherTrees() {
  const [id, setId] = useState<(typeof trees)[number]["id"]>("drawn");
  const tree = trees.find((one) => one.id === id) ?? trees[0];
  const scene = useRef<DitherBlossomHandle>(null);
  const left = "wind" in tree.props && tree.props.wind < 0;

  return (
    <>
      <Tabs aria-label="Dithered tree" items={trees} value={id} onChange={setId} />
      <div className="flex items-start justify-between gap-4 border-b border-line p-4">
        <p className="text-sm leading-relaxed text-muted-foreground">{tree.note}</p>
        <Button size="sm" variant="secondary" icon={<Wind className="size-4" />} onClick={() => scene.current?.gust(left ? -1 : 1)}>
          Gust
        </Button>
      </div>
      {/* Keyed, so each direction starts its own scene */}
      <DitherBlossom key={tree.id} ref={scene} {...tree.props} />
    </>
  );
}
