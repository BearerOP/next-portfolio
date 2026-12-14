"use client";

import { useState } from "react";
import { BlossomFooter, type BlossomFooterProps } from "@/components/craft/blossom-footer";
import { Tabs } from "@/components/ds";

const trees = [
  {
    id: "one",
    label: "One, spreading",
    note: "The reference: one large tree, a dark trunk that forks low into long limbs, and a wide crown of flat, ragged patches in four pinks, with the limbs showing through. Petals lie under it already.",
    props: { crown: "spreading", trees: 1, positions: [0.5], wind: "calm" },
  },
  {
    id: "pair",
    label: "A pair",
    note: "Two of them, apart enough to keep their own outlines, in a breeze.",
    props: { crown: "spreading", trees: 2, positions: [0.27, 0.73], wind: "breezy" },
  },
  {
    id: "grove",
    label: "Grove",
    note: "Three, smaller, their crowns just meeting. This is what the Grove layout becomes.",
    props: { crown: "spreading", trees: 3, wind: "breezy" },
  },
  {
    id: "heavy",
    label: "Heavy, at dusk",
    note: "One tree in heavy bloom on the hill at dusk, in a hard wind: the fullest crown, and the most petals in the air.",
    props: { crown: "spreading", layout: "hill", trees: 1, bloom: 1.75, palette: "dusk", wind: "gusty", direction: "left", petals: 2 },
  },
] as const satisfies readonly { id: string; label: string; note: string; props: Partial<BlossomFooterProps> }[];

/** The spreading tree in a few settings. */
export function Trees() {
  const [id, setId] = useState<(typeof trees)[number]["id"]>("one");
  const tree = trees.find((one) => one.id === id) ?? trees[0];

  return (
    <>
      <Tabs aria-label="Tree" items={trees} value={id} onChange={setId} />
      <p className="border-b border-line p-4 text-sm leading-relaxed text-muted-foreground">{tree.note}</p>
      <div className="font-sans">
        {/* Keyed, so each direction grows its own scene from the start */}
        <BlossomFooter key={tree.id} {...tree.props} />
      </div>
    </>
  );
}
