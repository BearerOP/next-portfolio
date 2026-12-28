"use client";

import { Bot, FileCode, Grip, LayoutGrid, Pointer, Terminal } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRef } from "react";
import { flushSync } from "react-dom";
import { Button, Label, Panel, PanelSection } from "@/components/ds";
import { Saved, useSavedChoice } from "@/components/saved-choice";
import { BentoFrame } from "./bento-frame";
import { catalog } from "./catalog";
import { InstallCommand } from "./install-command";
import { inRegistry, registrySize } from "./registry";
import { RegistryNote } from "./registry-note";

type Layout = "showcase" | "list";

const STORAGE_KEY = "craft-index-layout";
/** The default first. */
const LAYOUTS: readonly Layout[] = ["showcase", "list"];
const pad = (value: number) => String(value).padStart(2, "0");

// What runs in the tiles brings every craft's code with it, so it loads apart from the page, and only
// in the browser. The tiles themselves (`BentoFrame`) are in the page from the start, so nothing moves
// when this arrives: an empty tile shows the sheet's hatching.
const loadBento = () => import("./bento");
const BentoLive = dynamic(() => loadBento().then((module) => module.BentoLive), { ssr: false });

function NewDot({ name }: { name: string }) {
  return <span aria-label={`${name} is new`} role="img" className="size-1.5 shrink-0 rounded-full bg-highlight" />;
}

const points = [
  { icon: Pointer, title: "Go on, press things", body: "Almost every demo is live. Hover it, drag it, poke at it." },
  { icon: Terminal, title: "One line in your terminal", body: `${registrySize} of the ${catalog.length} install straight from the shadcn CLI.` },
  { icon: FileCode, title: "You get the actual file", body: "It sits in your project, so change whatever you like." },
  { icon: Bot, title: "Hand it to your AI", body: "Copy any craft's page as Markdown and paste it in." },
] as const;

/** What a visitor gets with any of the crafts, two across. */
function Points() {
  return (
    <ul className="grid gap-px border-b border-line bg-line sm:grid-cols-2">
      {points.map(({ icon: Icon, title, body }) => (
        <li key={title} className="flex gap-4 bg-background p-4">
          <span className="flex size-9 shrink-0 items-center justify-center border border-line-strong">
            <Icon aria-hidden="true" className="size-4" />
          </span>
          <div>
            <h3 className="font-sans text-sm font-semibold">{title}</h3>
            <p className="mt-1 text-xs text-muted-foreground">{body}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

const COLUMNS = 3;
/** Cells left over on the list's last row. */
const spare = (COLUMNS - (catalog.length % COLUMNS)) % COLUMNS;

/** Every craft by name, three across at any width: the quick way to one you already know. */
function List() {
  return (
    <ul className="-mb-px -mr-px grid grid-cols-3">
      {catalog.map((entry) => (
        <li key={entry.id} data-craft-item={entry.id} className="min-w-0 border-b border-r border-line">
          <Link
            href={`/craft/${entry.id}`}
            className="flex h-full items-center px-2 py-3 font-sans text-xs transition-colors duration-ui ease-out hover:bg-fill focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring sm:p-4 sm:text-sm"
          >
            <span data-craft-name="" className="flex min-w-0 items-center gap-1.5 sm:gap-2">
              {entry.name}
              {entry.isNew && <NewDot name={entry.name} />}
            </span>
          </Link>
        </li>
      ))}
      {Array.from({ length: spare }, (_, cell) => (
        <li key={cell} aria-hidden="true" className="border-b border-r border-line bg-hatch" />
      ))}
    </ul>
  );
}

const installable = catalog.filter((entry) => inRegistry(entry.id)).map((entry) => entry.id);

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { finished: Promise<void> };
};

/** Added to <html> for the length of the layout change; the timing lives in globals.css. */
const MORPH_CLASS = "craft-morph";

const items = (box: HTMLElement) => Array.from(box.querySelectorAll<HTMLElement>("[data-craft-item]"));
const onScreen = (element: HTMLElement) => {
  const { top, bottom } = element.getBoundingClientRect();
  return bottom > 0 && top < window.innerHeight;
};

/** Names a craft's box and the name in it for the layout change, or takes the names off again. */
function track(item: HTMLElement, on: boolean) {
  const parts = [
    ["craft-card", item],
    ["craft-name", item.querySelector<HTMLElement>("[data-craft-name]")],
  ] as const;
  for (const [kind, element] of parts) {
    element?.style.setProperty("view-transition-name", on ? `${kind}-${item.dataset.craftItem}` : "none");
    element?.style.setProperty("view-transition-class", on ? kind : "none");
  }
}

/**
 * Moves every craft from its place in one layout to its place in the other. Only what is on
 * screen before or after is tracked: the showcase is several screens of live demos, and a
 * picture of each would be taken for nothing.
 */
function useLayoutShift() {
  const box = useRef<HTMLDivElement>(null);
  const run = useRef(0);

  const shift = (toShowcase: boolean, update: () => void) => {
    const doc = document as ViewTransitionDocument;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!box.current || still || typeof doc.startViewTransition !== "function") return update();

    const turn = ++run.current;
    const left = new Set<string | undefined>();
    for (const item of items(box.current)) {
      // Leaving the list, every row is tracked: all of it is on screen or close to it
      const tracked = toShowcase || onScreen(item);
      track(item, tracked);
      if (tracked) left.add(item.dataset.craftItem);
    }
    doc.documentElement.classList.add(MORPH_CLASS);
    const transition = doc.startViewTransition(() => {
      flushSync(update);
      for (const item of items(box.current!)) track(item, left.has(item.dataset.craftItem) || onScreen(item));
    });
    const done = () => {
      // Pressed again before it was done: the change that is running now cleans up after both
      if (turn !== run.current) return;
      doc.documentElement.classList.remove(MORPH_CLASS);
      if (box.current) items(box.current).forEach((item) => track(item, false));
    };
    transition.finished.then(done, done);
  };

  return { box, shift };
}

/** The /craft page: every craft, as live figures or as a list of names. */
export function CraftIndex() {
  // The last layout chosen, so coming back from a craft finds the page as it was left. It is on
  // screen from the first paint (see saved-choice.tsx): the two differ by thousands of pixels
  const saved = useSavedChoice<Layout>(STORAGE_KEY, LAYOUTS);
  const { box, shift } = useLayoutShift();
  const choose = (next: Layout) => {
    if (next !== saved.value) shift(next === "showcase", () => saved.choose(next));
  };

  return (
    <main className="flex flex-col gap-6">
      <Panel label="Craft" meta={`Total: ${pad(catalog.length)}`}>
        <PanelSection>
          <h1 className="font-sans text-2xl font-semibold tracking-tight">Interface components and interactions</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Small pieces of interface, each with a live demo and the code to copy into your own project.
          </p>
        </PanelSection>
        <Points />
        <div className="border-b border-line">
          <InstallCommand names={installable} />
        </div>
        <div className="flex items-center justify-between gap-4 border-b border-line py-2 pl-4 pr-2">
          <Label>{pad(catalog.length)} crafts</Label>
          <Saved choice={saved} mode="keep">
            {(layout) => (
              <div className="flex items-center gap-1">
                <Button
                  size="sm"
                  variant={layout === "list" ? "secondary" : "ghost"}
                  aria-label="Show as a list"
                  aria-pressed={layout === "list"}
                  onClick={() => choose("list")}
                  icon={<Grip className="size-4" />}
                />
                <Button
                  size="sm"
                  variant={layout === "showcase" ? "secondary" : "ghost"}
                  aria-label="Show as a showcase"
                  aria-pressed={layout === "showcase"}
                  onClick={() => choose("showcase")}
                  icon={<LayoutGrid className="size-4" />}
                />
              </div>
            )}
          </Saved>
        </div>
        <div ref={box}>
          <Saved choice={saved}>
            {(layout) =>
              layout === "showcase" ? (
                // The live tiles wait until the layout is known, so a visitor who keeps the list never fetches them
                <BentoFrame crafts={catalog}>{(id, name) => (saved.known ? <BentoLive id={id} name={name} /> : null)}</BentoFrame>
              ) : (
                <List />
              )
            }
          </Saved>
        </div>
      </Panel>
      <RegistryNote />
    </main>
  );
}
