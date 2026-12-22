"use client";

import { Check, Copy, ImageUp, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { DitherFooter, INK_PAPER, TIMES } from "@/components/craft/dither-footer";
import { Button, IconSwap, Label, Segmented, Slider } from "@/components/ds";

export const DITHER_IMAGE = "/crafts/dither-footer/blue-hour.webp";
export const DITHER_BUTTERFLY = "/crafts/dither-footer/butterfly.webp";

/** The name on this site's footer: where the studio starts, and what the home figure shows. */
export const DITHER_TITLE = "bearerop";

/** Square, like everything else drawn on the sheet. */
export const sheetStyle = { "--df-radius": "0px" } as const;

const prints = [
  { value: "colour", label: "Colour" },
  { value: "ink", label: "One ink" },
] as const;

/** The wordmark is one line; past this it outgrows the sky. */
const TITLE_MAX = 14;

const layers = ["clouds", "trees", "river", "sky", "light"] as const;
type Layer = (typeof layers)[number];

interface Settings extends Record<Layer, boolean> {
  title: string;
  /** Time of day, 0 to 1. */
  time: number;
  print: (typeof prints)[number]["value"];
  pixelSize: number;
  /** Levels per channel; null leaves it to the time of day. */
  tones: number | null;
  butterflies: number;
}

const DEFAULTS: Settings = {
  title: DITHER_TITLE,
  time: TIMES.day,
  print: "colour",
  pixelSize: 2,
  tones: null,
  butterflies: 5,
  clouds: true,
  trees: true,
  river: true,
  sky: true,
  light: true,
};

/** The time of day's own number of levels, shown while the slider is untouched. */
const ownTones = (time: number) => (Math.abs(time - 0.5) < 0.18 ? 10 : 9);

/** The props that differ from the defaults, as the JSX a visitor would write. */
function usage(settings: Settings, ownPicture: boolean) {
  const lines = [
    `  title=${JSON.stringify(settings.title)}`,
    `  image="${ownPicture ? "/your-picture.jpg" : DITHER_IMAGE}"`,
    ownPicture ? "  landscape={false}" : `  butterfly="${DITHER_BUTTERFLY}"`,
  ];
  if (settings.time !== DEFAULTS.time) lines.push(`  defaultTime={${Number(settings.time.toFixed(2))}}`);
  if (settings.print === "ink") lines.push(`  ink={{ dark: "${INK_PAPER.dark}", light: "${INK_PAPER.light}" }}`);
  if (settings.pixelSize !== DEFAULTS.pixelSize) lines.push(`  pixelSize={${settings.pixelSize}}`);
  if (settings.tones !== null) lines.push(`  tones={${settings.tones}}`);
  if (settings.butterflies !== DEFAULTS.butterflies) lines.push(`  butterflies={${settings.butterflies}}`);
  for (const layer of layers) if (!settings[layer]) lines.push(`  ${layer}={false}`);
  return `<DitherFooter\n${lines.join("\n")}\n/>`;
}

function Field({ label, value, children }: { label: string; value?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 border-b border-line p-4 sm:odd:border-r">
      <div className="flex items-center justify-between gap-2">
        <Label>{label}</Label>
        {value && <Label>{value}</Label>}
      </div>
      {children}
    </div>
  );
}

/**
 * The footer with a studio under it: the name and every setting of the
 * picture is a control, a picture of your own can be dropped in, and the props that
 * produce what is on screen can be copied.
 */
export function DitherFooterDemo() {
  const [settings, setSettings] = useState(DEFAULTS);
  const [picture, setPicture] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const set = <Key extends keyof Settings>(key: Key, value: Settings[Key]) =>
    setSettings((current) => ({ ...current, [key]: value }));
  const changed =
    picture !== null || (Object.keys(DEFAULTS) as (keyof Settings)[]).some((key) => settings[key] !== DEFAULTS[key]);

  // The picture never leaves the browser: it is read through an object URL
  useEffect(() => () => void (picture && URL.revokeObjectURL(picture)), [picture]);

  const copy = async () => {
    await navigator.clipboard.writeText(usage(settings, picture !== null));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="flex w-full flex-col">
      <DitherFooter
        title={settings.title}
        style={sheetStyle}
        image={picture ?? DITHER_IMAGE}
        butterfly={DITHER_BUTTERFLY}
        landscape={picture === null}
        time={settings.time}
        onTimeChange={(time) => set("time", time)}
        ink={settings.print === "ink" ? INK_PAPER : undefined}
        pixelSize={settings.pixelSize}
        tones={settings.tones ?? undefined}
        butterflies={settings.butterflies}
        clouds={settings.clouds}
        trees={settings.trees}
        river={settings.river}
        sky={settings.sky}
        light={settings.light}
      />

      <div className="grid border-t border-line font-mono sm:grid-cols-2">
        <Field label="Title" value={`${settings.title.length} / ${TITLE_MAX}`}>
          <input
            type="text"
            aria-label="Title"
            value={settings.title}
            maxLength={TITLE_MAX}
            spellCheck={false}
            autoComplete="off"
            onChange={(event) => set("title", event.target.value)}
            className="h-8 w-full border border-line-strong bg-background px-3 font-mono text-sm text-foreground transition-colors duration-ui ease-out placeholder:text-muted-foreground hover:bg-fill focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring"
            placeholder="Your name"
          />
        </Field>
        <Field label="Print">
          <div>
            <Segmented
              aria-label="Print"
              options={prints}
              value={settings.print}
              onChange={(print) => setSettings((current) => ({ ...current, print, tones: print === "ink" ? 2 : null }))}
            />
          </div>
        </Field>
        <Field label="Pixel size" value={`${settings.pixelSize}px`}>
          <Slider
            aria-label="Pixel size"
            min={1}
            max={6}
            step={1}
            value={settings.pixelSize}
            onChange={(pixelSize) => set("pixelSize", pixelSize)}
          />
        </Field>
        <Field label="Tones" value={settings.tones === null ? `${ownTones(settings.time)} (auto)` : String(settings.tones)}>
          <Slider
            aria-label="Tones"
            min={1}
            max={16}
            step={1}
            value={settings.tones ?? ownTones(settings.time)}
            onChange={(tones) => set("tones", tones)}
          />
        </Field>
        <Field label="Butterflies" value={String(settings.butterflies)}>
          <Slider
            aria-label="Butterflies"
            min={0}
            max={5}
            step={1}
            value={settings.butterflies}
            onChange={(butterflies) => set("butterflies", butterflies)}
          />
        </Field>
        <Field label="Moving" value={picture ? "Light only, on your picture" : undefined}>
          <div className="flex flex-wrap gap-2">
            {layers.map((layer) => (
              <Button
                key={layer}
                size="sm"
                variant={settings[layer] ? "secondary" : "ghost"}
                aria-pressed={settings[layer]}
                // The clouds, trees, river and sky are mapped to the bundled picture
                disabled={picture !== null && layer !== "light"}
                onClick={() => set(layer, !settings[layer])}
              >
                {layer}
              </Button>
            ))}
          </div>
        </Field>
      </div>

      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) setPicture(URL.createObjectURL(file));
          // Let the same file be chosen again after a reset
          event.target.value = "";
        }}
      />
      <div className="-mt-px flex flex-wrap items-center justify-between gap-2 border-t border-line p-4 font-mono">
        <Button size="sm" variant="secondary" icon={<ImageUp className="size-4" />} onClick={() => fileInput.current?.click()}>
          {picture ? "Another picture" : "Use your picture"}
        </Button>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="ghost"
            disabled={!changed}
            icon={<RotateCcw className="size-4" />}
            onClick={() => {
              setSettings(DEFAULTS);
              setPicture(null);
            }}
          >
            Reset
          </Button>
          <Button
            size="sm"
            variant="secondary"
            icon={<IconSwap name={copied ? "check" : "copy"}>{copied ? <Check className="size-4" /> : <Copy className="size-4" />}</IconSwap>}
            onClick={() => void copy()}
          >
            {copied ? "Copied" : "Copy props"}
          </Button>
        </div>
      </div>
    </div>
  );
}
