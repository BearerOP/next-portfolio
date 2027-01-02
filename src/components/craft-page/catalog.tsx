import type { ReactNode } from "react";
import { FamilyStyleModal } from "@/components/craft/family-style-modal";
import { OriginAwareCards } from "@/components/craft/origin-aware-cards";
import { PackageMyWork } from "@/components/craft/package-my-work";
import { CraftVideo } from "@/components/home/craft-video";
import * as snippets from "@/components/craft/snippets";
import { CometTextDemo } from "./comet-text-demo";
import { DiaTextDemo } from "./dia-text-demo";
import { DitherFooterDemo } from "./dither-footer-demo";
import { PeekCardDemo } from "./peek-card-demo";
import { AgentTrailDemo } from "./agent-trail-demo";
import { EmptyStateDemo } from "./empty-state-demo";
import { FeatureCardsDemo } from "./feature-cards-demo";
import { FolderDemo } from "./folder-demo";
import { GraphLightDemo } from "./graph-light-demo";
import { CardSpreadDemo } from "./card-spread-demo";
import { LineLaptopDemo } from "./line-laptop-demo";
import { MailboxDemo } from "./mailbox-demo";
import { MemoryBoardDemo } from "./memory-board-demo";
import { PrizeCardDemo } from "./prize-card-demo";
import { SeekPreviewDemo } from "./seek-preview-demo";
import { SoftIconsDemo } from "./soft-icons-demo";
import { SoftReaderDemo } from "./soft-reader-demo";
import { StretchyFooterDemo } from "./stretchy-footer-demo";
import { SubscriptionCalendarDemo } from "./subscription-calendar-demo";
import { TactileButtonDemo } from "./tactile-button-demo";
import { BlossomFooterDemo } from "./blossom-footer-demo";
import { ToastDemo } from "./toast-demo";
import { UsageMeterDemo } from "./usage-meter-demo";

export interface CraftStep {
  title: string;
  /** Explanatory sentence under the title. */
  body?: string;
  /** A single listing or command. */
  code?: string;
  /** Usage and full source, shown as two tabs. */
  listings?: { usage: string; source: string };
  /** A step the shadcn CLI cannot do (a binary file, global CSS), shown under the install command too. */
  withCommand?: true;
}

export interface CraftEntry {
  id: string;
  name: string;
  category: string;
  /** Its main file, for "Open in GitHub": a name in src/components/craft, or a path from the repository root. */
  sourceFile: string;
  /** Marks a recent addition in the index and on the home page. */
  isNew?: boolean;
  /** The X post that announced it, without tracking parameters. */
  xPost?: string;
  description: string;
  demo: ReactNode;
  /** `centered` puts the demo in the middle of a hatched stage; `fill` gives it the whole stage inside the panel's padding; `bleed` runs it to the panel's edges. */
  stage: "centered" | "fill" | "bleed";
  steps: readonly CraftStep[];
  featuresLabel: string;
  features: readonly { title: string; description?: string }[];
  props?: { columns: readonly string[]; rows: readonly (readonly string[])[]; note?: string };
}

// Newest first: add a new entry at the top
export const catalog: readonly CraftEntry[] = [
  {
    id: "soft-reader",
    name: "Soft Reader",
    category: "Scroll",
    sourceFile: "soft-reader.tsx",
    isNew: true,
    description:
      "A small card to read in. Each line shrinks, blurs and fades as it nears the top, so what you have read drifts off instead of being cut, and the next lines come up out of nothing behind the buttons. Press the feather and it reads along at a slow pace",
    demo: <SoftReaderDemo />,
    stage: "bleed",
    steps: [
      {
        title: "Copy and paste the following code into your project.",
        body: "One file. No dependencies beyond React, no Tailwind and no sound files needed. It takes the font around it.",
        listings: { usage: snippets.softReaderUsage, source: snippets.softReaderSource },
      },
    ],
    featuresLabel: "Features",
    features: [
      { title: "Line by line", description: "Paragraphs are cut where the browser wraps them, and every line is drawn by where it stands. A tall paragraph is soft at its top and clear at its foot" },
      { title: "In proportion", description: "The blur follows the card's height and the shrink follows its width, so it is as soft at 300px as at 480px. Two props turn each one up, down or off" },
      { title: "Clear where you start", description: "At the very beginning and the very end nothing is leaving, so nothing is soft. Both come in over the first lines you scroll" },
      { title: "Reads along", description: "The feather scrolls at half a line a second, between pixels so it glides. It stops as soon as you scroll, press or type" },
      { title: "Keeps your place", description: "Each page is left where you were in it, and is there when you come back" },
      { title: "Accessible", description: "The text stays real text, to select, search and read out. The tabs take the arrow keys, and reduced motion keeps the fade but drops the blur and the shrink" },
    ],
    props: {
      columns: ["Prop", "Type", "Default", "Description"],
      rows: [
        ["pages", "SoftReaderPage[]", "required", "id, label, icon and paragraphs for each. One page on its own has no tabs"],
        ["blur", "number", "1", "How much a line blurs as it leaves. 0 is none, 2 is twice as much"],
        ["shrink", "number", "1", "How much a line shrinks as it leaves, the same way"],
        ["align", '"left" | "center" | "right"', "center", "The side lines gather to as they shrink. The text itself always reads from the left"],
        ["pace", "number", "0.5", "Lines a second when it reads along"],
        ["start", "number", "0", "Lines already read when it opens, on the first page"],
        ["still", "boolean", "false", "Leaves out the feather"],
        ["muted", "boolean | () => boolean", "false", "No sound. A function is asked before each one"],
        ["theme", '"auto" | "light" | "dark"', "auto", "auto is dark under a .dark class and light otherwise"],
      ],
      note: "It fills the width it is given, up to 26rem. Set --srd-ratio for another shape (the default is 490/515), and --srd-card and --srd-ink for its colours. SOFT_READER_ICONS holds the pictures for the tabs: book, talk, star and feather.",
    },
  },
  {
    id: "line-laptop",
    name: "Line Laptop",
    category: "Illustration",
    sourceFile: "line-laptop.tsx",
    isNew: true,
    description:
      "An open laptop drawn in thin lines that types to itself. Keys sink under the pointer and leave a dark trail as they come back up, and a click sends a ripple out from its key. Type on your own keyboard and the same keys go down",
    demo: <LineLaptopDemo />,
    stage: "bleed",
    steps: [
      {
        title: "Copy and paste the following code into your project.",
        body: "One file. No dependencies beyond React, no Tailwind, no pictures and no sound files needed. Set --lap-paper to the colour it stands on, in both themes; var(--background) is shadcn's.",
        listings: { usage: snippets.lineLaptopUsage, source: snippets.lineLaptopSource },
      },
    ],
    featuresLabel: "Features",
    features: [
      { title: "Real keys, really pressed", description: "54 of them, each drawn as a block with a height. Pressing one makes the block shorter; nothing is faked with a shift or a scale" },
      { title: "A trail, then a ripple", description: "A key's line darkens as it goes down and fades after it has come back up. A click runs outward from key to key and loses strength on the way" },
      { title: "It types like a person", description: "A word at a time, with a longer pause after a space and a comma. It stops when you touch it and goes on when you leave" },
      { title: "Your keyboard, too", description: "While it is on screen, the keys you press go down on the drawing. What you write in a field is left alone" },
      { title: "Still when nothing moves", description: "Frames are drawn only while a key is moving, and never off screen or in a hidden tab" },
      { title: "Accessible", description: "One picture with a name to a screen reader. Reduced motion stops the typing and the ripple; the keys still answer the pointer" },
    ],
    props: {
      columns: ["Prop", "Type", "Default", "Description"],
      rows: [
        ["text", "string", "hello there, nice to meet you.", "What it types to itself. An empty one keeps it still"],
        ["intensity", "number", "2.6", "How far the pointer and a click reach, from 0 to 5"],
        ["onKey", "(name | null) => void", "-", "The key that is touched or pressed; null when none is"],
        ["listen", "boolean", "true", "The visitor's own keyboard presses the drawn keys"],
        ["muted", "boolean | () => boolean", "false", "No knock on a click. A function is asked before each one"],
        ["theme", '"auto" | "light" | "dark"', "auto", "auto is dark under a .dark class and light otherwise"],
        ["label", "string", "own words", "What it is, for screen readers"],
      ],
      note: "It takes the width it is given and keeps its shape. Colours are variables, set through style: --lap-paper fills the shapes and should match what is behind it, --lap-line and --lap-faint are the outlines and the lines inside them, --lap-ink is a pressed key.",
    },
  },
  {
    id: "subscription-calendar",
    name: "Subscription Calendar",
    category: "Calendar",
    sourceFile: "subscription-calendar.tsx",
    isNew: true,
    description:
      "A month of subscriptions, each on the day it is charged. Open a day and its tile stretches into the bill while the logo flies along: pay it and a receipt slides out and gets stamped, or hold to cancel. An empty day opens into what you can add",
    demo: <SubscriptionCalendarDemo as="h3" />,
    stage: "bleed",
    steps: [
      { title: "Install dependencies", code: "npm install motion" },
      {
        title: "Copy and paste the following code into your project.",
        body: "Four files side by side: the calendar, its dates and rules, the example services and the sounds. No Tailwind and no sound files needed. The services, prices and dates are examples; pass your own.",
        listings: { usage: snippets.subscriptionCalendarUsage, source: snippets.subscriptionCalendarSource },
      },
    ],
    featuresLabel: "Features",
    features: [
      { title: "The tile becomes the card", description: "Only the empty shape stretches and only the logo flies. The words are never scaled: they fade in where they belong once the card is there" },
      { title: "Pay and get a receipt", description: "It slides out from under the card and is stamped Paid. The day gets a tick, and the next months show the same bill still to pay" },
      { title: "Cancelling, as it really goes", description: "Hold the button, or press it twice, so it cannot be a slip. A month that is paid for runs to its end and can be kept; one that is not is never charged. Undo takes back the last change" },
      { title: "Add on the day you want", description: "Press an empty day and pick a service. It is paid at once and comes back on that day every month, or on the last one of a shorter month" },
      { title: "A year ahead", description: "Turn the months and the tiles slide to where their day is next. The total counts to its new value" },
      { title: "Two layouts", description: "The month over the days, or beside them for a wide, low box. It follows the width of its box, not of the window" },
      { title: "Accessible", description: "Every day says its service, price and whether it is paid. The card is a modal dialog: Escape closes it and the focus returns to the day. Holding works with Enter and Space. Reduced motion keeps the fades only" },
    ],
    props: {
      columns: ["Prop", "Type", "Default", "Description"],
      rows: [
        ["today", "string", "2026-12-12", "Today, as year-month-day. The calendar opens on its month. Read once"],
        ["subscriptions", "{ id, day, since, paid? }[]", "seven examples", "What is subscribed to at the start: the service's id, the day it is charged, its first month as \"2026-03\", and whether this month is paid"],
        ["services", "{ id, name, plan, price, colour, ink, dark?, path }[]", "eleven examples", "Everything that can be subscribed to. path is the logo, one SVG path in a box of 24 by 24; dark is the colour and ink for a dark theme"],
        ["onChange", "({ type, id, date }) => void", "-", "type is add, pay, cancel or keep"],
        ["onUndo", "({ type, id, date }) => void", "-", "The change that was taken back"],
        ["currency, locale", "string", "EUR, en-GB", "How amounts, months and weekdays are written"],
        ["layout", '"stacked" | "side"', "stacked", "side puts the month and the total beside the days; under 34rem it stacks them anyway"],
        ["muted", "boolean | () => boolean", "false", "No sound. A function is asked before each one"],
        ["theme", '"auto" | "light" | "dark"', "auto", "auto is dark under a .dark class and light otherwise"],
        ["as", '"h2" | "h3" | "h4" | "p"', "h2", "The element of the month's name"],
      ],
      note: "One subscription a day: where two would meet, one moves to the nearest free day before. Nothing is charged and nothing is saved; use onChange for that. To start over, give it a new key. It takes the font around it and has no background of its own. Colours are variables, set through style: --rc-ink, --rc-muted, --rc-tile, --rc-chip, --rc-dim and more, and --rc-mono for the receipt's font. The example logos are from Simple Icons and belong to their owners.",
    },
  },
  {
    id: "card-spread",
    name: "Card Spread",
    category: "Media",
    sourceFile: "card-spread.tsx",
    isNew: true,
    description:
      "A stack of pictures that spreads into an arc when you point at it. The card under the pointer rises along its own tilt, with its number over it. Press it and it flies up into a large preview, turning upright and uncovering what the card cut off, then goes back the same way",
    demo: <CardSpreadDemo />,
    stage: "bleed",
    steps: [
      {
        title: "Copy and paste the following code into your project.",
        body: "One file. No dependencies beyond React, and no Tailwind needed. Give it pictures of your own; the small copy is for the card, and full, if you have one, for the preview.",
        listings: { usage: snippets.cardSpreadUsage, source: snippets.cardSpreadSource },
      },
    ],
    featuresLabel: "Features",
    features: [
      { title: "One arc", description: "Every card turns around the same point far below the stack, so the outer ones lean more and sit lower. The inner cards leave first" },
      { title: "One picture, card to preview", description: "The large picture starts exactly as the card looks, in its place, tilt, crop and corners. Nothing is swapped on the way up or down" },
      { title: "Turn to the next", description: "Arrow keys, the buttons or a swipe. Closing goes back into the card you ended on, not the one you came from" },
      { title: "Fits its box", description: "Every measure follows the card's width, and that follows the box. On a phone the cards also sit closer together, so they stay large enough to press" },
      { title: "Works by touch", description: "The first tap spreads the stack, the next one opens a card, and a tap somewhere else gathers them again" },
      { title: "Accessible", description: "The stack is one stop for the keyboard until it spreads, then every card is. The preview is a modal dialog: Escape closes it and the focus returns to the card. Reduced motion skips the flight" },
    ],
    props: {
      columns: ["Prop", "Type", "Default", "Description"],
      rows: [
        ["cards", "{ src, full?, alt? }[]", "-", "The pictures, left to right. The middle one is on top"],
        ["label", "string", "Pictures", "What they are, for screen readers"],
        ["size", "number", "200", "A card's widest, in pixels; it is 3 by 4"],
        ["angle", "number", "8.5", "The turn from one card to the next, in degrees"],
        ["pivot", "number", "4.5", "How far down the point they turn around is, in card heights. Further makes a flatter arc"],
        ["defaultOpen", "boolean", "false", "Starts spread out"],
        ["numbers", "boolean", "true", "The number over a raised card, and in the preview"],
        ["onPreview", "(index | null) => void", "-", "The preview opened on a card, turned to another, or closed"],
      ],
    },
  },
  {
    id: "mailbox",
    name: "Mailbox",
    category: "Feedback",
    sourceFile: "mailbox.tsx",
    isNew: true,
    description:
      "A full mailbox and one thing to do about it. Press the button and the letters fly out one by one, the envelope shuts, and the bubble on its corner turns from an alarm to a tick, each with a sound of its own",
    demo: <MailboxDemo as="h3" />,
    stage: "bleed",
    steps: [
      {
        title: "Copy and paste the following code into your project.",
        body: "One file. No dependencies beyond React, no Tailwind and no sound files needed.",
        listings: { usage: snippets.mailboxUsage, source: snippets.mailboxSource },
      },
    ],
    featuresLabel: "Features",
    features: [
      { title: "Five letters, five flights", description: "Each drifts its own way and turns as it goes, the next one leaving before the last is out of sight" },
      { title: "Sounds made on the spot", description: "Paper sliding out and off through the air, a little higher with each letter, then the flap landing and two soft notes. Web Audio, no files" },
      { title: "It shuts", description: "The open flap folds flat before the closed one comes down, so the envelope reads as one thing moving" },
      { title: "Accessible", description: "The new title is announced, the button keeps the focus and says it is done, and the drawing is hidden from screen readers. Reduced motion skips the flight and keeps the sound of it shutting" },
    ],
    props: {
      columns: ["Prop", "Type", "Default", "Description"],
      rows: [
        ["onEmpty", "() => void", "-", "The button was pressed. To fill the mailbox again, give it a new key"],
        ["title, text", "string", "own words", "The title and the line under it, while there is mail"],
        ["emptyTitle, emptyText", "string", "own words", "The same two, once it is empty"],
        ["prompt, emptyPrompt", "string", "Empty mailbox, Emptied", "What the button says, before and after"],
        ["muted", "boolean | () => boolean", "false", "No sound. A function is asked before each one"],
        ["theme", '"auto" | "light" | "dark"', "auto", "auto is dark under a .dark class and light otherwise"],
        ["as", '"h2" | "h3" | "h4" | "p"', "h2", "The title's element"],
      ],
      note: "It takes the font around it and has no background of its own. Colours are variables, set through style: --mbx-accent, --mbx-ink, --mbx-muted, and --mbx-edge, --mbx-face, --mbx-flap, --mbx-inside and --mbx-paper for the envelope.",
    },
  },
  {
    id: "seek-preview",
    name: "Seek Preview",
    category: "Media",
    sourceFile: "seek-preview.tsx",
    isNew: true,
    description:
      "How YouTube shows the frame before you seek, rebuilt and with its workings on show. Point at the red bar and the frame, its time and the way to precise seeking rise over the pointer. The frames come from storyboards, sheets of small pictures made from the video, so nothing is seeked until you let go",
    demo: <SeekPreviewDemo />,
    stage: "bleed",
    steps: [
      {
        title: "Make the storyboards.",
        body: "Two levels: one sheet of tiny frames for the whole video, and as many sheets of larger ones as it needs. The numbers in the commands are the ones the component asks for: seconds between frames, their size, columns by rows. No storyboards? Leave frames out and a hidden copy of the video stands in for them.",
        code: 'ffmpeg -i film.mp4 -vf "fps=1/2,scale=80:45,tile=10x8" -frames:v 1 small.png\nffmpeg -i film.mp4 -vf "fps=1,scale=320:180,tile=5x5" large-%d.png',
        withCommand: true,
      },
      {
        title: "Copy and paste the following code into your project.",
        body: "One file. No dependencies beyond React, and no Tailwind needed. In the mini layout the card rises about 180px above the player, so leave it room and do not clip it.",
        listings: { usage: snippets.seekPreviewUsage, source: snippets.seekPreviewSource },
      },
    ],
    featuresLabel: "Features",
    features: [
      { title: "The real mechanism", description: "A time becomes a sheet, a row and a column, and that square slides behind a window. Nothing is decoded, so it works over a part of the video that has not loaded" },
      { title: "Blurry first, then sharp", description: "The sheet of tiny frames covers the whole video and arrives on the first hover. The sharp sheet for that part is fetched when the pointer rests" },
      { title: "Pull up for precise seeking", description: "Drag, then pull up: the bar gives way to a filmstrip you hold and slide, a frame for every second. Push back down to leave it" },
      { title: "Lands when you let go", description: "Dragging moves the playhead and leaves the video alone until you release. If the browser takes the drag over, to scroll the page, the playhead goes back" },
      { title: "Two layouts, or neither", description: "The player as YouTube has it, or a mini player with chapters and the video as its thumbnail. SeekTimeline is the bar and the card alone, for a player of your own" },
      { title: "Works without storyboards", description: "A second, hidden copy of the video is moved to the moment instead, one seek at a time, always to where the pointer is by then. Slower, but there is nothing to build" },
      { title: "Accessible", description: "One slider that says its time and chapter. Arrows move five seconds, Page Up and Page Down a chapter, Home and End to the ends. A finger can drag it and still scroll the page. Reduced motion keeps the fades only" },
    ],
    props: {
      columns: ["Prop", "Type", "Default", "Description"],
      rows: [
        ["src, title", "string", "-", "The video, and its name"],
        ["chapters", "{ title, start }[]", "-", "Where each one starts, in seconds. The first should start at 0"],
        ["frames", "{ src, columns, rows, interval, width, height, count? } | []", "-", "The storyboard, or a list of them from the smallest frames to the largest. src can be a list of sheets, in order. Left out, a hidden copy of the video is used"],
        ["layout", '"video" | "mini"', "video", "The bar along the bottom of the video, or a small player"],
        ["duration", "number", "from the video", "In seconds, so the timeline is right before the video has loaded"],
        ["defaultTime", "number", "0", "Where the video starts"],
        ["poster", "string", "-", "A picture until the video has one"],
        ["muted", "boolean", "false", "Starts without sound"],
        ["onPreview", "({ time, sheets }) => void", "-", "Told what the card shows as it changes, and which sheets have loaded"],
      ],
      note: "SeekTimeline takes video (a ref to your own video element), chapters, frames, duration, defaultTime, label and onPreview. frameAt(frames, time) returns the frame's index, sheet, column, row and the CSS that shows it, for a card of your own. Colours are variables, set through style: --sp-accent, --sp-surface, --sp-text, --sp-muted, --sp-rest, --sp-ahead, --sp-hair, and --sp-card for the card's width. It turns dark under a .dark class.",
    },
  },
  {
    id: "prize-card",
    name: "Prize Card",
    category: "Feedback",
    sourceFile: "prize-card.tsx",
    isNew: true,
    description:
      "A reward you press and hold to claim. The button fills while something on the card gives way: screws come out, reels land, a vault swings open, foil is scratched off. Let go early and it undoes itself. Nine prizes, one card, each with sounds of its own",
    demo: <PrizeCardDemo />,
    stage: "bleed",
    steps: [
      {
        title: "Copy and paste the following code into your project.",
        body: "Three files side by side: the card, its sounds and its styles. No dependencies beyond React, no audio files, no pictures, and no Tailwind needed. Give the box round the card some room and overflow: clip, since the confetti flies 80px past its edges.",
        listings: { usage: snippets.prizeCardUsage, source: snippets.prizeCardSource },
      },
    ],
    featuresLabel: "Features",
    features: [
      { title: "Nine prizes", description: "Rattle, Unscrew, Slam, Reels, Vault, Scratch, Ticket, Envelope and Holo. The card, the hold and the words are the same; what stands between you and the prize is not" },
      { title: "Let go and it undoes itself", description: "The whole prize follows one number from 0 to 1. Released early it runs back about three times as fast as it came, so changing your mind is quick. Foil that is scratched stays scratched" },
      { title: "Sounds that follow the hand", description: "The clinks come quicker as the plate shakes harder, the reels tick with every sign that passes, the foil is louder the faster you scratch, and the slam lands with the plate" },
      { title: "Made, not recorded", description: "Every sound is a few tones and bursts of filtered noise made with Web Audio, a little different each time. There is nothing to download, and muted turns it all off" },
      { title: "Confetti you can hear", description: "Paper thrown hard, stopped by the air and turning as it falls, with a soft pop and the tick of it coming down. It is drawn on a canvas that stops when the last bit is gone" },
      { title: "By hand, too", description: "Scratch the foil with a pointer or a finger, or pull the ticket's stub off. The holo card leans to the pointer" },
      { title: "Any amount", description: "It takes the amount as you write it. A long one is set smaller to fit, the reels grow to one for each letter, and the bubble on the envelope carries your currency" },
      { title: "Accessible", description: "Hold Space or Enter from the keyboard; a screen reader's press claims at once, and the new words are announced. A tap says to press and hold. Reduced motion keeps the hold and drops the shaking, the spinning and the confetti" },
    ],
    props: {
      columns: ["Prop", "Type", "Default", "Description"],
      rows: [
        ["variant", '"rattle" | "unscrew" | "slam" | "reels" | "vault" | "scratch" | "ticket" | "envelope" | "holo"', "rattle", "What is between the visitor and the prize"],
        ["amount", "string", "$100", "The prize, as it is written"],
        ["title, note", "string", "own words", "The heading and the line under it, before the claim"],
        ["claimedTitle, claimedNote", "string", "own words", "The same two, after it"],
        ["prompt", "string", "Hold to claim", "What the button says; Scratch says it can be done by hand"],
        ["code", "string", "WELCOME 100", "The code on the back of the holo card"],
        ["tone", '"auto" | "dark" | "light"', "auto", "auto is dark under a .dark class and light otherwise; the other two hold it, whatever your theme"],
        ["muted", "boolean | () => boolean", "false", "No sound. A function is asked before each one"],
        ["onClaim", "() => void", "-", "Called once, when the prize is claimed"],
        ["as", '"h2" | "h3" | "h4" | "p"', "h3", "The title's element"],
      ],
      note: "PRIZE_VARIANTS lists the nine names. To start over, give the card a new key. Set --font-prize to the font you want (the system's, unless you do); the one here is Plus Jakarta Sans. Browsers keep a page silent until it has been touched, so on a phone the very first hold may make no sound if nothing was tapped before it.",
    },
  },
  {
    id: "empty-state",
    name: "Empty State",
    category: "Feedback",
    sourceFile: "empty-state.tsx",
    isNew: true,
    description:
      "What a page shows while it has nothing to list: a small line drawing three cards deep, what belongs here, and the one thing to do next. Point at it and the cards fan out while the mark on the front draws itself again. Made for Avadhi, my uptime monitor",
    demo: <EmptyStateDemo />,
    stage: "bleed",
    steps: [
      {
        title: "Copy and paste the following code into your project.",
        body: "One file: the drawings in SVG and their styles. No dependencies beyond React, and no Tailwind needed.",
        listings: { usage: snippets.emptyStateUsage, source: snippets.emptyStateSource },
      },
    ],
    featuresLabel: "Features",
    features: [
      { title: "Six drawings", description: "Monitors, incidents, search, a status page, a team, and a page that is missing. Each is one outline stacked three deep, with its details on the front card only" },
      { title: "It fans out", description: "Under the pointer the back and front cards part with a little give, and the mark takes its colour as it draws itself again. It closes faster, and without the give" },
      { title: "Draw your own", description: "A drawing is two SVG paths, an edge and a mark, in a box 50 by 56. The stacking, the lean and the motion come with it" },
      { title: "One thing to do", description: "A title, a sentence and room for one button or link. Leave the button out when the visitor cannot do anything about it" },
      { title: "Takes your colours", description: "The lines follow the text colour and the cards take the page's, through --es-page. The accent is a variable or a prop; incidents use a warning yellow" },
      { title: "Play it yourself", description: "active holds the stack open, so a drawing can play without a pointer: on a phone, or when a search comes back empty" },
      { title: "Accessible", description: "The drawing is hidden from screen readers, and the title is a heading at the level you choose. Reduced motion keeps the colour and drops the movement" },
    ],
    props: {
      columns: ["Prop", "Type", "Default", "Description"],
      rows: [
        ["drawing", "name | { outline, mark, accent? }", "-", "monitors, incidents, search, status, team or missing, or two paths of your own"],
        ["title", "string", "-", "What is missing, or what to do first"],
        ["children", "ReactNode", "-", "What belongs here, in a sentence or two"],
        ["action", "ReactNode", "-", "A button or a link"],
        ["align", '"start" | "center"', "start", "Which edge the drawing and the words share"],
        ["size", "number", "76", "The drawing's width in pixels"],
        ["accent", "string", "teal", "The colour the mark takes; incidents are yellow unless you set it"],
        ["active", "boolean", "false", "Holds the drawing fanned out; turning it on plays it"],
        ["as", '"h1" | "h2" | "h3" | "p"', "h2", "The title's element"],
      ],
      note: "EmptyDrawing is the drawing alone and takes drawing, size, accent, active, className and style. Set --es-page to the colour of your page, on the component or anywhere above it (white, and near black under a .dark class, unless you do): the cards are filled with it so each hides the ones behind.",
    },
  },
  {
    id: "graph-light",
    name: "Graph Light",
    category: "Data",
    sourceFile: "graph-light.tsx",
    isNew: true,
    description:
      "A line chart lit from inside. As it draws in, a light runs along the lines with a bright front and a fading trail; afterwards a pool of light follows the point you read, all through a dot screen. The Insights chart on the home page is drawn with it",
    demo: <GraphLightDemo />,
    stage: "fill",
    steps: [
      {
        title: "Copy and paste the following code into your project.",
        body: "One file: the chart in SVG, the light in WebGL, and its styles. No dependencies beyond React, and no Tailwind needed.",
        listings: { usage: snippets.graphLightUsage, source: snippets.graphLightSource },
      },
    ],
    featuresLabel: "Features",
    features: [
      { title: "Light from inside", description: "One WebGL canvas over the SVG chart. It is fed a mask of the chart, the lines' cores, a blurred glow round them and the fill under them, and lights only that, so the light never spills into empty space" },
      { title: "A reveal with a front", description: "The lines draw in behind a front that wavers as it passes, with a trail that cools behind it and settles once the chart is in. It plays when the chart comes into view, and again whenever the data changes" },
      { title: "A pool under the pointer", description: "Reading a point glides a pool of light to it, which fades when the pointer leaves" },
      { title: "Halftone", description: "Pass a cell size and the light falls through a dot screen, the dots growing with its strength; 0 gives smooth light" },
      { title: "Any series, any colours", description: "Several series, each with its own colour or dashed. The light takes a palette of four colours, named or your own; CSS variables work, so it can follow your theme" },
      { title: "Right on light and dark", description: "On a dark page the light is added to what is under it, with a white-hot core; on a light one it is laid over it, so it still shows" },
      { title: "Bring your own readout", description: "The card and the date pill are optional, and onActive reports the point being read, which is how the home page keeps its own readout" },
      { title: "Accessible", description: "The chart is a picture to a screen reader, with the figures as a table beside it. Reduced motion drops the light and shows the lines at once" },
    ],
    props: {
      columns: ["Prop", "Type", "Default", "Description"],
      rows: [
        ["labels", "string[]", "-", "One per point, shown in the readout and the pill"],
        ["series", "{ name, values, stroke?, dashed? }[]", "-", "The lines. stroke is any CSS colour, or \"palette\" for the palette run along the line"],
        ["height", "number", "260", "Height in pixels; the width follows the container"],
        ["palette", '"ember" | "siri" | "aurora" | [4 colours]', "ember", "The light's colours"],
        ["halftone", "number", "0", "Dot screen cell size in pixels; 0 is smooth"],
        ["intensity", "number", "1", "How strong the light is"],
        ["wash", "number", "0.5", "How much of the fill under the lines is lit, 0 to 1"],
        ["band, trail", "number", "28, 160", "Width of the front and length of its trail, in pixels"],
        ["hoverRadius", "number", "90", "Size of the pool under the pointer, in pixels"],
        ["duration, linger", "number", "1800, 900", "How long the reveal takes, and the trail after it, in ms"],
        ["readout, pill, table", "boolean", "true", "The card over the point, the date pill under it, and the screen reader table"],
        ["onActive", "(index: number | null) => void", "-", "The point being read, or null when the pointer leaves"],
        ["format", "(value: number) => string", "toLocaleString", "Formats the figures in the readout and the table"],
        ["replay", "number", "0", "Change it to play the reveal again"],
      ],
    },
  },
  {
    id: "folder",
    name: "Folder",
    category: "Cards",
    sourceFile: "folder.tsx",
    isNew: true,
    description:
      "A folder with a cover of frosted glass, standing a little open. The pictures inside show sharp over its edge and blurred through it; point at it and the cover tips further as they lift; press it and it opens, spreading them",
    demo: <FolderDemo />,
    stage: "bleed",
    steps: [
      {
        title: "Copy and paste the following code into your project.",
        body: "One file with its own styles and no dependencies beyond React; no Tailwind needed. Give it a name and the pictures to tuck inside.",
        listings: { usage: snippets.folderUsage, source: snippets.folderSource },
      },
    ],
    featuresLabel: "Features",
    features: [
      { title: "Three states", description: "Shut, the cover stands a little open and the pictures' tops show over it. Pointed at or focused, it tips further and they lift. Pressed, it opens and they come up and spread, each a beat after the last" },
      { title: "Frosted glass", description: "The cover is mostly white with a little of the folder's colour, and blurs whatever is behind it, so the pictures read as soft colour through it. The tab is cut on the cover itself, and a light edge follows its outline" },
      { title: "A cover that tips", description: "The cover turns about its bottom edge in perspective, so it widens towards you as it comes forward" },
      { title: "One colour in", description: "Pass any colour: the back takes it, a shade lighter, and the glass takes a trace of it" },
      { title: "Pick one from the row", description: "With the folder open, pointing at a picture lifts it clear of the others" },
      { title: "See them large", description: "Press a picture in the open folder and it grows from where it sits into a large one over the page, with the rest in a row under it. Arrow keys, the side buttons, the row or a drag across the picture move between them, and each new picture comes in from the side you are heading to. Escape, the close button or a press on the dark around them sends it back into the folder" },
      { title: "Scales from one number", description: "size is the width in pixels; the tab, the corners, the pictures and the label all follow it" },
      { title: "A real button", description: "The folder is a button with aria-expanded and a spoken name and count, opens with Enter or Space, and shows a ring on keyboard focus. Open, each picture is a button of its own, and the viewer is a modal dialog that keeps focus inside it" },
      { title: "Yours to drive", description: "It keeps its own state, or takes open and onOpenChange, which is how the demo keeps one open at a time" },
      { title: "Reduced motion", description: "The same three states, without the travel between them" },
    ],
    props: {
      columns: ["Prop", "Type", "Default", "Description"],
      rows: [
        ["name", "string", "-", "Shown under the folder and spoken as its name"],
        ["files", "{ src, alt?, full? }[]", "[]", "The pictures inside; the first four are shown in the folder and all of them in the viewer. full is a larger copy for the viewer when src is a small one"],
        ["count", "number", "files.length", "How many things it holds, when that is more than the pictures shown"],
        ["note", "string", '"Empty", "1 item", "12 items"', "The line under the name"],
        ["color", "string", "FOLDER_TINTS.blue", "The folder's colour, any CSS colour. FOLDER_TINTS has blue, sand, graphite, green and rose"],
        ["size", "number", "160", "Width in pixels"],
        ["open, defaultOpen", "boolean", "false", "Open or shut, kept by you or by the folder"],
        ["onOpenChange", "(open: boolean) => void", "-", "Called when it is pressed"],
        ["bare", "boolean", "false", "Leave out the name and note"],
        ["viewer", "boolean", "true", "With the folder open, pressing a picture shows the folder's pictures large"],
        ["className, style", "string, CSSProperties", "-", "For the --fd-* variables: color, paper, ink, spring"],
      ],
      note: "The pictures rise above the folder by about a third of its width when it opens, so leave that much room over it. The glass needs backdrop-filter; without it the cover is simply translucent.",
    },
  },
  {
    id: "memory-board",
    name: "Memory Board",
    category: "Cards",
    sourceFile: "memory-board.tsx",
    isNew: true,
    description:
      "Photographs scattered at a slight tilt round a box and tied to one another with elastic pink string. Press one, or drag it onto the box, and it flies there and starts to play a song of its own",
    demo: <MemoryBoardDemo />,
    stage: "bleed",
    steps: [
      {
        title: "Copy and paste the following code into your project.",
        body: "One file with its own styles and no dependencies beyond React; no Tailwind needed. Give it your pictures with their sizes and a caption each.",
        listings: { usage: snippets.memoryBoardUsage, source: snippets.memoryBoardSource },
      },
    ],
    featuresLabel: "Features",
    features: [
      { title: "On elastic string", description: "Each card is tied to the next, some twice, and two are tied to the box. A strand lags behind a dragged card, pulls nearly straight when stretched, and swings past and back before it rests; pressing a card plucks the strands tied to it" },
      { title: "A box that fits", description: "The box takes the shape of the picture in it, wide for a wide one and tall for a tall one, at about the same size, so the whole picture shows" },
      { title: "Into the box", description: "The picture leaves its card, flies to the box and lands in it, instead of only appearing there" },
      { title: "Plays through", description: "A clip fades in, a line along the foot of the box shows how far through it is, and when it ends the next memory along the string takes its place. The bars are a pause button. A memory can name its song, with a link to it" },
      { title: "Press or drag", description: "A press sends a memory to the box. Dragged onto the box it does the same and the card returns to its place; dropped anywhere else, it stays where you put it" },
      { title: "A tune for each picture", description: "A memory's sound is a clip, or a tune for the board's own synth: a melody, notes held under it, and a bed of water, fire, wind, rails or birds. One with neither gets four notes from its picture: the hue picks the key, the light the octave. A clip that will not load falls back to those notes" },
      { title: "Quiet when it should be", description: "muted keeps it silent and says so in the box; it also stops when the board scrolls out of view or the tab is hidden" },
      { title: "Never quite still", description: "The strings drift slowly, each in its own time, while the board is on screen. They stop when it scrolls away, when the tab is hidden, and under reduced motion" },
      { title: "Full screen", description: "A button in the corner grows the board out of its place until it fills the screen, the cards and strings spreading with it; Escape, or the same button, sends it back into the page. The song keeps playing through both" },
      { title: "A loose ring", description: "Cards are placed at even angles round the box, then nudged and tilted from a seed, so the same seed always gives the same board" },
      { title: "Wide or tall", description: "Under 600 pixels the board turns tall, the cards grow, and the box takes nearly half the width" },
      { title: "Keys work too", description: "Every card is a button: Tab to it, Enter or Space to play it, the arrow keys to step along the string, Escape to empty the box" },
      { title: "Light, dark, or yours", description: "It takes the dark palette inside a .dark ancestor or with data-theme, and the ground, card, string and inks are --mb-* variables" },
    ],
    props: {
      columns: ["Prop", "Type", "Default", "Description"],
      rows: [
        ["memories", "Memory[]", "-", "id, src, width, height, caption, and optionally alt, thumb, sound and song, for each picture"],
        ["Memory thumb", "string", "src", "A smaller copy for the card; the box shows src"],
        ["Memory song", "{ title, artist, href? }", "-", "Named in the box under the caption; with href it is a link"],
        ["Memory sound", "string | Tune", "-", "A clip's address, or { notes, tempo?, wave?, ring?, drone?, texture?, swing? }: MIDI notes with null for a rest, milliseconds per note, seconds a note rings"],
        ["title, subtitle", "string", "-", "Two lines in the corner; left out, the corner is empty"],
        ["prompt", "[string, string]", "-", "The two lines in the empty box"],
        ["you", "string", '"YOU"', "The tag that follows the pointer; empty to leave it out"],
        ["muted", "boolean | () => boolean", "false", "Keep quiet. A function is asked each time a memory starts"],
        ["advance", "boolean", "true", "When a clip ends, go on to the next memory along the string"],
        ["seed", "number", "7", "Changes how the cards are scattered"],
        ["sway", "boolean", "true", "The strings drift a little while the board is in sight; off under reduced motion"],
        ["fullscreen", "boolean", "true", "Shows the corner button that grows the board out of its place to fill the screen"],
        ["className, style", "string, CSSProperties", "-", "For the --mb-* variables: ground, card, edge, ink, dim, string, shadow, font"],
      ],
      note: "Notes can only be read from a picture on the same origin, or one served with CORS headers; any other picture plays a default chord.",
    },
  },
  {
    id: "agent-trail",
    name: "Agent Trail",
    category: "Cards",
    sourceFile: "agent-trail.tsx",
    isNew: true,
    description:
      "The steps an agent works through, as one quiet trail: done steps with their time, the current one branching into what it is doing right now, and an approval waiting with a dashed ring until it is pressed",
    demo: <AgentTrailDemo />,
    stage: "bleed",
    steps: [
      {
        title: "Copy and paste the following code into your project.",
        body: "One file with its own styles and no dependencies beyond React; no Tailwind needed. A step's mark is any picture you pass it.",
        listings: { usage: snippets.agentTrailUsage, source: snippets.agentTrailSource },
      },
    ],
    featuresLabel: "Features",
    features: [
      { title: "One rail, four states", description: "A done step is a filled tick, the running one a turning ring, one to come a small hollow ring, and one that needs you a dashed ring; the rail colours in as far as the work has got" },
      { title: "The current step branches", description: "What the agent does inside a step arrives one line at a time on a curve off the rail, each with a quiet detail at its end, and the rail rejoins below" },
      { title: "It waits for you", description: "A step marked approval stops the trail. Press its badge and the work carries on; press it early and the trail never stops" },
      { title: "Open any step", description: "Press a finished step to see what happened inside it, or the running one to fold it away" },
      { title: "Works by itself", description: "With live it runs to the end, rests, and starts over; start says how many steps are already done when it first shows" },
      { title: "Only while seen", description: "It stops when it scrolls out of view or the tab is hidden" },
      { title: "Still when asked", description: "With reduced motion it holds its first frame; steps still open and the approval still presses" },
      { title: "Light, dark, or yours", description: "It takes the dark palette inside a .dark ancestor or with data-theme, and every colour and the type size are --at-* variables" },
    ],
    props: {
      columns: ["Prop", "Type", "Default", "Description"],
      rows: [
        ["title", "string", "-", "The task, at the top of the card"],
        ["agent, agentMark", "string, ReactNode", "-", "The chip beside the title"],
        ["steps", "TrailStep[]", "-", "label, mark, took, doing, subs and approval for each step. Keep the array's identity stable"],
        ["start", "number", "0", "How many steps are already done when it first shows"],
        ["live", "boolean", "true", "Work through the steps by itself"],
        ["loop", "boolean", "true", "Start again a few beats after the last step"],
        ["pace", "number", "900", "Milliseconds per beat: one sub-step, or one tick of the timer"],
        ["onApprove", "(index: number) => void", "-", "Called when an approval is pressed"],
        ["className, style", "string, CSSProperties", "-", "For the --at-* variables: card, edge, chip, ink, dim, faint, rail, blue, amber, size, font"],
        ["TrailMark src, darkSrc, alt", "string", "-", "A round mark from an image; darkSrc is used in the dark palette"],
      ],
      note: "A step: { label, mark?, took, doing?, subs?: { text, detail? }[], approval? }.",
    },
  },
  {
    id: "feature-cards",
    name: "Feature Cards",
    category: "Cards",
    sourceFile: "feature-cards.tsx",
    isNew: true,
    description:
      "Eight scenes for a features grid or a home page, each a leaning close-up of a product at work: agents on a task, a prompt box, a voice note, a plan being worked down, a permission prompt, a diff, a list of apps and a wall of agents. Panels run off the stage and fade at its edges, a dimmed neighbour sits behind the one in focus, and a design tool's selection can go over the first two, row by row",
    demo: <FeatureCardsDemo />,
    stage: "fill",
    steps: [
      {
        title: "Copy and paste the following code into your project.",
        body: "One file with its own styles; it needs React and lucide-react, no Tailwind. The app marks are SVG files it loads from /images/marks (notion, slack, github, github-dark, stripe, gmail, linear, linear-dark, figma, google-drive): add each product's own artwork there.",
        listings: { usage: snippets.featureCardsUsage, source: snippets.featureCardsSource },
      },
    ],
    featuresLabel: "Features",
    features: [
      { title: "Eight scenes, one tile", description: "AgentScene, ComposerScene, VoiceScene, RunScene, ApprovalScene, DiffScene, AppsScene and FleetScene each fill a FeatureTile, which adds a title and a line under them" },
      { title: "A close-up, not a card in a box", description: "Each scene is drawn larger than its stage, leans to one side, and fades out where it runs off" },
      { title: "One thing happens in each", description: "A status flips, a toggle switches on, a line of code arrives, a button is pressed, a waveform scrolls" },
      { title: "Buttons that press", description: "Allow or deny the command, switch an app on, send the prompt, change its mode, stop and restart the recording, flip an agent's status, run the plan or the diff again; point at a row to select it or at an agent to bring it up. The scene's own playing waits a few seconds after you act" },
      { title: "An inspector that measures", description: "On the agents and the prompt box a selection frame goes from row to row with a hand, hatching the padding and reading its size and the width it fills from the scene as drawn" },
      { title: "Scales with its tile", description: "Every size is in units of the stage's width, and the close-up sits in the middle of it: a 4 / 3 stage is filled, a wide one keeps room on both sides. Set ratio and unit as props, or aspect-ratio and --fs-u in CSS to change them by breakpoint" },
      { title: "Only while seen", description: "A scene stops when it scrolls out of view or the tab is hidden, and picks up when it comes back" },
      { title: "Still when asked", description: "With reduced motion every scene holds one frame" },
      { title: "Light and dark", description: "It takes the dark palette inside a .dark ancestor or with data-theme, and every colour is a --fs-* variable" },
    ],
    props: {
      columns: ["Prop", "Type", "Default", "Description"],
      rows: [
        ["tilt", '"left" | "right" | "none"', "per scene", "On every scene: which way it leans. The voice note is flat"],
        ["inspect", "boolean", "true", "AgentScene and ComposerScene: show the design tool's selection"],
        ["ratio", "string", '"4 / 3"', "On every scene: width over height of the stage"],
        ["unit", "number", "3.4", "On every scene: one design unit, in hundredths of the stage's width. Lower it for a wide stage"],
        ["className", "string", "-", "On every scene: for the --fs-* variables: ground, card, well, line, ink, dim, faint, blue, red, green, font"],
        ["FeatureTile title, description", "string", "-", "The words under the scene"],
        ["FeatureTile className", "string", "-", "For --fs-card-edge, the tile's outline"],
        ["Scene label", "string", "-", "For a scene of your own: what a screen reader is told it shows"],
        ["AppMark name", "string", "-", "notion, slack, github, stripe, gmail, linear, figma or drive"],
        ["AppMark base, bare", "string, boolean", '"/images/marks", false', "Where the artwork is served from, and whether to drop the tile around it"],
        ["ModelMark name", '"claude" | "openai"', "-", "The mark in an agent's tile"],
      ],
      note: "To build a scene of your own, put absolutely placed .fs-panel elements inside Scene and size them in em.",
    },
  },
  {
    id: "soft-icons",
    name: "Soft Icons",
    category: "Icons",
    sourceFile: "soft-icons.tsx",
    isNew: true,
    description:
      "Twelve solid icons with every end and corner rounded off, each with an alternate it turns into: sound and mute, a sidebar open and closed, expand and collapse, sun and moon, fire and water. Nothing is swapped: the same shapes move to their new places on a spring. One colour, the colour of the text around them. Click any of them. Put a different icon in the same place and that one is a swap: it comes in small and blurred as the old one leaves",
    demo: <SoftIconsDemo />,
    stage: "fill",
    steps: [
      {
        title: "Copy and paste the following code into your project.",
        body: "One file: the twelve icons, the morph, the swap and the toggle button. No dependencies beyond React, and no Tailwind needed.",
        listings: { usage: snippets.softIconsUsage, source: snippets.softIconsSource },
      },
    ],
    featuresLabel: "Features",
    features: [
      { title: "Twelve pairs", description: "Sound and mute, sidebar open and closed, expand and collapse, sun and moon, fire and water, play and pause, menu and close, locked and unlocked, shown and hidden, add and added, mic on and off, like and liked" },
      { title: "A morph, not a swap", description: "Both states of an icon are the same path commands with different numbers, so every point travels: sound waves straighten into a cross, the sun's disc grows and a bite turns it into a moon, a flame's notch fills out into a drop" },
      { title: "Soft edges", description: "Shapes are filled solid and drawn with a heavy round outline, so no corner comes to a point; lines end round. A stroke through a solid shape clears a gap for itself" },
      { title: "On a spring", description: "The change overshoots a little and settles, and it can be turned back mid-way from wherever it has got to" },
      { title: "A swap, when it is another icon", description: "SoftIconSwap is a place for one icon that can be given a different one: the new one comes in from a quarter of its size, transparent and through a 4px blur, while the old one leaves the same way, both at once in a box that stays one icon big. Set change to swap on a toggle and an icon reaches its own alternate that way too" },
      { title: "One colour", description: "Everything is drawn in currentColor, so it takes the text colour of wherever it sits, in any theme" },
      { title: "Icon or button", description: "SoftIcon is the drawing, driven by one boolean; SoftIconToggle is a button around it that keeps the state, names itself for each state, and gives when pressed" },
      { title: "Any size, any weight", description: "It is 1em unless given a size, and the line weight is a prop" },
      { title: "Respects reduced motion", description: "A morph changes at once, with no movement; a swap only cross-fades" },
    ],
    props: {
      columns: ["Prop", "Type", "Default", "Description"],
      rows: [
        ["name", "SoftIconName", "-", "sound, sidebar, expand, theme, element, play, menu, lock, eye, add, mic or heart"],
        ["alt", "boolean", "false", "Show the alternate; changing it morphs"],
        ["size", "number", "1em", "Its side in pixels"],
        ["weight", "number", "2.2", "Line weight on the 24 grid; filled shapes are rounded by a little more"],
        ["label", "string", "the state's name", 'Read out for the icon; pass "" inside a labelled button'],
      ],
      note: "SoftIconSwap takes name, alt, change (morph or swap; morph by default), size, weight, label, className and style: change its name and the icons swap. SoftIconToggle takes name, alt or defaultAlt, onChange, change, size (24), weight, labels (a pair, one for each state), disabled, and style for --si-pad, --si-radius and --si-hover. SOFT_ICONS lists the twelve with the names of both states.",
    },
  },
  {
    id: "blossom-footer",
    name: "Blossom Footer",
    category: "Footer",
    sourceFile: "blossom-footer.tsx",
    isNew: true,
    description:
      "A footer under cherry trees in pixel art. The wind comes in gusts: the canopies sway, petals come loose and ride it across, and settle on the grass. Move the pointer through it to push the air. Nothing is a picture: every tree is shaded pixel by pixel from a seed, so the studio below can make new ones",
    demo: <BlossomFooterDemo />,
    stage: "bleed",
    steps: [
      {
        title: "Copy and paste the following code into your project.",
        body: "Two files: the React component, which carries its own styles, and the canvas engine it drives. No image files, no dependencies beyond React, and no Tailwind needed.",
        listings: { usage: snippets.blossomFooterUsage, source: snippets.blossomFooterSource },
      },
    ],
    featuresLabel: "Features",
    features: [
      { title: "Trees shaded, pixel by pixel", description: "A crown is thirty-five swept boughs, tested pixel by pixel and shaded through nine pinks by noise and a Bayer matrix, lit from above; half hang behind the dark wood and half in front, so the limbs show through" },
      { title: "Wind in gusts", description: "A steady wind with slow gusts through it: canopies lean further at the top, grass bends, and short streaks outrun the petals" },
      { title: "Petals with a life", description: "They come loose faster in a gust, flutter and tumble as they fall, settle on the grass, fade, and are lifted again by a hard gust" },
      { title: "The pointer moves the air", description: "Sweep across the scene and the petals near the pointer are carried along with it" },
      { title: "Three layouts", description: "A grove on a meadow, one tree on a hill, or a bough with no ground at all: off a sliver of trunk, alone from the edge, or weeping from the top corner" },
      { title: "No two the same", description: "One tree is large and the rest are their own sizes; a larger tree has larger boughs, not larger pixels. Each is shaded from its own seed, some are mirrored, and their boughs are moved about, so every outline is its own. Fallen petals already lie at each foot" },
      { title: "A moon at night", description: "The night sky has a moon, stars small and large, and flowers that still show in the dark grass" },
      { title: "A bough worth a close look", description: "Bark lit from above with grain, knots and a broken stub; shoots that thin and fork; single five-petal flowers and buds along them, with small clusters at the tips" },
      { title: "From bud to heavy bloom", description: "One number sets how much is in flower: buds on bare shoots, single flowers, a cluster on every tip, or clusters all along" },
      { title: "Trees where you want them", description: "Each tree can be slid to its own place across the footer; the hill moves with its tree" },
      { title: "Still air", description: "With no wind the canopies hold still and the petals drop straight down" },
      { title: "Four lights", description: "Day, dusk, night, and ink: everything in the text colour of wherever it sits, told apart by dither alone, following your theme" },
      { title: "Idle when unseen", description: "Drawing stops off screen and in a hidden tab, and runs at about 30 frames a second otherwise" },
      { title: "Respects reduced motion", description: "One still frame, with petals already in the air" },
      { title: "The scene alone", description: "BlossomScene is the canvas without the footer, for a layout of your own" },
    ],
    props: {
      columns: ["Prop", "Type", "Default", "Description"],
      rows: [
        ["title, note", "string", "-", "The line the footer leaves you with, and a smaller one under it"],
        ["links", "{ label, href }[]", "-", "A row of links"],
        ["children", "ReactNode", "-", "Anything else, laid over the sky"],
        ["layout", '"grove" | "hill" | "bough"', "grove", "Where the trees stand"],
        ["bough", '"trunk" | "limb" | "weeping"', "trunk", "How the bough comes in, when the layout is one"],
        ["bloom", "number", "1", "How much is in flower: 0.25 in bud with bare boughs, 1 full, 2 heavy"],
        ["palette", '"day" | "dusk" | "night" | "ink"', "day", "The light; ink uses the text colour"],
        ["wind", '"still" | "calm" | "breezy" | "gusty"', "breezy", "How hard it blows; still drops the petals straight down"],
        ["direction", '"left" | "right"', "right", "Which way it blows; the bough's trunk stands on the side it comes from"],
        ["trees", "number", "3", "How many, 1 to 5"],
        ["positions", "number[]", "own places", "Where each tree stands, 0 (left) to 1 (right), in order"],
        ["petals", "number", "1", "How freely they fall, 0 to 3"],
        ["pixelSize", "number", "3", "Screen pixels per drawn pixel, 2 to 6"],
        ["seed", "number", "7", "A different number shades, sizes and places the trees differently"],
        ["style", "CSSProperties", "-", "For the --bf-* variables: height, radius, sky, ink, muted"],
      ],
      note: "BlossomScene takes the scene props only (layout to seed), plus pointerTarget.",
    },
  },
  {
    id: "usage-meter",
    name: "Usage Meter",
    category: "Data",
    sourceFile: "usage-meter.tsx",
    isNew: true,
    description:
      "How a fixed space is used, as a bar of live dither: every item is a segment of pixels in its own colour, dense at the foot and thinning upwards. Rescan drains the bar, sweeps it and fills it again; clearing an item dissolves its pixels and the rest close up. Try Rescan, then select Caches and clear them",
    demo: <UsageMeterDemo />,
    stage: "centered",
    steps: [
      {
        title: "Copy and paste the following code into your project.",
        body: "One file: the component, its canvas drawing and its styles. No dependencies beyond React, and no Tailwind needed.",
        listings: { usage: snippets.usageMeterUsage, source: snippets.usageMeterSource },
      },
    ],
    featuresLabel: "Features",
    features: [
      { title: "Dither that is computed", description: "Each segment is thresholded on an 8 by 8 Bayer matrix every frame, with a slow swell passing through it and the odd pixel sparking" },
      { title: "Rescan", description: "The bar drains, a bright column sweeps the empty track while your function fetches fresh figures, and the segments fill again one after another" },
      { title: "Actions that show their work", description: "An item with an action gets a button; running it sets the segment's pixels loose, and its neighbours slide over the space it gave up" },
      { title: "Figures that count", description: "The total, the free space and every legend figure follow the bar as it moves, in tabular numerals" },
      { title: "Bar and legend are one selection", description: "Point at a segment or its legend row and the others dim; click to keep it, and the foot describes it" },
      { title: "A status line that reads along", description: "While it scans or clears, the paths it is working through flicker past" },
      { title: "Scales with its box", description: "The legend goes from three columns to two to one by container width, not the window's" },
      { title: "Idle when unseen", description: "Drawing stops off screen and in a hidden tab, and runs at about 30 frames a second otherwise" },
      { title: "Respects reduced motion", description: "A still bar, figures that change at once, and no sweep or flying pixels" },
    ],
    props: {
      columns: ["Prop", "Type", "Default", "Description"],
      rows: [
        ["items", "UsageItem[]", "-", "Where the meter starts; it keeps its own copy, which Rescan replaces"],
        ["capacity", "number", "-", "The whole bar, in the same unit as the items"],
        ["unit", "string", "GB", "Written after every figure"],
        ["onRescan", "() => UsageItem[] | Promise", "-", "Fresh items for Rescan; it may take its time"],
        ["onAction", "(item) => void", "-", "Called when an item's action runs"],
        ["scanPaths", "string[]", "sample paths", "What flickers past in the status line"],
        ["pixelSize", "number", "4", "Screen pixels per dither cell"],
        ["style", "CSSProperties", "-", "For the --um-* variables: surface, ink, muted, edge, radius, dot"],
      ],
      note: "A UsageItem is { id, label, value, color } plus an optional note, an action (the button's label) and keep (the share left after the action, 0 to 1).",
    },
  },
  {
    id: "peek-card",
    name: "Peek Card",
    category: "Hover card",
    sourceFile: "peek-card.tsx",
    isNew: true,
    description:
      "Links that preview where they lead. Every link in a group shares one card: it grows out of the first one you point at, then slides to the next and changes height to fit, instead of closing and opening again. The social links at the top of the home page use it",
    demo: <PeekCardDemo />,
    stage: "centered",
    steps: [
      {
        title: "Copy and paste the following code into your project.",
        body: "One file with its own styles. No dependencies beyond React, and no Tailwind needed.",
        listings: { usage: snippets.peekCardUsage, source: snippets.peekCardSource },
      },
    ],
    featuresLabel: "Features",
    features: [
      { title: "One card, shared", description: "Moving from one link to the next slides the same card across and morphs its height, while the new content fades in" },
      { title: "Origin-aware", description: "The first opening grows from the link itself, not from the card's centre" },
      { title: "Follows the pointer, with a swing", description: "It grows out of the link, over the pointer, and trails it along the row. Hung from its link, it swings behind the pointer as it goes, and rings a little before it settles" },
      { title: "Stays in the window", description: "It opens above or below, flips when there is no room, and never runs past an edge" },
      { title: "Forgiving timing", description: "A short rest before the first opening, none between neighbours, and time to cross onto the card itself" },
      { title: "Keyboard and touch", description: "Keyboard focus opens it and Escape closes it; a tap just follows the link" },
      { title: "Any content", description: "ProfilePeek lays out a profile, ImagePeek a link preview, FanPeek a hand of pictures; or pass anything else as the card" },
      { title: "Respects reduced motion", description: "The card appears and moves without animation" },
    ],
    props: {
      columns: ["Prop", "Type", "Default", "Description"],
      rows: [
        ["PeekGroup side", '"top" | "bottom" | "auto" | "away"', "top", "Which side of the link the card opens on: fixed, the one with more room, or the one the pointer did not come from"],
        ["PeekGroup align", '"center" | "start" | "end" | "pointer"', "pointer", "Under the pointer and following it, over the middle of the link, or flush with an end"],
        ["PeekGroup entrance", '"direction" | "grow" | "flip" | "fade"', "grow", "How the card comes in"],
        ["PeekGroup surface", '"raised" | "accent"', "raised", "Lit like a key cap in its own colour, or filled with the accent"],
        ["PeekGroup accent", "string", "-", "The button on a raised card, the fill of an accent one; PEEK_ACCENTS has black, white and five colours"],
        ["ActionPeek title, detail", "string", "-", "One thing to do: its name and a line under it, beside an icon tile"],
        ["ActionPeek label", "string", "-", "What the button says"],
        ["ActionPeek copy, href", "string", "-", "Text the button copies, or where it leads"],
        ["PeekGroup wobble", '"none" | "soft" | "swing" | "loose" | "jelly"', "swing", "How the card moves on its link when pushed"],
        ["PeekGroup cardClassName, cardStyle", "string, CSSProperties", "-", "For the --peek-* variables: surface, ink, muted, edge, accent, shadow, radius, width, padding"],
        ["Peek card", "ReactNode", "-", "What the card shows for this link"],
        ["ProfilePeek avatar, name", "string", "-", "The picture and the name"],
        ["ProfilePeek handle, bio", "string", "-", "The handle beside the name and the line under it"],
        ["ProfilePeek verified", "boolean", "false", "Show the badge beside the name"],
        ["ProfilePeek stats", "{ value, label }[]", "-", "A few figures; numbers get thousands separators"],
        ["ImagePeek src, ratio", "string, number", "-, 1200 / 630", "A link's preview picture, to the card's edges"],
        ["ImagePeek title, detail", "string", "-", "A caption under the picture: a name and a quieter line"],
        ["FanPeek images", "{ src, alt }[]", "-", "A hand of tilted pictures in place of the card, dealt in one after another"],
        ["FanPeek caption", "string", "-", "A short line on a pill under the hand, e.g. what a click does"],
        ["FanPeek shape, size", '"tile" | "sticker", number', '"tile", 104 or 148', "Rounded photo tiles, or cut-outs drawn as they are; the side of a tile or the height of a sticker"],
      ],
    },
  },
  {
    id: "dither-footer",
    name: "Dither Footer",
    category: "Footer",
    sourceFile: "dither-footer.tsx",
    isNew: true,
    description:
      "A footer painted in ordered-dither pixels: a landscape whose clouds drift, trees sway and river runs, a sun and moon that rise and set as you drag the day along its path, a patch of daylight under the pointer and butterflies that gather around it. The studio below sets every part of it, on the bundled picture or one of your own",
    demo: <DitherFooterDemo />,
    stage: "bleed",
    steps: [
      {
        title: "Download the picture and the butterfly.",
        withCommand: true,
        body: "Two files into public/. Skip this for a picture of your own: pass it as image and set landscape to false.",
        code: snippets.ditherFooterInstall,
      },
      {
        title: "Copy and paste the following code into your project.",
        body: "Two files: the React component, which carries its own styles, and the canvas engine it drives. No dependencies beyond React, and no Tailwind needed.",
        listings: { usage: snippets.ditherFooterUsage, source: snippets.ditherFooterSource },
      },
    ],
    featuresLabel: "Features",
    features: [
      { title: "Real ordered dithering", description: "Every frame is quantised on an 8 by 8 Bayer matrix, so the pixels are computed, not baked into the picture" },
      { title: "A landscape that moves", description: "Clouds drift, treetops sway further than their trunks, and the river runs with glints, each from a map of which pixels belong to it" },
      { title: "Light under the pointer", description: "A soft patch of the same picture one stop brighter follows the cursor, and lingers after a tap" },
      { title: "Butterflies with somewhere to be", description: "Each wanders near its own spot, then circles the pointer when there is one, turning to face where it is going" },
      { title: "A day on a sun path", description: "The day is one wave over a horizon line. Drag along it from midnight to midnight: the picture is regraded through night, dawn, day and dusk, and the sun sets behind the line and comes out under it as the moon" },
      { title: "Sun, moon and stars", description: "They ride one circle half a turn apart, dithered into the open sky, so they pass behind the clouds and set behind the peaks; the stars twinkle at night" },
      { title: "Colour or one ink", description: "Print in the picture's colours, or in any two colours you pass" },
      { title: "Scales with its box", description: "Sizes are in container units, so it fits a sidebar or a full page without a breakpoint of yours" },
      { title: "Idle when unseen", description: "Drawing stops while the footer is off screen or the tab is hidden, and runs at about 35 frames a second otherwise" },
      { title: "Respects reduced motion", description: "One still frame, no pointer light and no butterflies in flight" },
      { title: "The picture alone", description: "DitherScene is the canvas without the footer, for a layout of your own" },
    ],
    props: {
      columns: ["Prop", "Type", "Default", "Description"],
      rows: [
        ["title", "string", "-", "The wordmark across the sky"],
        ["image", "string", "-", "The picture to dither"],
        ["butterfly", "string", "-", "A sprite of one butterfly; leave out for none"],
        ["time", "number", "-", "Controlled time of day, 0 (midnight) through 0.5 (noon) to 1; pair with onTimeChange"],
        ["defaultTime", "number", "0.5", "Where an uncontrolled footer starts; TIMES names night, dawn, day and dusk"],
        ["timeSlider", "boolean", "true", "Show the sun path that turns the day"],
        ["pixelSize", "number", "2", "Screen pixels per dither cell, 1 to 6"],
        ["tones", "number", "the time's own", "Levels per colour channel"],
        ["ink", "{ dark, light }", "-", "Print in two colours instead of full colour"],
        ["butterflies", "number", "5", "How many, 0 to 5"],
        ["clouds, trees, river", "boolean", "true", "Each moving part of the landscape"],
        ["sky", "boolean", "true", "The sun, moon and stars"],
        ["light", "boolean", "true", "The patch of daylight under the pointer"],
        ["landscape", "boolean", "true", "Set false for a picture of your own"],
        ["focusY", "number", "0.56", "Which part of a taller picture stays in view, 0 to 1"],
        ["figure, place", "string", "-", "The two small captions at the top"],
        ["label, cta", "string, { label, href }", "-", "The call to action and the line above it"],
        ["copyright, links", "string, { label, href }[]", "-", "The closing row"],
      ],
      note: "DitherScene takes the picture props only (image to focusY), plus pointerTarget.",
    },
  },
  {
    id: "app-icon-switcher",
    name: "App Icon Switcher",
    category: "React Native",
    sourceFile: "public/crafts/app-icon-switcher/app-icon-picker.tsx",
    isNew: true,
    xPost: "https://x.com/ankit_twt/status/2128923412919955825",
    description:
      "Let people pick your app's Home Screen icon on iOS and Android, with Expo: a swipeable picker, a hook that trusts the device, and a seasonal default that never undoes a choice. The clip is the picker in a shipped app",
    demo: <CraftVideo src="/videos/demo/app-icon-switcher-13s.mp4" label="App icon picker demo" inColour />,
    stage: "fill",
    steps: [
      {
        title: "Install dependencies",
        body: "An Expo app on a development build. Alternate icons do not work in Expo Go.",
        code: snippets.appIconSwitcherInstall,
      },
      {
        title: "Patch expo-dynamic-app-icon.",
        body: "Version 1.2.0 changes the icon on iOS through a private method, which App Review rejects, and on Android by disabling your main activity, which breaks every link into the app. The patch uses the public iOS API and returns a promise, switches only launcher aliases on Android, and reads the current icon from the system.",
        code: snippets.appIconSwitcherPatch,
      },
      {
        title: "Add the launcher alias plugin as plugins/with-launcher-alias.js.",
        body: "It gives the app's own icon an alias like the others, so the main activity keeps its link filters and is never disabled.",
        code: snippets.appIconSwitcherPlugin,
      },
      {
        title: "Declare the icons in app.json.",
        body: "The alias plugin is listed first on purpose: a plugin listed earlier runs later, so it sees the aliases the icon plugin added.",
        code: snippets.appIconSwitcherConfig,
      },
      {
        title: "Copy the icon list as app-icons.ts.",
        body: "One entry per icon: the key from app.json, a name, and a line that says what it looks like for screen readers. Put your own pictures in assets/app-icons.",
        code: snippets.appIconSwitcherIcons,
      },
      {
        title: "Copy the hook as use-app-icon.ts.",
        body: "Nothing is saved. The icon is read from the device, a change shows at once, and it is put back if the system refuses.",
        code: snippets.appIconSwitcherHook,
      },
      {
        title: "Copy the picker as app-icon-picker.tsx and render it.",
        body: "Reanimated and Gesture Handler. Restyle it freely: the colours are plain values at the bottom of the file.",
        listings: { usage: snippets.appIconSwitcherUsage, source: snippets.appIconSwitcherPicker },
      },
      {
        title: "Optional: a default icon that follows the season.",
        body: "Usage is a hook to mount once near the root (it needs AsyncStorage, or any store you have). Source code is the rule itself, a pure function you can run through the calendar in Node.",
        listings: { usage: snippets.appIconSwitcherSeasonUsage, source: snippets.appIconSwitcherSeason },
      },
    ],
    featuresLabel: "Features",
    features: [
      { title: "Public API on iOS", description: "setAlternateIconName, with the system alert as the confirmation, so there is nothing for App Review to reject" },
      { title: "Deep links survive on Android", description: "Every icon is a launcher alias, the app's own included, and the main activity is never disabled" },
      { title: "The device is the source of truth", description: "The icon is read from the system at launch and when the picker opens, so a reinstall or a refused change cannot leave the app out of step" },
      { title: "One icon per flick", description: "Velocity decides the direction and the target is one step from where the drag began, so a hard flick cannot throw you past icons you wanted to see" },
      { title: "It can be caught", description: "A new drag cancels the running spring and starts from where the icons are" },
      { title: "The ends resist", description: "Past the first or last icon the drag follows the finger at a quarter of its speed" },
      { title: "Reduce Motion and screen readers", description: "The spring becomes a plain 180ms move, and the carousel is one adjustable control that reads the icon's name, position and look" },
      { title: "A seasonal default that respects a choice", description: "The app changes the icon only while it is still the one the app set, and puts the old one back when the season ends" },
    ],
  },
  {
    id: "tactile-button",
    name: "Tactile Button",
    category: "Button",
    sourceFile: "tactile-button.tsx",
    isNew: true,
    xPost: "https://x.com/ankit_twt/status/2128899912893190441",
    description:
      "A raised button whose surface gives when you press it while the label stays sharp and still, with a bars loader and a drawn check for loading and success. Black on a light page, white on a dark one",
    demo: <TactileButtonDemo />,
    stage: "fill",
    steps: [
      {
        title: "Install dependencies",
        body: "It also uses the cn() helper from shadcn/ui (clsx and tailwind-merge) and the shadcn colour roles: primary, primary-foreground and ring.",
        code: "npm install class-variance-authority lucide-react",
      },
      {
        title: "Copy and paste the following code into your project.",
        body: "One file. Every class means the same in Tailwind v3 and v4, so it needs no config changes in either.",
        listings: { usage: snippets.tactileButtonUsage, source: snippets.tactileButtonSource },
      },
      {
        title: "Add the success check to your global stylesheet.",
        withCommand: true,
        body: "The drawn check is the success-check transition from transitions.dev, tuned down to suit an icon inside a button. Without it the check simply appears.",
        code: snippets.tactileButtonCss,
      },
    ],
    featuresLabel: "Features",
    features: [
      { title: "The surface presses, the label does not", description: "Fill, border and shadow live on a pseudo-element, and only that layer scales, so the text never blurs or shifts" },
      { title: "A border that belongs to the gradient", description: "The edge is the exact colour the gradient ends on, worked out from the fill, so it holds in both themes" },
      { title: "Loading and success without a resize", description: "Label, loader and success mark share one grid cell, so the button keeps the width of the widest" },
      { title: "A classic bars loader", description: "Twelve bars turned one step at a time, drawn in the label's colour" },
      { title: "Keyboard and menu aware", description: "Enter presses the surface like a click does, and a button that opens a popup stays still so the popup does not shift" },
      { title: "Optical icon padding", description: "An icon sits a little closer to the edge than text would, so the content reads as centred" },
      { title: "Any element", description: "Pass render to draw it as a link or any other tag" },
      { title: "Respects reduced motion", description: "No press scale, no label blur, and the check appears already drawn" },
    ],
    props: {
      columns: ["Prop", "Type", "Default", "Description"],
      rows: [
        ["children", "ReactNode", "-", "The label"],
        ["className", "string", "-", "Extra classes on the button"],
        ["variant", '"default"', "default", "The only look for now"],
        ["size", '"sm" | "md" | "lg"', "lg", "Height, padding, type and icon size"],
        ["rounded", "boolean", "false", "A pill instead of rounded corners"],
        ["flat", "boolean", "false", "Drops the gradient, lit edge and shadow"],
        ["loading", "boolean", "false", "Shows the bars loader and ignores clicks"],
        ["success", "ReactNode", "-", "Shows a drawn check and this text; true for the check alone"],
        ["iconStart, iconEnd", "ReactNode", "-", "An icon before or after the label"],
        ["render", "element", "-", "Replaces the rendered tag"],
      ],
      note: "Every other prop of a button (disabled, onClick, type and so on) is passed through.",
    },
  },
  {
    id: "comet-text",
    name: "Comet Text",
    category: "Text",
    sourceFile: "comet-text.tsx",
    isNew: true,
    description:
      "Streaming text with a comet at its edge: a full block leads, and a trail of thinner and thinner bars resolves into the letters behind it",
    demo: <CometTextDemo />,
    stage: "centered",
    steps: [
      {
        title: "Copy and paste the following code into your project.",
        body: "One file, React only, no dependencies. It runs on requestAnimationFrame and re-renders once per character.",
        listings: { usage: snippets.cometTextUsage, source: snippets.cometTextSource },
      },
    ],
    featuresLabel: "Features",
    features: [
      { title: "Made for real streams", description: "Keep appending to the text and it carries on from where it is, instead of starting over" },
      { title: "No reflow", description: "The whole text is laid out from the first frame, so lines wrap where they will end up and nothing below it moves" },
      { title: "Any font", description: "Each bar takes the width of the character it stands in for, so it works in proportional type as well as mono" },
      { title: "The trail is yours", description: "Pass any list of widths: a long soft tail, a short hard one, or a single block cursor" },
      { title: "Readable by screen readers", description: "The text is real text from the start, not revealed character by character to assistive tech" },
      { title: "Respects reduced motion", description: "The text simply appears" },
    ],
    props: {
      columns: ["Prop", "Type", "Default", "Description"],
      rows: [
        ["text", "string", "-", "The text to stream; append to it for a live stream"],
        ["speed", "number", "70", "Characters per second"],
        ["trail", "number[]", "9 steps", "Bar widths, leading edge first, each 0 to 1"],
        ["trailColor", "string", "text colour, 55%", "Colour of the trail"],
        ["loop", "boolean", "false", "Start over after finishing"],
        ["loopDelay", "number", "1800", "Rest before looping, in ms"],
        ["autoPlay", "boolean", "true", "Set false to hold the text hidden"],
        ["onDone", "() => void", "-", "Called when the last character lands"],
      ],
    },
  },
  {
    id: "dia-footer",
    name: "Dia Footer",
    category: "Scroll",
    sourceFile: "stretchy-footer.tsx",
    isNew: true,
    xPost: "https://x.com/ankit_twt/status/2128387720187969942",
    description:
      "A Dia-style rubber-band footer: pull past the end of the page and it lifts on a spring while columns of blurred colour stretch up from the floor, then wobble back",
    demo: <StretchyFooterDemo />,
    stage: "fill",
    steps: [
      {
        title: "Copy and paste the following code into your project.",
        body: "Two files: the React component and the canvas engine it drives. No dependencies beyond React.",
        listings: { usage: snippets.stretchyFooterUsage, source: snippets.stretchyFooterSource },
      },
    ],
    featuresLabel: "Features",
    features: [
      { title: "Works with wheel, trackpad and touch", description: "Trackpad momentum is read as letting go, so the stretch never sticks" },
      { title: "A spring per column", description: "The edge columns are softer than the middle, so the top edge ripples as it snaps back" },
      { title: "Three ways to mount", description: "On the window, on a scroll container you already have, or as its own scroll area" },
      { title: "Idle unless stretched", description: "Nothing is drawn and no frame is requested while the page is at rest" },
      { title: "Respects reduced motion", description: "Overscroll does nothing; only an explicit play still runs" },
      { title: "Any palette, column count, blur and stiffness" },
    ],
    props: {
      columns: ["Prop", "Type", "Default", "Description"],
      rows: [
        ["colors", "string[]", "9 colours", "Gradient stops, top of each column to the floor"],
        ["maxStretch", "number", "280", "Peak stretch, in px"],
        ["columns", "number", "9", "How many columns, stepping down from the middle"],
        ["blur", "number", "16", "Blur on the columns, in px"],
        ["glow", "number", "0", "White bloom on the floor, 0 to 1"],
        ["stiffness", "number", "380", "Spring stiffness"],
        ["damping", "number", "32", "Spring damping"],
        ["flip", "boolean", "false", "Tall edges and a dipped middle"],
        ["rotate", "0 | 180", "0", "180 hangs the columns from the lifted page"],
        ["windowScroll", "boolean", "false", "Bind to the window, for a full page"],
        ["scrollRef", "RefObject", "-", "Bind to a scroll container you already have"],
        ["contentSelector", "string", "[data-stretchy-page]", "What lifts with the stretch, for the two modes above"],
      ],
    },
  },
  {
    id: "dia-text",
    name: "Dia Text",
    category: "Text",
    sourceFile: "dia-text.tsx",
    isNew: true,
    description:
      "Text written in by a band of colour sweeping across it, then left in its base colour. A web port of the Dia-style text reveal, with no dependencies",
    demo: <DiaTextDemo />,
    stage: "centered",
    steps: [
      {
        title: "Copy and paste the following code into your project.",
        body: "One file, React only. The sweep runs on the Web Animations API, so there is nothing to install.",
        listings: { usage: snippets.diaTextUsage, source: snippets.diaTextSource },
      },
    ],
    featuresLabel: "Features",
    features: [
      { title: "Works on real text", description: "The text is the mask, so it stays selectable, readable by screen readers and free to wrap" },
      { title: "Sweeps again when the text changes" },
      { title: "Cycles through several lines", description: "Pass an array with loop; each line slides out and the next is swept in" },
      { title: "Custom colours, band width and pace" },
      { title: "Respects reduced motion", description: "The text simply appears" },
      { title: "No dependencies" },
    ],
    props: {
      columns: ["Prop", "Type", "Default", "Description"],
      rows: [
        ["text", "string | string[]", "-", "The line to reveal, or several to cycle through"],
        ["sweepColors", "string[]", "5 colours", "Colours inside the moving band"],
        ["baseColor", "string", "currentColor", "What the text settles into"],
        ["duration", "number", "1500", "Length of one sweep, in ms"],
        ["delay", "number", "0", "Wait before the sweep starts, in ms"],
        ["loop", "boolean", "false", "Replay, moving to the next text if there are several"],
        ["loopDelay", "number", "500", "Pause between sweeps, in ms"],
        ["bandRatio", "number", "0.34", "Band width as a fraction of the text width"],
        ["autoPlay", "boolean", "true", "Set false to hold the text hidden"],
        ["onSweepEnd", "(index) => void", "-", "Called when a sweep finishes"],
      ],
    },
  },
  {
    id: "package-my-work",
    name: "Package My Work",
    category: "Skill",
    sourceFile: "package-my-work.tsx",
    description:
      "A Claude Code skill that turns UI work into a crisp, shareable clip, shown here as a looping before and after: the raw recording on the left, the packaged clip on the right",
    demo: <PackageMyWork />,
    stage: "fill",
    steps: [
      {
        title: "Install the skill",
        body: "Copies SKILL.md, the recorder and its reference into your personal Claude Code skills folder. Any package manager works.",
        code: snippets.packageMyWorkSkillInstall,
      },
      {
        title: "Run /package-my-work, or drive the recorder with a shot plan.",
        body: "The recorder needs playwright-core and ffmpeg in the project you record from. Source code shows the skill's SKILL.md.",
        listings: {
          usage: snippets.packageMyWorkSkillUsage,
          source: snippets.packageMyWorkSkillSource,
        },
      },
      {
        title: "Optional: reuse the before and after demo on your own site.",
        body: "Copy package-my-work.tsx into your project (it needs Motion) and render it.",
        code: snippets.packageMyWorkUsage,
      },
    ],
    featuresLabel: "What the skill does",
    features: [
      {
        title: "Records your work at the right resolution",
        description: "Every frame is rendered at output size, 3840 wide by default, and framed on the component rather than the window",
      },
      {
        title: "Uses correct cursor and touch indicators (and movement)",
        description: "Arrow, pointing hand or text beam depending on what is under it; a touch dot on mobile; eased travel along a slight arc",
      },
      {
        title: "Zooms in on key details",
        description: "The camera pushes in while the cursor travels, and stays sharp because zoomed frames are re-rendered, not upscaled",
      },
      {
        title: "Applies packaging tricks I've learned over the years",
        description: "Isolates the subject, paces for a viewer, holds on results, loops cleanly, and names the file for what it shows",
      },
    ],
  },
  {
    id: "toast-notification",
    name: "Toast Notification",
    category: "Notification",
    sourceFile: "toast-notification.tsx",
    description:
      "Toast notification system with multiple toasts, stacking animations, and hover effects using Motion for React",
    demo: <ToastDemo />,
    stage: "centered",
    steps: [
      { title: "Install dependencies", code: "npm install motion lucide-react" },
      {
        title: "Copy and paste the following code into your project.",
        listings: { usage: snippets.toastUsage, source: snippets.toastSource },
      },
    ],
    featuresLabel: "Features",
    features: [
      { title: "Multiple toasts support" },
      { title: "Stacking animations" },
      { title: "Hover to expand" },
      { title: "Auto-dismiss (configurable)" },
      { title: "4 variants (success, warning, danger, info)" },
      { title: "4 width options (sm, md, lg, full)" },
      { title: "Mobile responsive" },
      { title: "TypeScript support" },
    ],
    props: {
      columns: ["Component", "Prop", "Type", "Default"],
      rows: [
        ["Toast", "variant", "success | warning | danger | info", "info"],
        ["Toast", "width", "sm | md | lg | full", "md"],
        ["Toast", "duration", "number", "5000"],
        ["ToastContainer", "maxVisible", "number", "3"],
      ],
    },
  },
  {
    id: "family-style-modal",
    name: "Family Style Modal",
    category: "Modal",
    sourceFile: "family-style-modal.tsx",
    description:
      "Multi-step modal component with smooth animations and stateful workflow using Framer Motion",
    demo: <FamilyStyleModal />,
    stage: "fill",
    steps: [
      { title: "Install dependencies", code: "npm install motion lucide-react" },
      {
        title: "Copy and paste the following code into your project.",
        listings: { usage: snippets.familyStyleModalUsage, source: snippets.familyStyleModalSource },
      },
    ],
    featuresLabel: "Features",
    features: [
      { title: "Multi-step workflow (4 states)" },
      { title: "Layout animations with layoutId" },
      { title: "Staggered entrance animations" },
      { title: "Spring physics transitions" },
      { title: "Dark mode support" },
      { title: "Responsive design" },
      { title: "Auto-progression (processing to success)" },
      { title: "Backdrop blur effect" },
    ],
    props: {
      columns: ["Prop", "Type", "Default", "Description"],
      rows: [["-", "-", "-", "No props required. Component manages its own state."]],
      note: "The component is self-contained with internal state management. For customization, you can modify the source code directly.",
    },
  },
  {
    id: "origin-aware-cards",
    name: "Origin Aware Cards",
    category: "Animation",
    sourceFile: "origin-aware-cards.tsx",
    description: "Interactive card component with origin-aware animations using Framer Motion",
    demo: <OriginAwareCards />,
    stage: "centered",
    steps: [
      {
        title: "Copy and paste the following code into your project.",
        listings: { usage: snippets.originAwareCardsUsage, source: snippets.originAwareCardsSource },
      },
      {
        title: "Update the import paths to match your project setup.",
        body: "Make sure the import path matches where you saved the component file in your project.",
      },
      { title: "Install Motion if you haven't already", code: "npm install motion" },
    ],
    featuresLabel: "Features",
    features: [
      {
        title: "Origin-aware animations",
        description: "Cards expand from their exact position using layout animations",
      },
      { title: "Simple and clean", description: "Minimal design with smooth transitions" },
      { title: "Dark mode", description: "Fully styled for both light and dark themes" },
      { title: "Responsive", description: "Works seamlessly across all device sizes" },
    ],
    props: {
      columns: ["Prop", "Type", "Description"],
      rows: [
        [
          "cards",
          "Card[]",
          "Array of card objects with id, title, shortDescription, longDescription, and image",
        ],
      ],
    },
  },
];
