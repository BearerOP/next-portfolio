"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { EmptyState, type EmptyDrawingName } from "@/components/craft/empty-state";
import { Button, Label, Segmented } from "@/components/ds";
import { cn } from "@/lib/utils";

interface Page {
  drawing: EmptyDrawingName;
  /** One word for it, where there is no room for the title. */
  name: string;
  title: string;
  text: string;
  action: string;
}

/** Six pages of an uptime monitor with nothing on them yet. The first four stand for the craft in lists. */
const pages: readonly Page[] = [
  {
    drawing: "monitors",
    name: "Monitors",
    title: "Add your first monitor",
    text: "Give it an address. It is checked around the clock, and its history builds up here.",
    action: "Add monitor",
  },
  {
    drawing: "incidents",
    name: "Incidents",
    title: "No incidents yet",
    text: "When a monitor goes down it is listed here, with who was told and who is on it.",
    action: "Send a test alert",
  },
  {
    drawing: "search",
    name: "Search",
    title: "No monitor matches",
    text: "Try another name or address, or take a filter away.",
    action: "Show all",
  },
  {
    drawing: "status",
    name: "Status",
    title: "Show people your status",
    text: "A public page with the services you pick and how they have been doing.",
    action: "New page",
  },
  {
    drawing: "team",
    name: "Team",
    title: "You are not in a team yet",
    text: "An admin can add you to one. Its monitors and incidents then show up here.",
    action: "Ask an admin",
  },
  {
    drawing: "missing",
    name: "Missing",
    title: "This page does not exist",
    text: "It may have been deleted, or the address has a typo in it.",
    action: "Back to monitors",
  },
];

export const mainPages = pages.slice(0, 4);

/** Fans one drawing out after another until the visitor points at one; null while none is out. */
export function useTour(count: number) {
  const [at, setAt] = useState<number | null>(null);
  const [touring, setTouring] = useState(true);
  useEffect(() => {
    if (!touring || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let step = 0;
    const timer = window.setInterval(() => setAt(step++ % count), 1600);
    return () => window.clearInterval(timer);
  }, [count, touring]);
  return {
    at,
    /** For `onPointerEnter`. A finger landing to scroll past is not pointing, and with no hover the tour is all a phone gets. */
    stop: (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      setTouring(false);
      setAt(null);
    },
  };
}

/** Draws a mark again under a pointer that is already on it, where `active` changes nothing. */
function redraw(button: HTMLElement) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  button
    .closest(".es-state")
    ?.querySelector(".es__mark")
    ?.animate(
      [
        { strokeDasharray: "1 1", strokeDashoffset: 1 },
        { strokeDasharray: "1 1", strokeDashoffset: 0 },
      ],
      { duration: 560, easing: "cubic-bezier(.65,0,.35,1)" }
    );
}

const sizes = [
  { value: "60", label: "Small" },
  { value: "76", label: "Medium" },
  { value: "104", label: "Large" },
] as const;
const aligns = [
  { value: "start", label: "Start" },
  { value: "center", label: "Centre" },
] as const;
const actions = [
  { value: "on", label: "On" },
  { value: "off", label: "Off" },
] as const;

/** Six empty pages side by side. Point at one, or press its button, and its drawing plays. */
export function EmptyStateDemo() {
  const [size, setSize] = useState<(typeof sizes)[number]["value"]>("76");
  const [align, setAlign] = useState<(typeof aligns)[number]["value"]>("start");
  const [action, setAction] = useState<(typeof actions)[number]["value"]>("on");
  // The drawings held open: by a button inside one, or all of them by Play
  const [playing, setPlaying] = useState<readonly EmptyDrawingName[]>([]);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const play = (names: readonly EmptyDrawingName[]) => {
    window.clearTimeout(timer.current);
    setPlaying(names);
    timer.current = window.setTimeout(() => setPlaying([]), 1100);
  };

  return (
    <div className="w-full">
      <ul className="-mb-px -mr-px grid sm:grid-cols-2">
        {pages.map((page) => (
          <li
            key={page.drawing}
            className={cn("flex border-b border-r border-line p-6 font-sans sm:p-8", align === "center" && "justify-center")}
          >
            <EmptyState
              drawing={page.drawing}
              title={page.title}
              size={Number(size)}
              align={align}
              as="h3"
              active={playing.includes(page.drawing)}
              className="empty-sheet"
              action={
                action === "on" && (
                  <Button
                    size="sm"
                    onClick={(event) => {
                      play([page.drawing]);
                      redraw(event.currentTarget);
                    }}
                  >
                    {page.action}
                  </Button>
                )
              }
            >
              {page.text}
            </EmptyState>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-end gap-x-6 gap-y-4 border-t border-line p-4">
        <div className="flex flex-col items-start gap-2">
          <Label>Size</Label>
          <Segmented aria-label="Size of the drawing" options={sizes} value={size} onChange={setSize} />
        </div>
        <div className="flex flex-col items-start gap-2">
          <Label>Align</Label>
          <Segmented aria-label="Alignment" options={aligns} value={align} onChange={setAlign} />
        </div>
        <div className="flex flex-col items-start gap-2">
          <Label>Button</Label>
          <Segmented aria-label="Button" options={actions} value={action} onChange={setAction} />
        </div>
        <div className="ml-auto">
          <Button size="sm" onClick={() => play(pages.map(({ drawing }) => drawing))}>
            Play all
          </Button>
        </div>
      </div>
    </div>
  );
}
