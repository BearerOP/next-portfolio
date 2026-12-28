"use client";

import { Check, Copy } from "lucide-react";
import { animate, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { BunIcon, NpmIcon, PnpmIcon, YarnIcon } from "@/components/brand-icons";
import { Button, IconSwap, SlidingMarker, motionTokens, useMarkerGroup } from "@/components/ds";
import { Saved, useSavedChoice } from "@/components/saved-choice";
import { cn } from "@/lib/utils";
import { PACKAGE_MANAGERS, commandAround, type PackageManager } from "./registry";

const MANAGER_KEY = "craft-package-manager";
const marks = { pnpm: PnpmIcon, yarn: YarnIcon, npm: NpmIcon, bun: BunIcon } as const;

/** How long a name is held, how long the reel takes to reach the next, and how far it smears at full speed. */
const HOLD_MS = 2400;
const SPIN_S = 0.65;
const SMEAR_PX = 5;

/**
 * One craft's name after another, on a reel. It runs past two others on its way to the
 * next, blurred along the way it is going and only as much as it is moving, so it reads
 * as speed and not as a fade. Reduced motion changes the name in place.
 */
function NameReel({ names, index }: { names: readonly string[]; index: number }) {
  const reduced = useReducedMotion();
  // Only letters and digits: it is named inside a url()
  const filterId = `smear${useId().replace(/\W/g, "")}`;
  const strip = useRef<HTMLSpanElement>(null);
  const smear = useRef<SVGFEGaussianBlurElement>(null);
  const [from, setFrom] = useState(index);
  const at = (position: number) => names[position % names.length];
  const moving = from !== index && !reduced;
  const rows = moving ? [at(from), at(from + 7), at(from + 13), at(index)] : [at(index)];

  useEffect(() => {
    if (from === index) return;
    const element = strip.current;
    if (reduced || !element) {
      setFrom(index);
      return;
    }
    const spin = animate(0, 1, {
      duration: SPIN_S,
      ease: motionTokens.easeInOut,
      onUpdate: (progress) => {
        element.style.transform = `translateY(${progress * -75}%)`;
        // Fastest half way, still at both ends
        smear.current?.setAttribute("stdDeviation", `0 ${(Math.sin(progress * Math.PI) * SMEAR_PX).toFixed(2)}`);
      },
      onComplete: () => setFrom(index),
    });
    return () => spin.stop();
  }, [from, index, reduced]);

  const longest = Math.max(...names.map((name) => name.length));
  return (
    // As wide as the longest name, so where the line breaks on a phone never depends on the name showing
    <span aria-hidden="true" className="name-reel inline-block h-5 align-bottom leading-5 text-foreground" style={{ width: `${longest}ch` }}>
      <svg className="absolute size-0">
        <filter id={filterId} x="0" y="-10%" width="100%" height="120%" colorInterpolationFilters="sRGB">
          <feGaussianBlur ref={smear} stdDeviation="0 0" />
        </filter>
      </svg>
      {/* A new strip for each run, so none starts from where the last one stopped */}
      <span key={moving ? `to-${index}` : "still"} ref={strip} className="block" style={moving ? { filter: `url(#${filterId})` } : undefined}>
        {rows.map((name, row) => (
          <span key={row} className="block h-5 whitespace-nowrap">
            {name}
          </span>
        ))}
      </span>
    </span>
  );
}

/** Steps through `count` names. It waits while the block is in use, off screen or in a hidden tab. */
function useTurns(count: number) {
  const box = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const element = box.current;
    if (!element || count < 2) return;
    let seen = false;
    const watch = new IntersectionObserver(([entry]) => (seen = entry.isIntersecting));
    watch.observe(element);
    const timer = window.setInterval(() => {
      if (seen && !document.hidden && !element.matches(":hover, :has(:focus-visible)")) setIndex((now) => (now + 1) % count);
    }, HOLD_MS);
    return () => {
      watch.disconnect();
      window.clearInterval(timer);
    };
  }, [count]);
  return { box, index };
}

function Command({ names, manager, onChoose }: { names: readonly string[]; manager: PackageManager; onChoose: (next: PackageManager) => void }) {
  const group = useMarkerGroup();
  const [copied, setCopied] = useState(false);
  const { box, index } = useTurns(names.length);
  const { before, after } = commandAround(manager);
  const name = names[index];
  const Mark = marks[manager];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${before}${name}${after}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable: leave the icon unchanged so it does not claim success
    }
  };

  return (
    <div ref={box}>
      <div className="flex items-center border-b border-line pl-4 pr-2">
        <span className="mr-1 flex text-muted-foreground">
          <IconSwap name={manager}>
            <Mark className="size-4" />
          </IconSwap>
        </span>
        <div role="radiogroup" aria-label="Package manager" className="flex">
          {PACKAGE_MANAGERS.map((one) => (
            // ds-lint-disable-next-line raw-html -- the command's own row of choices, drawn as line tabs; Button is a free-standing control
            <button
              key={one}
              type="button"
              role="radio"
              aria-checked={one === manager}
              onClick={() => onChoose(one)}
              // Silent on purpose, on press and on hover: it is flicked through
              data-sound="none"
              className={cn(
                "relative h-11 px-3 font-mono text-xs transition-colors duration-ui ease-out",
                "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring",
                one === manager ? "text-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {one}
              {one === manager && <SlidingMarker group={group} className="pointer-events-none absolute inset-x-0 -bottom-px h-0.5 bg-foreground" />}
            </button>
          ))}
        </div>
        <span className="ml-auto">
          <Button
            variant="ghost"
            size="sm"
            onClick={copy}
            dataAttributes={{ "data-sound": "copy" }}
            aria-label={copied ? "Copied" : "Copy command"}
            icon={<IconSwap name={copied ? "check" : "copy"}>{copied ? <Check className="size-4" /> : <Copy className="size-4" />}</IconSwap>}
          />
        </span>
      </div>
      <p className="p-4 font-mono text-xs leading-5 text-muted-foreground">
        {before}
        {names.length > 1 ? (
          <>
            <span className="sr-only">{"<name of a craft>"}</span>
            <NameReel names={names} index={index} />
          </>
        ) : (
          <span className="inline-block text-foreground">{name}</span>
        )}
        {after}
      </p>
    </div>
  );
}

/**
 * The shadcn command that installs a craft, for the visitor's package manager (kept for every
 * page). Give it one name for that craft's command, or several to run through them on a reel;
 * copying takes the one showing. Edge to edge inside a `Panel`.
 */
export function InstallCommand({ names }: { names: readonly string[] }) {
  const saved = useSavedChoice<PackageManager>(MANAGER_KEY, PACKAGE_MANAGERS);
  return (
    <Saved choice={saved} mode="keep">
      {(manager) => <Command names={names} manager={manager} onChoose={saved.choose} />}
    </Saved>
  );
}
