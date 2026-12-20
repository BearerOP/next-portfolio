"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  Button,
  CodeBlock,
  DataTable,
  Label,
  Panel,
  PanelSection,
  Segmented,
  TabPanel,
  Tabs,
  Tooltip,
  useDirection,
} from "@/components/ds";
import { useCraft } from "@/contexts/craft-context";
import { cn } from "@/lib/utils";
import { catalog, type CraftEntry, type CraftStep } from "./catalog";
import { CraftActions } from "./craft-actions";
import { CraftOutline } from "./craft-outline";
import { CraftSidebar } from "./craft-sidebar";
import { PACKAGE_MANAGERS, inRegistry, installCommand, type PackageManager } from "./registry";

const pad = (value: number) => String(value).padStart(2, "0");

const listingTabs = [
  { id: "usage", label: "Usage" },
  { id: "source", label: "Source code" },
] as const;

function Listings({ usage, source }: { usage: string; source: string }) {
  const [tab, setTab] = useState<(typeof listingTabs)[number]["id"]>("usage");
  const direction = useDirection(listingTabs.findIndex((item) => item.id === tab));
  return (
    <div className="flex flex-col gap-4">
      <Tabs aria-label="Listing" items={listingTabs} value={tab} onChange={setTab} />
      <TabPanel active={tab === "usage"} direction={direction}>
        <CodeBlock code={usage} />
      </TabPanel>
      <TabPanel active={tab === "source"} direction={direction}>
        <CodeBlock code={source} collapsible />
      </TabPanel>
    </div>
  );
}

function Step({ step, index }: { step: CraftStep; index: number }) {
  return (
    <PanelSection label={`Step ${pad(index + 1)}`}>
      <div className="flex flex-col gap-4">
        <div>
          <h3 className="font-sans text-sm font-semibold">{step.title}</h3>
          {step.body && <p className="mt-1 text-xs text-muted-foreground">{step.body}</p>}
        </div>
        {step.code && <CodeBlock code={step.code} />}
        {step.listings && <Listings {...step.listings} />}
      </div>
    </PanelSection>
  );
}

const viewTabs = [
  { id: "preview", label: "Preview" },
  { id: "usage", label: "Usage" },
  { id: "code", label: "Code" },
] as const;

/** The demo, how to use it, and its source, as three views of one card. */
function Showcase({ entry, listings }: { entry: CraftEntry; listings?: { usage: string; source: string } }) {
  const [view, setView] = useState<(typeof viewTabs)[number]["id"]>("preview");
  // A craft whose files are copied step by step (no single listing) has only its preview here
  const items = listings ? viewTabs : viewTabs.slice(0, 1);
  const direction = useDirection(viewTabs.findIndex((item) => item.id === view));

  return (
    <Panel label="Demo" meta="Interactive">
      <Tabs aria-label={`${entry.name} views`} items={items} value={view} onChange={setView} />
      {/* The stage stays mounted under the other views, so the demo keeps its state */}
      <TabPanel
        active={view === "preview"}
        direction={direction}
        keepMounted
        // A stable hook for recording the demo (see public/videos/demo/*.shot.json)
        data-craft-stage=""
        className={cn(
          "font-sans",
          entry.stage === "centered" && "flex min-h-96 items-center justify-center bg-hatch p-8",
          entry.stage === "fill" && "p-4"
        )}
      >
        {entry.demo}
      </TabPanel>
      {listings && (
        <>
          <TabPanel active={view === "usage"} direction={direction} className="p-4">
            <CodeBlock code={listings.usage} />
          </TabPanel>
          <TabPanel active={view === "code"} direction={direction} className="p-4">
            <CodeBlock code={listings.source} collapsible />
          </TabPanel>
        </>
      )}
    </Panel>
  );
}

const methodTabs = [
  { id: "command", label: "Command" },
  { id: "manual", label: "Manual" },
] as const;

const managerOptions = PACKAGE_MANAGERS.map((manager) => ({ value: manager, label: manager }));
const MANAGER_KEY = "craft-package-manager";

/** The package manager last picked, kept for every craft page. */
function usePackageManager() {
  const [manager, setManager] = useState<PackageManager>("pnpm");
  useEffect(() => {
    const saved = window.localStorage.getItem(MANAGER_KEY);
    if (PACKAGE_MANAGERS.some((one) => one === saved)) setManager(saved as PackageManager);
  }, []);
  const choose = (next: PackageManager) => {
    setManager(next);
    window.localStorage.setItem(MANAGER_KEY, next);
  };
  return [manager, choose] as const;
}

/**
 * How to get a craft into a project. One in the registry installs with one
 * command (plus any step the CLI cannot do); "Manual" keeps every step by hand.
 * `leftover` is the steps not already shown in the demo's card.
 */
function Install({ entry, leftover }: { entry: CraftEntry; leftover: readonly CraftStep[] }) {
  const [method, setMethod] = useState<(typeof methodTabs)[number]["id"]>("command");
  const [manager, setManager] = usePackageManager();
  const direction = useDirection(methodTabs.findIndex((item) => item.id === method));

  if (!inRegistry(entry.id)) {
    if (leftover.length === 0) return null;
    return (
      <Panel label="Install" meta={`Total: ${pad(leftover.length)}`}>
        {leftover.map((step, position) => (
          <Step key={step.title} step={step} index={position} />
        ))}
      </Panel>
    );
  }

  const extra = entry.steps.filter((step) => step.withCommand);
  return (
    <Panel label="Install" meta={method === "command" ? "shadcn CLI" : `Total: ${pad(entry.steps.length)}`}>
      <Tabs aria-label="Install method" items={methodTabs} value={method} onChange={setMethod} />
      <TabPanel active={method === "command"} direction={direction}>
          <PanelSection>
            <div className="flex flex-col gap-4">
              <Segmented aria-label="Package manager" options={managerOptions} value={manager} onChange={setManager} />
              <CodeBlock code={installCommand(entry.id, manager)} />
            </div>
          </PanelSection>
          {extra.map((step, position) => (
            <Step key={step.title} step={step} index={position + 1} />
          ))}
      </TabPanel>
      <TabPanel active={method === "manual"} direction={direction}>
        {entry.steps.map((step, position) => (
          <Step key={step.title} step={step} index={position} />
        ))}
      </TabPanel>
    </Panel>
  );
}

export function CraftPage() {
  const { selectedComponent, setSelectedComponent } = useCraft();
  const index = Math.max(
    catalog.findIndex((entry) => entry.id === selectedComponent),
    0
  );
  const entry = catalog[index];
  // Another craft is another page: it opens at its top, not where the last one was left
  const opened = useRef(entry.id);
  useEffect(() => {
    if (opened.current === entry.id) return;
    opened.current = entry.id;
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [entry.id]);
  const previous = catalog[index - 1];
  const next = catalog[index + 1];
  // The first full listing is the craft itself: it moves into the demo's card, and the rest stay as install steps
  const main = entry.steps.find((step) => step.listings);
  const install = entry.steps.filter((step) => step !== main);

  return (
    <main className="flex flex-col gap-6">
      <CraftSidebar items={catalog} selected={entry.id} onSelect={setSelectedComponent} />
      <CraftOutline />

      {/* Keyed so tab and expand state reset when the component changes */}
      <div key={entry.id} className="flex flex-col gap-6">
        <Panel label={entry.category} meta={`${pad(index + 1)} of ${pad(catalog.length)}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line p-2">
            <Button href="/craft" size="sm" variant="ghost" icon={<ArrowLeft className="size-4" />}>
              All crafts
            </Button>
            <div className="flex items-center gap-2">
              <CraftActions entry={entry} />
              <div className="flex items-center">
                <Tooltip content={previous ? previous.name : "This is the first"}>
                  <Button
                    size="sm"
                    variant="secondary"
                    aria-label={previous ? `Previous: ${previous.name}` : "Previous"}
                    disabled={!previous}
                    onClick={() => previous && setSelectedComponent(previous.id)}
                    icon={<ArrowLeft className="size-4" />}
                  />
                </Tooltip>
                <div className="-ml-px flex">
                  <Tooltip content={next ? next.name : "This is the last"}>
                    <Button
                      size="sm"
                      variant="secondary"
                      aria-label={next ? `Next: ${next.name}` : "Next"}
                      disabled={!next}
                      onClick={() => next && setSelectedComponent(next.id)}
                      icon={<ArrowRight className="size-4" />}
                    />
                  </Tooltip>
                </div>
              </div>
            </div>
          </div>
          <PanelSection>
            <h1 className="flex items-center gap-3 font-sans text-2xl font-semibold tracking-tight">
              {entry.name}
              {entry.isNew && (
                <span className="bg-highlight px-2 py-1 font-mono text-label uppercase leading-none tracking-normal text-highlight-foreground">
                  New
                </span>
              )}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{entry.description}</p>
          </PanelSection>
        </Panel>

        <Showcase entry={entry} listings={main?.listings} />

        <Install entry={entry} leftover={install} />

        <Panel label={entry.featuresLabel} meta={`Total: ${pad(entry.features.length)}`}>
          <ul className="-mb-px grid md:grid-cols-2">
            {entry.features.map((feature, position) => (
              <li key={feature.title} className="flex gap-4 border-b border-line p-4 md:odd:border-r">
                <Label>{pad(position + 1)}</Label>
                <div>
                  <p className="text-sm">{feature.title}</p>
                  {feature.description && (
                    <p className="mt-1 text-xs text-muted-foreground">{feature.description}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Panel>

        {entry.props && (
          <Panel
            label="Props"
            meta={`Total: ${pad(entry.props.rows.length)}`}
            footer={entry.props.note ? <Label>{entry.props.note}</Label> : undefined}
          >
            <DataTable
              caption={`${entry.name} props`}
              columns={entry.props.columns}
              rows={entry.props.rows}
            />
          </Panel>
        )}
      </div>
    </main>
  );
}
