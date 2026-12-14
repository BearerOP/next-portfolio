"use client";

import { Check, Copy, RotateCcw, Sprout } from "lucide-react";
import { useState, type ReactNode } from "react";
import {
  BlossomFooter,
  blossomPositions,
  type BlossomBough,
  type BlossomCrown,
  type BlossomLayout,
  type BlossomPalette,
  type BlossomWind,
} from "@/components/craft/blossom-footer";
import { Button, Label, Segmented, Slider } from "@/components/ds";

const layouts = [
  { value: "grove", label: "Grove" },
  { value: "hill", label: "Hill" },
  { value: "bough", label: "Bough" },
] as const;
const crowns = [
  { value: "spreading", label: "Spreading" },
  { value: "round", label: "Round" },
] as const;
const boughs = [
  { value: "trunk", label: "Off a trunk" },
  { value: "limb", label: "Limb alone" },
  { value: "weeping", label: "Weeping" },
] as const;
const palettes = [
  { value: "day", label: "Day" },
  { value: "dusk", label: "Dusk" },
  { value: "night", label: "Night" },
  { value: "ink", label: "Ink" },
] as const;
const winds = [
  { value: "still", label: "Still" },
  { value: "calm", label: "Calm" },
  { value: "breezy", label: "Breezy" },
  { value: "gusty", label: "Gusty" },
] as const;
const directions = [
  { value: "left", label: "Left" },
  { value: "right", label: "Right" },
] as const;

export interface BlossomSettings {
  layout: BlossomLayout;
  crown: BlossomCrown;
  bough: BlossomBough;
  /** How much is in flower, 0.25 to 2. */
  bloom: number;
  palette: BlossomPalette;
  wind: BlossomWind;
  direction: "left" | "right";
  trees: number;
  /** Where each tree stands, 0 to 1; null leaves them where they grow. */
  positions: readonly number[] | null;
  petals: number;
  seed: number;
}

/** What the component does when a prop is left out: "Copy props" writes only what differs from these. */
const OWN: BlossomSettings = {
  layout: "grove",
  crown: "spreading",
  bough: "trunk",
  bloom: 1,
  palette: "day",
  wind: "breezy",
  direction: "right",
  trees: 3,
  positions: null,
  petals: 1,
  seed: 7,
};

/** How this site shows it, here and in the home page's figure: a heavy bough at dusk. */
export const BLOSSOM_DEFAULTS: BlossomSettings = {
  ...OWN,
  layout: "bough",
  bloom: 1.75,
  palette: "dusk",
  direction: "left",
};

/** The props that differ from the defaults, as the JSX a visitor would write. */
function usage(settings: BlossomSettings) {
  const lines: string[] = [];
  for (const key of ["layout", "crown", "bough", "palette", "wind", "direction"] as const)
    if (settings[key] !== OWN[key]) lines.push(`  ${key}="${settings[key]}"`);
  for (const key of ["bloom", "trees", "petals", "seed"] as const)
    if (settings[key] !== OWN[key]) lines.push(`  ${key}={${settings[key]}}`);
  if (settings.positions && settings.layout !== "bough")
    lines.push(`  positions={[${settings.positions.map((place) => Number(place.toFixed(2))).join(", ")}]}`);
  return lines.length ? `<BlossomFooter\n${lines.join("\n")}\n/>` : "<BlossomFooter />";
}

function Field({ label, value, children }: { label: string; value?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 border-b border-line p-4 sm:odd:border-r">
      <div className="flex items-center justify-between gap-2">
        <Label>{label}</Label>
        {value && <Label>{value}</Label>}
      </div>
      <div>{children}</div>
    </div>
  );
}

/**
 * The footer with a studio under it: where the trees stand, the light, the
 * wind and how freely the petals fall are controls, a new seed grows new
 * trees, and the props that produce what is on screen can be copied.
 */
export function BlossomFooterDemo() {
  const [settings, setSettings] = useState(BLOSSOM_DEFAULTS);
  const [copied, setCopied] = useState(false);
  const set = <Key extends keyof BlossomSettings>(key: Key, value: BlossomSettings[Key]) =>
    setSettings((current) => ({ ...current, [key]: value }));
  const changed = (Object.keys(BLOSSOM_DEFAULTS) as (keyof BlossomSettings)[]).some(
    (key) => settings[key] !== BLOSSOM_DEFAULTS[key]
  );

  // Each tree's place: the one it was moved to, or the one it grew in
  const places =
    settings.positions ?? blossomPositions(settings.layout, settings.trees, settings.seed);
  const move = (index: number, place: number) =>
    set("positions", places.map((own, k) => (k === index ? place : own)));

  const copy = async () => {
    await navigator.clipboard.writeText(usage(settings));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="flex w-full flex-col">
      <div className="font-sans">
        {/* The scene alone: the words are whatever a site puts in its own footer */}
        <BlossomFooter {...settings} positions={settings.positions ?? undefined} />
      </div>

      <div className="grid border-t border-line font-mono sm:grid-cols-2">
        <Field label="Layout">
          <Segmented aria-label="Layout" options={layouts} value={settings.layout} onChange={(layout) => setSettings((current) => ({ ...current, layout, positions: null }))} />
        </Field>
        <Field label="Light">
          <Segmented aria-label="Light" options={palettes} value={settings.palette} onChange={(palette) => set("palette", palette)} />
        </Field>
        <Field label="Wind">
          <Segmented aria-label="Wind" options={winds} value={settings.wind} onChange={(wind) => set("wind", wind)} />
        </Field>
        <Field label="Blows to the">
          <Segmented
            aria-label="Wind direction"
            options={directions}
            value={settings.direction}
            onChange={(direction) => set("direction", direction)}
          />
        </Field>
        {settings.layout === "bough" ? (
          <Field label="Bough">
            <Segmented aria-label="Bough" options={boughs} value={settings.bough} onChange={(bough) => set("bough", bough)} />
          </Field>
        ) : (
          <Field label="Trees" value={String(settings.trees)}>
            <Slider
              aria-label="Trees"
              min={1}
              max={5}
              step={1}
              value={settings.trees}
              onChange={(trees) => setSettings((current) => ({ ...current, trees, positions: null }))}
            />
          </Field>
        )}
        {settings.layout !== "bough" && (
          <Field label="Crown">
            <Segmented aria-label="Crown" options={crowns} value={settings.crown} onChange={(crown) => set("crown", crown)} />
          </Field>
        )}
        <Field label="In flower" value={settings.bloom < 0.5 ? "In bud" : settings.bloom > 1.4 ? "Heavy" : `${settings.bloom}×`}>
          <Slider aria-label="In flower" min={0.25} max={2} step={0.25} value={settings.bloom} onChange={(bloom) => set("bloom", bloom)} />
        </Field>
        <Field label="Petals" value={`${settings.petals}×`}>
          <Slider aria-label="Petals" min={0} max={3} step={0.5} value={settings.petals} onChange={(petals) => set("petals", petals)} />
        </Field>
      </div>

      {settings.layout !== "bough" && (
        <div className="-mt-px grid border-t border-line font-mono sm:grid-cols-2">
          {places.map((place, index) => (
            <Field
              key={index}
              label={settings.layout === "hill" && index === 0 ? "Hill and its tree" : `Tree ${index + 1}`}
              value={`${Math.round(place * 100)}%`}
            >
              <Slider
                aria-label={`Position of tree ${index + 1}`}
                min={0.02}
                max={0.98}
                step={0.01}
                value={place}
                onChange={(next) => move(index, next)}
              />
            </Field>
          ))}
        </div>
      )}

      <div className="-mt-px flex flex-wrap items-center justify-between gap-2 border-t border-line p-4 font-mono">
        <Button size="sm" variant="secondary" icon={<Sprout className="size-4" />} onClick={() => setSettings((current) => ({ ...current, seed: current.seed + 1 }))}>
          Grow new trees
        </Button>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="ghost"
            disabled={!changed}
            icon={<RotateCcw className="size-4" />}
            onClick={() => setSettings(BLOSSOM_DEFAULTS)}
          >
            Reset
          </Button>
          <Button
            size="sm"
            variant="secondary"
            icon={copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            onClick={() => void copy()}
          >
            {copied ? "Copied" : "Copy props"}
          </Button>
        </div>
      </div>
    </div>
  );
}
