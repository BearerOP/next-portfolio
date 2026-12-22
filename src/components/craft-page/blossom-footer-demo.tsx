"use client";

import { Check, Copy, RotateCcw, Sprout } from "lucide-react";
import { useState, type ReactNode } from "react";
import {
  BlossomFooter,
  blossomPositions,
  type BlossomBough,
  type BlossomLayout,
  type BlossomPalette,
  type BlossomWind,
} from "@/components/craft/blossom-footer";
import { Button, IconSwap, Label, Segmented, Select, Slider } from "@/components/ds";
import { cn } from "@/lib/utils";

export const layouts = [
  { value: "grove", label: "Grove" },
  { value: "hill", label: "Hill" },
  { value: "bough", label: "Bough" },
] as const;
export const boughs = [
  { value: "trunk", label: "Off a trunk" },
  { value: "limb", label: "Limb alone" },
  { value: "weeping", label: "Weeping" },
] as const;
export const palettes = [
  { value: "day", label: "Day" },
  { value: "dusk", label: "Dusk" },
  { value: "night", label: "Night" },
  { value: "ink", label: "Ink" },
] as const;
export const winds = [
  { value: "still", label: "Still" },
  { value: "calm", label: "Calm" },
  { value: "breezy", label: "Breezy" },
  { value: "gusty", label: "Gusty" },
] as const;
export const directions = [
  { value: "left", label: "Left" },
  { value: "right", label: "Right" },
] as const;

export interface BlossomSettings {
  layout: BlossomLayout;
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
  layout: "grove",
  bloom: 1.75,
  palette: "night",
  wind: "calm",
  direction: "right",
  trees: 1,
  positions: [0.27],
};

/** The props that differ from the defaults, as the JSX a visitor would write. */
function usage(settings: BlossomSettings) {
  const lines: string[] = [];
  for (const key of ["layout", "bough", "palette", "wind", "direction"] as const)
    if (settings[key] !== OWN[key]) lines.push(`  ${key}="${settings[key]}"`);
  for (const key of ["bloom", "trees", "petals", "seed"] as const)
    if (settings[key] !== OWN[key]) lines.push(`  ${key}={${settings[key]}}`);
  if (settings.positions && settings.layout !== "bough")
    lines.push(`  positions={[${settings.positions.map((place) => Number(place.toFixed(2))).join(", ")}]}`);
  return lines.length ? `<BlossomFooter\n${lines.join("\n")}\n/>` : "<BlossomFooter />";
}


/** How "In flower" reads beside its slider. */
export const bloomLabel = (bloom: number) => (bloom < 0.5 ? "In bud" : bloom > 1.4 ? "Heavy" : `${bloom}×`);

/**
 * The studio's state: the settings, the changes a control makes (a new layout
 * or tree count lets the trees grow where they like again), each tree's place,
 * and copying the props. Shared by the craft demo and the control prototypes.
 */
export function useBlossomSettings(initial: BlossomSettings = BLOSSOM_DEFAULTS) {
  const [settings, setSettings] = useState(initial);
  const [copied, setCopied] = useState(false);
  const set = <Key extends keyof BlossomSettings>(key: Key, value: BlossomSettings[Key]) =>
    setSettings((current) => ({ ...current, [key]: value }));
  const changed = (Object.keys(BLOSSOM_DEFAULTS) as (keyof BlossomSettings)[]).some(
    (key) => settings[key] !== BLOSSOM_DEFAULTS[key]
  );

  // Each tree's place: the one it was moved to, or the one it grew in
  const places = settings.positions ?? blossomPositions(settings.layout, settings.trees, settings.seed);
  const move = (index: number, place: number) =>
    set(
      "positions",
      places.map((own, k) => (k === index ? place : own))
    );

  const copy = async () => {
    await navigator.clipboard.writeText(usage(settings));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return {
    settings,
    setSettings,
    set,
    setLayout: (layout: BlossomLayout) => setSettings((current) => ({ ...current, layout, positions: null })),
    setTrees: (trees: number) => setSettings((current) => ({ ...current, trees, positions: null })),
    grow: () => setSettings((current) => ({ ...current, seed: current.seed + 1 })),
    reset: () => setSettings(BLOSSOM_DEFAULTS),
    changed,
    places,
    move,
    copy,
    copied,
  };
}

export type BlossomStudio = ReturnType<typeof useBlossomSettings>;

/** The footer as the settings draw it: the scene alone, since the words are whatever a site puts in its own footer. */
export function BlossomScene({ settings }: { settings: BlossomSettings }) {
  return (
    <div className="font-sans">
      <BlossomFooter {...settings} positions={settings.positions ?? undefined} />
    </div>
  );
}

/** Grow new trees, reset and copy the props: the row every layout of the controls ends with. */
export function BlossomActions({ studio, className }: { studio: BlossomStudio; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-2", className)}>
      <Button size="sm" variant="secondary" icon={<Sprout className="size-4" />} onClick={studio.grow}>
        Grow new trees
      </Button>
      <div className="flex gap-2">
        <Button size="sm" variant="ghost" disabled={!studio.changed} icon={<RotateCcw className="size-4" />} onClick={studio.reset}>
          Reset
        </Button>
        <Button
          size="sm"
          variant="secondary"
          icon={<IconSwap name={studio.copied ? "check" : "copy"}>{studio.copied ? <Check className="size-4" /> : <Copy className="size-4" />}</IconSwap>}
          onClick={() => void studio.copy()}
        >
          {studio.copied ? "Copied" : "Copy props"}
        </Button>
      </div>
    </div>
  );
}

const treeCounts = ["1", "2", "3", "4", "5"].map((count) => ({ value: count, label: count }));

/** One setting in the toolbar: its name, then the control. */
function Setting({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

/** A short slider in a ruled cell: name, track, value. */
function Compact({ label, value, children }: { label: string; value: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 border-b border-line px-4 py-3 sm:border-r">
      <Label className="w-20 shrink-0">{label}</Label>
      <div className="min-w-0 flex-1">{children}</div>
      <Label className="w-12 shrink-0 text-right">{value}</Label>
    </div>
  );
}

/**
 * The controls under the footer as a toolbar: one row of pickers (the light,
 * the wind and the bough's kind are `Select`s, the rest `Segmented`), then the
 * sliders in short ruled cells, two to a row, then the actions.
 */
export function BlossomToolbar({ studio }: { studio: BlossomStudio }) {
  const { settings, set, places, move } = studio;
  return (
    <div className="flex flex-col border-t border-line font-mono">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line p-4">
        <Setting label="Layout">
          <Segmented aria-label="Layout" options={layouts} value={settings.layout} onChange={studio.setLayout} />
        </Setting>
        {settings.layout === "bough" ? (
          <Setting label="Bough">
            <Select aria-label="Bough" options={boughs} value={settings.bough} onChange={(bough) => set("bough", bough)} />
          </Setting>
        ) : (
          <Setting label="Trees">
            <Segmented
              aria-label="Trees"
              options={treeCounts}
              value={String(settings.trees)}
              onChange={(trees) => studio.setTrees(Number(trees))}
            />
          </Setting>
        )}
        <Setting label="Light">
          <Select aria-label="Light" options={palettes} value={settings.palette} onChange={(palette) => set("palette", palette)} />
        </Setting>
        <Setting label="Wind">
          <Select aria-label="Wind" options={winds} value={settings.wind} onChange={(wind) => set("wind", wind)} />
        </Setting>
        <Setting label="To the">
          <Segmented
            aria-label="Wind direction"
            options={directions}
            value={settings.direction}
            onChange={(direction) => set("direction", direction)}
          />
        </Setting>
      </div>
      {/* Cells ruled on the right and below; the panel's own edge hides the last of each */}
      <div className="-mb-px -mr-px grid sm:grid-cols-2">
        <Compact label="In flower" value={bloomLabel(settings.bloom)}>
          <Slider aria-label="In flower" min={0.25} max={2} step={0.25} value={settings.bloom} onChange={(bloom) => set("bloom", bloom)} />
        </Compact>
        <Compact label="Petals" value={`${settings.petals}×`}>
          <Slider aria-label="Petals" min={0} max={3} step={0.5} value={settings.petals} onChange={(petals) => set("petals", petals)} />
        </Compact>
        {settings.layout !== "bough" &&
          places.map((place, index) => (
            <Compact
              key={index}
              label={settings.layout === "hill" && index === 0 ? "Hill" : `Tree ${index + 1}`}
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
            </Compact>
          ))}
      </div>
      <BlossomActions studio={studio} className="border-t border-line p-4" />
    </div>
  );
}

/**
 * The footer with a studio under it: where the trees stand, the light, the
 * wind and how freely the petals fall are controls, a new seed grows new
 * trees, and the props that produce what is on screen can be copied.
 */
export function BlossomFooterDemo() {
  const studio = useBlossomSettings();
  return (
    <div className="flex w-full flex-col">
      <BlossomScene settings={studio.settings} />
      <BlossomToolbar studio={studio} />
    </div>
  );
}
