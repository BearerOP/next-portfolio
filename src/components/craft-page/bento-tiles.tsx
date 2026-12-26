"use client";

import { useEffect, useRef, useState } from "react";
import { EmptyDrawing, EmptyState } from "@/components/craft/empty-state";
import { Folder, FOLDER_TINTS } from "@/components/craft/folder";
import { GraphLight } from "@/components/craft/graph-light";
import { Peek, PeekGroup } from "@/components/craft/peek-card";
import { SOFT_ICONS, SoftIconToggle, type SoftIconName } from "@/components/craft/soft-icons";
import { TactileButton } from "@/components/craft/tactile-button";
import { ToastContainer } from "@/components/craft/toast-container";
import { Button, Label } from "@/components/ds";
import { ReplayButton } from "./graph-light-preview";
import { useToast } from "@/hooks/use-toast-notification";
import { AgentTrailFigure } from "./agent-trail-demo";
import { mainPages, useTour } from "./empty-state-demo";
import { folders } from "./folder-demo";
import { graphLightSample } from "./graph-light-demo";
import { usePeekProfiles } from "./peek-card-demo";
import { StretchyFooterDemo } from "./stretchy-footer-demo";

/*
 * The crafts drawn for a bento tile: the real component at its own size,
 * filling the tile, with only as much of it as the tile has room for. The
 * top 2.5rem is left for the tile's name. These are for /craft's showcase;
 * the full demos, with their controls, are on each craft's page.
 */

/** One folder, ready to open; its pictures rise into the room above it. */
export function FolderTile() {
  const [open, setOpen] = useState(false);
  const folder = folders[0];
  return (
    <div className="flex size-full items-end justify-center pb-5 text-foreground">
      <Folder
        name={folder.name}
        files={folder.files}
        count={folder.count}
        size={112}
        color={FOLDER_TINTS[folder.tint]}
        open={open}
        onOpenChange={setOpen}
      />
    </div>
  );
}

/** Four empty pages in a row, without their sentences (on a phone, the drawings with a word each), playing in turn until one is pointed at. */
export function EmptyStateTile() {
  const { at, stop } = useTour(mainPages.length);
  return (
    <ul
      className="grid size-full grid-cols-4 content-center items-start bg-background px-4 pb-4 pt-12 font-sans text-foreground sm:px-6"
      onPointerEnter={stop}
    >
      {mainPages.map(({ drawing, name, title }, index) => (
        <li key={drawing} className="flex justify-center">
          <span className="flex flex-col items-center gap-4 sm:hidden">
            <EmptyDrawing drawing={drawing} size={60} active={at === index} className="empty-sheet" />
            <Label>{name}</Label>
          </span>
          <div className="hidden sm:block">
            <EmptyState drawing={drawing} title={title} align="center" as="p" active={at === index} className="empty-sheet" />
          </div>
        </li>
      ))}
    </ul>
  );
}

const none = Object.fromEntries(SOFT_ICONS.map(({ name }) => [name, false])) as Record<SoftIconName, boolean>;

/** All twelve icons, four to a row, turning one after another until one is clicked. */
export function SoftIconsTile() {
  const [shown, setShown] = useState(none);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (touched || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let step = 0;
    const timer = window.setInterval(() => {
      const { name } = SOFT_ICONS[step++ % SOFT_ICONS.length];
      setShown((value) => ({ ...value, [name]: !value[name] }));
    }, 700);
    return () => window.clearInterval(timer);
  }, [touched]);

  return (
    <ul className="grid size-full grid-cols-4 content-center gap-y-1 px-4 pb-2 pt-10 text-foreground">
      {SOFT_ICONS.map(({ name, names }) => (
        <li key={name} className="flex min-w-0 flex-col items-center gap-0.5">
          <SoftIconToggle
            name={name}
            size={20}
            alt={shown[name]}
            onChange={(alt) => {
              setTouched(true);
              setShown((value) => ({ ...value, [name]: alt }));
            }}
          />
          <Label className="block max-w-full truncate">{names[shown[name] ? 1 : 0]}</Label>
        </li>
      ))}
    </ul>
  );
}

/** The button itself: press it, it loads, then says it saved. */
export function TactileTile() {
  const [phase, setPhase] = useState<"idle" | "loading" | "success">("idle");
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);

  const save = () => {
    if (phase !== "idle") return;
    setPhase("loading");
    timers.current = [
      window.setTimeout(() => setPhase("success"), 1200),
      window.setTimeout(() => setPhase("idle"), 2800),
    ];
  };

  return (
    <div className="flex size-full items-center justify-center pt-6">
      <TactileButton size="lg" loading={phase === "loading"} success={phase === "success" && "Saved"} onClick={save}>
        Save changes
      </TactileButton>
    </div>
  );
}

/** Three of the links, at their own size; the card opens above them. */
export function PeekTile() {
  const profiles = usePeekProfiles().filter(({ name }) => ["X", "GitHub", "Email"].includes(name));
  return (
    <div className="flex size-full items-end justify-center pb-8 font-mono">
      <div className="flex items-center gap-2">
        <PeekGroup cardClassName="peek-sheet">
          {profiles.map(({ name, href, icon: Icon, card }) => (
            <Peek key={name} card={card}>
              <Button href={href} icon={<Icon className="size-4" />}>
                {name}
              </Button>
            </Peek>
          ))}
        </PeekGroup>
      </div>
    </div>
  );
}

/** One toast or two: as many as the tile has room for, and they stay inside it. */
export function ToastTile() {
  const { toasts, success, info, removeToast } = useToast();
  const several = () => {
    success("Saved", "Your changes are live");
    window.setTimeout(() => info("Synced", "Two new comments"), 200);
  };
  return (
    // A transform makes the tile the containing block for the toasts' fixed position
    <div className="relative flex size-full transform-gpu items-center justify-center gap-2 pt-6 font-mono">
      <Button onClick={() => success("Saved", "Your changes are live")}>Show a toast</Button>
      <Button variant="ghost" onClick={several}>
        Show two
      </Button>
      <ToastContainer toasts={toasts} onClose={removeToast} />
    </div>
  );
}

/** The footer and its scroller across the whole tile. */
export function DiaFooterTile() {
  return <StretchyFooterDemo className="h-full" />;
}

/** The trail card alone, without the figure's hatched margin; the tile scales it to fit. */
export function AgentTrailTile() {
  return <AgentTrailFigure />;
}

/** The chart filling its tile below the name, as tall as the tile allows; it draws in when it comes into view. */
export function GraphLightTile() {
  const box = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const watch = new ResizeObserver(() => setHeight(element.clientHeight));
    watch.observe(element);
    return () => watch.disconnect();
  }, []);
  const [replay, setReplay] = useState(0);
  return (
    <div className="flex size-full flex-col bg-background px-4 pb-2 pt-14 font-sans sm:px-6">
      {/* Across from the craft's name, which takes the top-left corner */}
      <ReplayButton onReplay={() => setReplay((n) => n + 1)} className="absolute right-3 top-3 z-20" />
      <div ref={box} className="min-h-0 flex-1">
        {height > 0 && <GraphLight {...graphLightSample} halftone={4} wash={0.6} height={height} replay={replay} />}
      </div>
    </div>
  );
}
