"use client";

import { Grip, LayoutGrid } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Button, Label, Panel, PanelSection } from "@/components/ds";
import { Saved, useSavedChoice } from "@/components/saved-choice";
import { BentoFrame } from "./bento-frame";
import { catalog } from "./catalog";

type Layout = "showcase" | "list";

const STORAGE_KEY = "craft-index-layout";
/** The default first. */
const LAYOUTS: readonly Layout[] = ["showcase", "list"];
const pad = (value: number) => String(value).padStart(2, "0");

// What runs in the tiles brings every craft's code with it, so it loads apart from the page, and only
// in the browser. The tiles themselves (`BentoFrame`) are in the page from the start, so nothing moves
// when this arrives: an empty tile shows the sheet's hatching.
const BentoLive = dynamic(() => import("./bento").then((module) => module.BentoLive), { ssr: false });

function NewDot({ name }: { name: string }) {
  return <span aria-label={`${name} is new`} role="img" className="size-1.5 shrink-0 rounded-full bg-highlight" />;
}

/** Every craft by name, three across: the quick way to one you already know. */
function List() {
  return (
    <ul className="-mb-px -mr-px grid sm:grid-cols-2 md:grid-cols-3">
      {catalog.map((entry) => (
        <li key={entry.id} className="border-b border-r border-line">
          <Link
            href={`/craft/${entry.id}`}
            className="flex items-center gap-2 p-4 font-sans text-sm transition-colors duration-ui ease-out hover:bg-fill focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring"
          >
            {entry.name}
            {entry.isNew && <NewDot name={entry.name} />}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The /craft page: every craft, as live figures or as a list of names. */
export function CraftIndex() {
  // The last layout chosen, so coming back from a craft finds the page as it was left. It is on
  // screen from the first paint (see saved-choice.tsx): the two differ by thousands of pixels
  const saved = useSavedChoice<Layout>(STORAGE_KEY, LAYOUTS);
  const choose = saved.choose;

  return (
    <main className="flex flex-col gap-6">
      <Panel label="Craft" meta={`Total: ${pad(catalog.length)}`}>
        <PanelSection>
          <h1 className="font-sans text-2xl font-semibold tracking-tight">Interface components and interactions</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Small pieces of interface, each with a live demo and the code to copy into your own project.
          </p>
        </PanelSection>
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
      </Panel>
    </main>
  );
}
