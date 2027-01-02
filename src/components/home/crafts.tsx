"use client";

import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { XIcon } from "@/components/brand-icons";
import { Annotation, Button, Label, Panel } from "@/components/ds";
import { CraftVideo } from "./craft-video";
import {
  AgentTrailPreview,
  BlossomFooterPreview,
  CardSpreadPreview,
  DitherFooterPreview,
  EmptyStatePreview,
  FeatureCardsPreview,
  FolderPreview,
  GraphLightPreview,
  LineLaptopPreview,
  SoftReaderPreview,
  MailboxPreview,
  MemoryBoardPreview,
  PrizeCardPreview,
  SeekPreviewPreview,
  SoftIconsPreview,
  SubscriptionCalendarPreview,
  TactileButtonPreview,
  UsageMeterPreview,
} from "@/components/craft-page/figures";

interface Demo {
  title: string;
  description: string;
  /** Recorded with the package-my-work skill; re-render from the .shot.json beside it. */
  video?: string;
  /** A live figure in place of a clip, e.g. a Stageshow walkthrough. */
  preview?: ReactNode;
  /** The entry this opens in `src/components/craft-page/catalog.tsx`, at /craft/<id>. */
  componentId: string;
  /** ISO date it was published. The list is shown newest first. */
  date: string;
  /** For a clip whose subject is colour itself; everything else is greyscale at rest. */
  inColour?: boolean;
  isNew?: boolean;
  /** The X post that announced it, without tracking parameters. */
  xPost?: string;
}

const demos: Demo[] = [
  {
    title: "Soft Reader",
    description: "a small card to read in, where each line shrinks and blurs away as it nears the top. Press the feather and it reads along with you.",
    preview: <SoftReaderPreview />,
    componentId: "soft-reader",
    date: "2027-01-02",
    isNew: true,
  },
  {
    title: "Line Laptop",
    description: "a laptop drawn in lines that types to itself: its keys sink under the pointer, a click ripples out, and your own keyboard plays it too.",
    preview: <LineLaptopPreview />,
    componentId: "line-laptop",
    date: "2026-12-26",
    isNew: true,
  },
  {
    title: "Subscription Calendar",
    description: "a month of subscriptions: open a day to pay its bill and get a receipt, hold to cancel, or add something new on an empty one.",
    preview: <SubscriptionCalendarPreview />,
    componentId: "subscription-calendar",
    date: "2026-12-26",
    isNew: true,
  },
  {
    title: "Card Spread",
    description: "a stack of photographs that spreads into an arc when you point at it. Press one and it flies up into a large preview.",
    preview: <CardSpreadPreview />,
    componentId: "card-spread",
    date: "2026-12-26",
    isNew: true,
  },
  {
    title: "Mailbox",
    description: "one button empties it: the letters fly out one by one, the envelope shuts and gets its tick, each with a sound.",
    preview: <MailboxPreview />,
    componentId: "mailbox",
    date: "2026-12-26",
    isNew: true,
  },
  {
    title: "Seek Preview",
    description: "how YouTube shows the frame before you seek: point at the bar for the frame and its time, or drag and pull up for a filmstrip.",
    preview: <SeekPreviewPreview />,
    componentId: "seek-preview",
    date: "2026-12-26",
    isNew: true,
  },
  {
    title: "Prize Card",
    description: "a reward you press and hold to claim, nine ways: screws come out, a vault swings open, foil scratches off, each with its own sounds.",
    preview: <PrizeCardPreview />,
    componentId: "prize-card",
    date: "2026-12-26",
    isNew: true,
  },
  {
    title: "Empty State",
    description: "small line drawings for pages with nothing on them yet: point at one and its cards fan out while the mark draws itself again.",
    preview: <EmptyStatePreview />,
    componentId: "empty-state",
    date: "2026-12-26",
    isNew: true,
  },
  {
    title: "Graph Light",
    description: "a line chart lit from inside: a light runs along it as it draws in, then pools under the point you read, through a dot screen.",
    preview: <GraphLightPreview />,
    componentId: "graph-light",
    date: "2026-12-20",
    isNew: true,
  },
  {
    title: "Folder",
    description: "a folder with its pictures tucked inside: point at it and the front tips forward, press it and they spread into a hand.",
    preview: <FolderPreview />,
    componentId: "folder",
    date: "2026-12-16",
    isNew: true,
  },
  {
    title: "Memory Board",
    description: "photographs scattered round a box and tied together with string: press one, or drag it onto the box, to see it there and hear it.",
    preview: <MemoryBoardPreview />,
    componentId: "memory-board",
    date: "2026-12-16",
    isNew: true,
  },
  {
    title: "Agent Trail",
    description: "the steps an agent works through as one quiet trail: done steps with their time, the current one branching into live sub-steps, an approval waiting to be pressed.",
    preview: <AgentTrailPreview />,
    componentId: "agent-trail",
    date: "2026-12-16",
    isNew: true,
  },
  {
    title: "Feature Cards",
    description: "eight leaning close-ups for a features grid: agents on a task, a prompt box, a voice note, a diff, under a design tool's eye.",
    preview: <FeatureCardsPreview />,
    componentId: "feature-cards",
    date: "2026-12-16",
    isNew: true,
  },
  {
    title: "Soft Icons",
    description: "twelve solid, round-edged icons that morph into their alternates: sound into mute, sun into moon, fire into water.",
    preview: <SoftIconsPreview />,
    componentId: "soft-icons",
    date: "2026-12-15",
    isNew: true,
  },
  {
    title: "Peek Card",
    description: "links that preview where they lead: one raised card that follows the pointer along the row and changes to fit each.",
    video: "/videos/demo/peek-card-8s.mp4",
    componentId: "peek-card",
    date: "2026-12-14",
    isNew: true,
  },
  {
    title: "Blossom Footer",
    description: "a footer under pixel-art cherry trees, with wind that comes in gusts and petals that ride it.",
    preview: <BlossomFooterPreview />,
    componentId: "blossom-footer",
    date: "2026-12-14",
    isNew: true,
  },
  {
    title: "Usage Meter",
    description: "a storage bar drawn in live dither, with a rescan that sweeps it and actions that dissolve a segment.",
    preview: <UsageMeterPreview />,
    componentId: "usage-meter",
    date: "2026-12-13",
    isNew: true,
  },
  {
    title: "Dither Footer",
    description: "a footer painted in dither pixels, with a moving landscape and butterflies that follow the pointer.",
    preview: <DitherFooterPreview />,
    componentId: "dither-footer",
    date: "2026-12-11",
    isNew: true,
  },
  {
    title: "App Icon Switcher",
    description: "pick an app's Home Screen icon on iOS and Android, with the Expo code to copy.",
    video: "/videos/demo/app-icon-switcher-13s.mp4",
    inColour: true,
    componentId: "app-icon-switcher",
    date: "2026-12-10",
    xPost: "https://x.com/ankit_twt/status/2128923412919955825",
    isNew: true,
  },
  {
    title: "Tactile Button",
    description: "a raised button whose surface presses while the label stays still, with loading and success states.",
    preview: <TactileButtonPreview />,
    componentId: "tactile-button",
    date: "2026-12-04",
    xPost: "https://x.com/ankit_twt/status/2128899912893190441",
    isNew: true,
  },
  {
    title: "Comet Text",
    description: "streaming text led by a block, with a trail of thinning bars that resolve into the letters.",
    video: "/videos/demo/comet-text-5s.mp4",
    componentId: "comet-text",
    date: "2026-12-01",
    isNew: true,
  },
  {
    title: "Dia Footer",
    description: "a rubber-band footer whose columns of colour stretch up as you pull past the end.",
    video: "/videos/demo/dia-footer-7s.mp4",
    componentId: "dia-footer",
    date: "2026-12-01",
    xPost: "https://x.com/ankit_twt/status/2128387720187969942",
    inColour: true,
    isNew: true,
  },
  {
    title: "Dia Text",
    description: "text written in by a sweeping band of colour.",
    video: "/videos/demo/dia-text-7s.mp4",
    componentId: "dia-text",
    date: "2026-11-30",
    inColour: true,
    isNew: true,
  },
  {
    title: "Package My Work",
    description: "a Claude Code skill that records UI work as a crisp, shareable clip.",
    // Rendered by the skill itself
    video: "/videos/demo/package-my-work.mp4",
    componentId: "package-my-work",
    date: "2026-11-26",
  },
  {
    title: "Family Style Modal",
    description: "a multi-step modal that morphs between its steps.",
    video: "/videos/demo/family-style-modal-11s.mp4",
    componentId: "family-style-modal",
    date: "2025-11-10",
  },
  {
    title: "Origin Aware Card",
    description: "cards that expand from where they sit and fold back into place.",
    video: "/videos/demo/origin-aware-cards-11s.mp4",
    componentId: "origin-aware-cards",
    date: "2025-11-10",
  },
];

// Sorted here so a new entry can be added anywhere in the list above
const newestFirst = [...demos].sort((a, b) => b.date.localeCompare(a.date));

const pad = (value: number) => String(value).padStart(2, "0");

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });

/**
 * Crafts as a column of figures, newest first: the clip on a full-width
 * stage, then two ruled caption rows (figure number and title, date and link).
 */
export function Crafts() {
  return (
    <Panel
      id="craft"
      annotation={<Annotation side="left">try these</Annotation>}
      label="Craft"
      meta={`Total: ${pad(newestFirst.length)}`}
      footer={
        <>
          <Button href="/craft" size="sm" variant="ghost" icon={<ArrowRight className="size-4" />}>
            All crafts
          </Button>
        </>
      }
    >
      {newestFirst.map((demo, index) => (
        <article key={demo.componentId} className="media-mono-group">
          {/* Hatched band between figures, like the margin between drawings */}
          {index > 0 && <div aria-hidden className="h-6 border-y border-line bg-hatch" />}
          {demo.preview ??
            (demo.video && <CraftVideo src={demo.video} label={`${demo.title} demo`} inColour={demo.inColour} />)}
          {/* On a phone the date takes its own row: beside it, two buttons ran past the edge of the sheet */}
          <div className="flex flex-wrap border-t border-line">
            <div className="flex w-full shrink-0 items-center whitespace-nowrap border-b border-line px-3 py-3 sm:w-32 sm:border-b-0 sm:border-r sm:px-4 sm:py-4">
              <Label>Fig.{pad(index + 1)}</Label>
            </div>
            <h3 className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 p-4 font-sans text-sm">
              <span>
                <span className="font-semibold">{demo.title}</span>
                <span className="text-muted-foreground"> – {demo.description}</span>
              </span>
              {demo.isNew && (
                <span className="shrink-0 bg-highlight px-1 py-0.5 font-mono text-label uppercase leading-none text-highlight-foreground">
                  New
                </span>
              )}
            </h3>
          </div>
          {/* On a phone the date takes its own row: beside it, two buttons ran past the edge of the sheet */}
          <div className="flex flex-wrap border-t border-line">
            <div className="flex w-full shrink-0 items-center whitespace-nowrap border-b border-line px-3 py-3 sm:w-32 sm:border-b-0 sm:border-r sm:px-4 sm:py-4">
              <Label>{formatDate(demo.date)}</Label>
            </div>
            <div className="flex items-center border-r border-line px-2">
              <Button
                href={`/craft/${demo.componentId}`}
                size="sm"
                variant="ghost"
                aria-label={`Get the code for ${demo.title}`}
                icon={<ArrowUpRight className="size-4" />}
              >
                Get the code
              </Button>
            </div>
            {demo.xPost && (
              <div className="flex items-center border-r border-line px-2">
                <Button
                  href={demo.xPost}
                  size="sm"
                  variant="ghost"
                  aria-label={`View the ${demo.title} post on X`}
                  icon={<XIcon className="size-4" />}
                >
                  View post
                </Button>
              </div>
            )}
          </div>
        </article>
      ))}
    </Panel>
  );
}
