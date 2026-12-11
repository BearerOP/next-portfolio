"use client";

import { useTheme } from "next-themes";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { DitherFooter, DitherScene, type DitherInk, type DitherPalette } from "@/components/craft/dither-footer";
import { DITHER_BUTTERFLY, DITHER_IMAGE, ditherContent } from "@/components/craft-page/dither-footer-demo";
import { Label, Segmented } from "@/components/ds";
import "./variants.css";

/*
 * Four directions for the Dither Footer, behind the prototype picker.
 * Each answers the same brief (close a page with the dithered landscape)
 * on a different axis. Nothing in the site imports from this folder.
 */

const palettes = [
  { value: "day", label: "Day" },
  { value: "dusk", label: "Dusk" },
  { value: "night", label: "Night" },
] as const;

// Blue Hour says only what the craft does. The other directions are built around
// a line above the action, a list of links and a closing note, so they keep them.
const content = {
  ...ditherContent,
  label: "Got something in mind?",
  copyright: "© 2026 / Ankit Yadav",
  links: [
    { label: "GitHub", href: "https://github.com/BearerOP" },
    { label: "X", href: "https://x.com/ankit_twt" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/yadavankit189/" },
  ],
} as const;

const scene = { image: DITHER_IMAGE, butterfly: DITHER_BUTTERFLY };

/** A plain switch for the variants that draw their own chrome. */
function PaletteSwitch({ value, onChange }: { value: DitherPalette; onChange: (value: DitherPalette) => void }) {
  return (
    <div className="v-palette" role="group" aria-label="Landscape palette">
      {palettes.map((palette) => (
        <button
          key={palette.value}
          type="button"
          aria-pressed={palette.value === value}
          onClick={() => onChange(palette.value)}
        >
          {palette.label}
        </button>
      ))}
    </div>
  );
}

/** 1. Immersive: the landscape is the footer, and the wordmark is the sky. */
function BlueHour() {
  return (
    <div className="px-3 pb-3 sm:px-6 sm:pb-6">
      <DitherFooter {...ditherContent} {...scene} />
    </div>
  );
}

/** The sheet's own two colours, darker first, so the print follows the theme. */
function useSheetInk() {
  const probe = useRef<HTMLDivElement>(null);
  const { resolvedTheme } = useTheme();
  const [ink, setInk] = useState<DitherInk | null>(null);
  useEffect(() => {
    if (!probe.current) return;
    const { color, backgroundColor } = getComputedStyle(probe.current);
    const weight = (value: string) => (value.match(/[\d.]+/g) ?? []).slice(0, 3).reduce((sum, part) => sum + Number(part), 0);
    setInk(
      weight(color) < weight(backgroundColor)
        ? { dark: color, light: backgroundColor }
        : { dark: backgroundColor, light: color }
    );
  }, [resolvedTheme]);
  return { probe, ink };
}

/** 2. Editorial: a one-ink plate on the sheet, captioned like a figure, beside a ruled index. */
function Plate() {
  const [palette, setPalette] = useState<DitherPalette>("day");
  const { probe, ink } = useSheetInk();
  return (
    <footer ref={probe} className="border-t border-line-strong bg-background text-foreground">
      <div className="mx-auto grid max-w-5xl md:grid-cols-5">
        <figure className="border-line md:col-span-3 md:border-r">
          <div className="relative aspect-video overflow-hidden">
            {ink && <DitherScene {...scene} palette={palette} ink={ink} tones={3} pixelSize={2} butterflies={3} />}
          </div>
          <figcaption className="flex flex-wrap items-center justify-between gap-2 border-t border-line p-4">
            <Label>{content.figure}</Label>
            <Label>{content.place}</Label>
          </figcaption>
        </figure>
        <div className="flex flex-col border-t border-line md:col-span-2 md:border-t-0">
          <div className="flex flex-1 flex-col justify-center gap-2 p-4 sm:p-6">
            <Label>{content.label}</Label>
            <a href={content.cta.href} className="v-plate-cta font-sans text-3xl font-semibold tracking-tight sm:text-4xl">
              {content.cta.label} <span aria-hidden>↗</span>
            </a>
          </div>
          <ul className="border-t border-line">
            {content.links.map((link, index) => (
              <li key={link.href} className="border-b border-line">
                <a href={link.href} className="v-plate-row flex items-center gap-4 p-4 font-mono text-sm">
                  <Label>{String(index + 1).padStart(2, "0")}</Label>
                  <span className="flex-1">{link.label}</span>
                  <span aria-hidden>↗</span>
                </a>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-3 p-4">
            <Label>{content.copyright}</Label>
            <Segmented aria-label="Palette" options={palettes} value={palette} onChange={setPalette} />
          </div>
        </div>
      </div>
    </footer>
  );
}

/** 3. Compact: one strip of the horizon over a single row. A footer for pages that end often. */
function Horizon() {
  const [palette, setPalette] = useState<DitherPalette>("dusk");
  return (
    <footer className="v-horizon" data-palette={palette}>
      <div className="v-horizon-strip">
        <DitherScene {...scene} palette={palette} pixelSize={3} focusY={0.44} butterflies={3} />
      </div>
      <div className="v-horizon-row">
        <p className="v-horizon-mark">{content.title}</p>
        <nav aria-label="Social links">
          {content.links.map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
            </a>
          ))}
        </nav>
        <PaletteSwitch value={palette} onChange={setPalette} />
        <a className="v-horizon-cta" href={content.cta.href}>
          {content.cta.label} <span aria-hidden>↗</span>
        </a>
      </div>
    </footer>
  );
}

/** 4. Window: the footer is dark, and the landscape is only seen through the letters of the name. */
function Window() {
  const [palette, setPalette] = useState<DitherPalette>("day");
  return (
    <footer className="v-window">
      <DitherScene {...scene} palette={palette} pixelSize={2} />
      {/* Multiplied over the canvas: white letters let it through, the dark ground holds it back */}
      <div className="v-window-mask" aria-hidden>
        <span>{content.title}</span>
      </div>
      <div className="v-window-top">
        <span>{content.figure}</span>
        <span>{content.place}</span>
      </div>
      {/* The same word as real text, for selection and screen readers */}
      <p className="v-window-title">{content.title}</p>
      <div className="v-window-bottom">
        <div>
          <p className="v-window-label">{content.label}</p>
          <a className="v-window-cta" href={content.cta.href}>
            {content.cta.label} <span aria-hidden>↗</span>
          </a>
        </div>
        <div className="v-window-end">
          <PaletteSwitch value={palette} onChange={setPalette} />
          <nav aria-label="Social links">
            {content.links.map((link) => (
              <a key={link.href} href={link.href}>
                {link.label}
              </a>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}

const variants = [
  { name: "Blue Hour", render: BlueHour },
  { name: "Plate", render: Plate },
  { name: "Horizon", render: Horizon },
  { name: "Window", render: Window },
] as const;

/** The end of a page, so each footer is judged where a footer lives. */
function PageEnd() {
  return (
    <article className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-end gap-4 px-4 pb-16 pt-24">
      <Label>Case study // Split</Label>
      <h1 className="font-sans text-2xl font-semibold tracking-tight">What I would do differently</h1>
      <p className="text-sm leading-relaxed text-muted-foreground">
        The first version exported at screen resolution, which looked fine until someone posted it. Rendering every
        part at the size it will be seen, and only then cutting it, fixed the soft edges and made the tool slower by
        an amount nobody noticed.
      </p>
      <p className="text-sm leading-relaxed text-muted-foreground">
        The next thing to cut is the settings panel. Three of its five options have never been changed by anyone but
        me.
      </p>
    </article>
  );
}

export function Variants() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const requested = Number(params.get("v"));
  const current = requested >= 1 && requested <= variants.length ? requested - 1 : 0;
  /** Bumped to mount the variant again without switching. */
  const [take, setTake] = useState(0);
  const [ready, setReady] = useState(false);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const highlight = useRef<HTMLSpanElement>(null);

  const select = (index: number) => {
    if (index < 0 || index >= variants.length) return;
    router.replace(`${pathname}?v=${index + 1}`, { scroll: false });
  };

  useLayoutEffect(() => {
    const place = () => {
      const item = items.current[current];
      if (!item || !highlight.current) return;
      highlight.current.style.width = `${item.offsetWidth}px`;
      highlight.current.style.transform = `translateX(${item.offsetLeft}px)`;
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [current]);

  // The slide is enabled only after first paint, so the load does not animate
  useEffect(() => {
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const number = parseInt(event.key, 10);
      if (number >= 1 && number <= variants.length) select(number - 1);
      else if (event.key === "ArrowRight") select((current + 1) % variants.length);
      else if (event.key === "ArrowLeft") select((current - 1 + variants.length) % variants.length);
      else if (event.key === "r" || event.key === "R") setTake((value) => value + 1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current]);

  const Variant = variants[current].render;

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <PageEnd />
      {/* Keyed, so switching or replaying mounts the variant afresh */}
      {/* The sheet is set in mono; these footers are drawn in the sans */}
      <div className="font-sans">
        <Variant key={`${current}-${take}`} />
      </div>

      {/* At the top: every variant here occupies the bottom of the screen */}
      <nav className="proto-picker" aria-label="Prototype variants" data-position="top" data-ready={ready ? "" : undefined}>
        <span ref={highlight} className="proto-picker-highlight" aria-hidden="true" />
        {variants.map((variant, index) => (
          <button
            key={variant.name}
            ref={(element) => {
              items.current[index] = element;
            }}
            type="button"
            className="proto-picker-item"
            data-active={index === current ? "" : undefined}
            aria-current={index === current ? "true" : undefined}
            onClick={() => select(index)}
          >
            {variant.name}
          </button>
        ))}
        <span className="proto-picker-divider" aria-hidden="true" />
        <button
          type="button"
          className="proto-picker-item proto-picker-replay"
          aria-label="Replay animation (R)"
          onClick={() => setTake((value) => value + 1)}
        >
          ↻
        </button>
      </nav>
    </div>
  );
}
