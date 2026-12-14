"use client";

import { useState } from "react";
import { PEEK_ACCENTS, Peek, PeekGroup, type PeekGroupProps } from "@/components/craft/peek-card";
import { usePeekProfiles } from "@/components/craft-page/peek-card-demo";
import { Button, Tabs } from "@/components/ds";

type Direction = { id: string; label: string; note: string; props: Partial<PeekGroupProps> };

const surfaces = [
  {
    id: "raised",
    label: "Raised",
    note: "The default, lit like the Tactile Button: a light edge along the top inside, a dark one along the bottom, a faint ring and a short drop outside. Point at Email or Resume for the button.",
    props: { surface: "raised" },
  },
  {
    id: "blue",
    label: "Blue",
    note: "The whole card filled with the accent, lighter at the top, with the same inner edges and a ring of its own colour.",
    props: { surface: "accent", accent: PEEK_ACCENTS.blue },
  },
  { id: "green", label: "Green", note: "The green of the reference button.", props: { surface: "accent", accent: PEEK_ACCENTS.green } },
  { id: "violet", label: "Violet", note: "Violet.", props: { surface: "accent", accent: PEEK_ACCENTS.violet } },
  { id: "orange", label: "Orange", note: "Orange.", props: { surface: "accent", accent: PEEK_ACCENTS.orange } },
  { id: "rose", label: "Rose", note: "Rose.", props: { surface: "accent", accent: PEEK_ACCENTS.rose } },
  { id: "black", label: "Black", note: "Near black, with a white button.", props: { surface: "accent", accent: PEEK_ACCENTS.black } },
  { id: "white", label: "White", note: "White, with dark text and a dark button: the text colour follows the fill.", props: { surface: "accent", accent: PEEK_ACCENTS.white } },
] as const satisfies readonly Direction[];

const entrances = [
  {
    id: "direction",
    label: "Direction",
    note: "The card slides in from the side the pointer came from, and leaves the way the pointer went.",
    props: { entrance: "direction" },
  },
  {
    id: "grow",
    label: "Grow",
    note: "The default: grown out of the link from a small start, with a little overshoot at the end.",
    props: { entrance: "grow" },
  },
  {
    id: "flip",
    label: "Fold",
    note: "Folded flat against the link, then let down like a sign on a hinge.",
    props: { entrance: "flip" },
  },
  {
    id: "fade",
    label: "Fade",
    note: "No movement at all: it comes into focus in place. The quietest of the four.",
    props: { entrance: "fade" },
  },
] as const satisfies readonly Direction[];

const positions = [
  {
    id: "top",
    label: "Above",
    note: "Over the middle of the link, and under it only when there is no room above.",
    props: { side: "top", align: "center" },
  },
  {
    id: "auto",
    label: "Most room",
    note: "Whichever side of the link has more of the window left. Scroll the row near the top or the bottom to see it change.",
    props: { side: "auto", align: "center" },
  },
  {
    id: "away",
    label: "Away from the pointer",
    note: "Come down onto a link and the card opens under it; come up to it and the card opens above, so the pointer never crosses the card.",
    props: { side: "away", align: "center" },
  },
  {
    id: "start",
    label: "Flush left",
    note: "The card's left edge lines up with the link's, as a menu would.",
    props: { align: "start" },
  },
  {
    id: "pointer",
    label: "Follows the pointer",
    note: "The default: the card opens over the pointer and trails it along the link, swinging as it goes.",
    props: { align: "pointer" },
  },
] as const satisfies readonly Direction[];

const wobbles = [
  { id: "none", label: "None", note: "The card slides between links and stays upright.", props: { wobble: "none" } },
  { id: "soft", label: "Soft", note: "A small turn that is over almost at once.", props: { wobble: "soft" } },
  {
    id: "swing",
    label: "Swing",
    note: "The default: the card turns about its link when it arrives, moves or is brushed, and settles in a beat or two.",
    props: { wobble: "swing" },
  },
  {
    id: "loose",
    label: "Loose",
    note: "A slack hinge: it swings wide and takes a while to come to rest.",
    props: { wobble: "loose" },
  },
  {
    id: "jelly",
    label: "Jelly",
    note: "It leans instead of turning: the edge on the link stays level and the rest of the card shears after the pointer.",
    props: { wobble: "jelly" },
  },
] as const satisfies readonly Direction[];

/** One row of links under a set of tabs; the links are spread out so the cards meet the edges. */
function Bench<Id extends string>({
  label,
  directions,
  first,
}: {
  label: string;
  directions: readonly (Direction & { id: Id })[];
  first: Id;
}) {
  const [id, setId] = useState<Id>(first);
  const direction = directions.find((one) => one.id === id) ?? directions[0];
  const profiles = usePeekProfiles();

  return (
    <>
      <Tabs aria-label={label} items={directions} value={id} onChange={setId} />
      <p className="border-b border-line p-4 text-sm leading-relaxed text-muted-foreground">{direction.note}</p>
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-16 font-mono">
        {/* Keyed, so a card left open by one direction is not carried into the next */}
        <PeekGroup key={direction.id} cardClassName="peek-sheet" {...direction.props}>
          {profiles.map(({ name, href, icon: Icon, card }) => (
            <Peek key={name} card={card}>
              <Button href={href} icon={<Icon className="size-4" />}>
                {name}
              </Button>
            </Peek>
          ))}
        </PeekGroup>
      </div>
    </>
  );
}

export const Surfaces = () => <Bench label="Surface" directions={surfaces} first="raised" />;
export const Entrances = () => <Bench label="Entrance" directions={entrances} first="grow" />;
export const Positions = () => <Bench label="Position" directions={positions} first="pointer" />;
export const Wobbles = () => <Bench label="Wobble" directions={wobbles} first="swing" />;
