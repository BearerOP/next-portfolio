"use client";

import { useState } from "react";
import { SOFT_ICONS, SoftIconSwap, SoftIconToggle, type SoftIconName } from "@/components/craft/soft-icons";
import { Button, Label, Segmented } from "@/components/ds";

const sizes = [
  { value: "20", label: "Small" },
  { value: "28", label: "Medium" },
  { value: "40", label: "Large" },
] as const;
const weights = [
  { value: "1.8", label: "Light" },
  { value: "2.2", label: "Regular" },
  { value: "2.7", label: "Bold" },
] as const;

export type Change = "morph" | "swap";
/** How an icon gets to its alternate: its lines move, or the alternate comes in over it. */
export const changes = [
  { value: "morph", label: "Morph" },
  { value: "swap", label: "Swap" },
] as const;

type Shown = Record<SoftIconName, boolean>;
const all = (alt: boolean) => Object.fromEntries(SOFT_ICONS.map(({ name }) => [name, alt])) as Shown;

/** The twelve icons, each a button that turns it into its alternate, with its name under it. */
export function SoftIconGrid({
  size = 28,
  weight = 2.2,
  change,
  shown,
  onChange,
}: {
  size?: number;
  weight?: number;
  change?: Change;
  shown: Shown;
  onChange: (shown: Shown) => void;
}) {
  return (
    <ul className="grid w-full grid-cols-3 sm:grid-cols-4">
      {SOFT_ICONS.map(({ name, names }) => (
        <li key={name} className="flex flex-col items-center gap-2 px-2 py-4 text-foreground">
          <SoftIconToggle name={name} size={size} weight={weight} change={change} alt={shown[name]} onChange={(alt) => onChange({ ...shown, [name]: alt })} />
          {/* Two lines of room, so a long name does not push the row down */}
          <span className="flex h-8 items-start text-center">
            <Label>{names[shown[name] ? 1 : 0]}</Label>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Click any icon to turn it into its alternate; the settings apply to all twelve. */
export function SoftIconsDemo() {
  const [shown, setShown] = useState(() => all(false));
  const [size, setSize] = useState<(typeof sizes)[number]["value"]>("28");
  const [weight, setWeight] = useState<(typeof weights)[number]["value"]>("2.2");
  const [change, setChange] = useState<Change>("morph");
  // One place given a different icon at each press: that is always a swap
  const [dealt, setDealt] = useState(0);
  const any = Object.values(shown).some(Boolean);

  return (
    <div className="grid w-full sm:grid-cols-3">
      <div className="flex min-h-80 items-center justify-center border-b border-line p-4 sm:col-span-2 sm:border-b-0 sm:border-r">
        <SoftIconGrid size={Number(size)} weight={Number(weight)} change={change} shown={shown} onChange={setShown} />
      </div>
      <div className="flex flex-col gap-4 p-4">
        <div className="flex flex-col items-start gap-2">
          <Label>Size</Label>
          <Segmented aria-label="Size" options={sizes} value={size} onChange={setSize} />
        </div>
        <div className="flex flex-col items-start gap-2">
          <Label>Weight</Label>
          <Segmented aria-label="Weight" options={weights} value={weight} onChange={setWeight} />
        </div>
        <div className="flex flex-col items-start gap-2">
          <Label>Change</Label>
          <Segmented aria-label="How an icon changes" options={changes} value={change} onChange={setChange} />
        </div>
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-4">
          <Button
            size="sm"
            icon={<SoftIconSwap name={SOFT_ICONS[dealt % SOFT_ICONS.length].name} size={16} label="" />}
            onClick={() => setDealt((value) => value + 1)}
          >
            Next icon
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setShown(all(!any))}>
            {any ? "Turn all back" : "Turn all"}
          </Button>
        </div>
      </div>
    </div>
  );
}
