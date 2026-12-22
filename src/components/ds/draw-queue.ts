/**
 * Keeps the page's wireframe drawings in step. Every `DrawIn` and every
 * `SkeletonReveal reveal="draw"` joins this queue, and they start strictly in
 * the order they sit on the page, a beat apart: profile, then the graph, then
 * the next panel down, however their data happens to arrive.
 *
 * A drawing starts when it is on screen and ready (its data in, fonts loaded),
 * every drawing above it that is on screen has started, and the one before it
 * began at least `STAGGER_MS` ago. A drawing that is on screen but not ready
 * holds back the ones below it, so a slow request cannot be overtaken; if it
 * is still not ready after `MAX_WAIT_MS` the ones below go ahead without it.
 * Drawings that are off screen neither start nor hold anything back.
 */

/** The beat between one drawing starting and the next. */
const STAGGER_MS = 320;
/** How long a drawing that is not ready may hold back the ones below it. */
const MAX_WAIT_MS = 3500;
/** The splash on a first visit, and a panel's own fade-up, have to finish before anything is measured. */
const AFTER_SPLASH_MS = 1050;
const AFTER_ENTRANCE_MS = 380;

/** How long the page's own arrival takes, from the moment a component mounts. */
export const openingWait = () => (document.documentElement.dataset.splash === "seen" ? AFTER_ENTRANCE_MS : AFTER_SPLASH_MS);

/** What a drawing hands back as it starts: settled once its content is fully in. Nothing, if it could not draw. */
type Drawing = Promise<unknown> | undefined | void;

interface Entry {
  element: HTMLElement;
  start: () => Drawing;
  ready: boolean;
  visible: boolean;
  /** When it last came on screen, for the wait limit. */
  since: number;
}

export interface QueueTicket {
  setReady: (ready: boolean) => void;
  setVisible: (visible: boolean) => void;
  /** Leave the queue without drawing (on unmount). */
  leave: () => void;
}

const entries = new Set<Entry>();
let lastStart = -Infinity;
let timer: number | undefined;
/** Drawings that have started and are not all in yet. */
let inFlight = 0;
/** Callers of `whenContentIsIn` that are still waiting. Each looks again when the queue has moved. */
const waiting = new Set<() => void>();
const tell = () => waiting.forEach((look) => look());

const inPageOrder = (a: Entry, b: Entry) =>
  a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;

function again(ms: number) {
  window.clearTimeout(timer);
  timer = window.setTimeout(pump, Math.max(16, ms));
}

function pump() {
  advance();
  tell();
}

function advance() {
  window.clearTimeout(timer);
  const now = performance.now();

  for (const entry of Array.from(entries).sort(inPageOrder)) {
    if (!entry.visible) continue;

    if (!entry.ready) {
      const left = entry.since + MAX_WAIT_MS - now;
      // Hold the line for it, for a while
      if (left > 0) return again(left);
      continue;
    }

    const beat = lastStart + STAGGER_MS - now;
    if (beat > 0) return again(beat);

    entries.delete(entry);
    lastStart = now;
    const drawing = entry.start();
    if (drawing) {
      inFlight += 1;
      const landed = () => {
        inFlight -= 1;
        tell();
      };
      drawing.then(landed, landed);
    }
    // The next one down gets its turn a beat later
    return again(STAGGER_MS);
  }
}

/**
 * Joins the queue. `start` is called once, when it is this drawing's turn; it returns the run's
 * `finished`, so the queue knows when the content is in.
 */
export function joinDrawQueue(element: HTMLElement, start: () => Drawing): QueueTicket {
  const entry: Entry = { element, start, ready: false, visible: false, since: 0 };
  entries.add(entry);
  return {
    // Each of these only asks for a look at the queue a frame later. Several boxes come on screen
    // in the same frame but report it one by one; deciding on the first report would let a lower
    // panel start before the one above it had said it was there too.
    setReady(ready) {
      entry.ready = ready;
      again(0);
    },
    setVisible(visible) {
      if (visible && !entry.visible) entry.since = performance.now();
      entry.visible = visible;
      again(0);
    },
    leave() {
      entries.delete(entry);
      again(0);
    },
  };
}

/** Something on screen is being drawn, or is waiting to be. What is off screen is not waited for. */
const drawing = () => inFlight > 0 || Array.from(entries).some((entry) => entry.visible);

/**
 * Calls back once, when the content on screen is in: the splash and the panels' entrances are
 * over, a beat has passed, and every drawing on screen has finished. For what should come after
 * the content (the lotus in the margins). On a page with nothing to draw, or on a return to one
 * that has drawn already, that is the wait alone. Returns a way to stop waiting.
 */
export function whenContentIsIn(callback: () => void) {
  let waited = false;
  const look = () => {
    if (!waited || drawing()) return;
    stop();
    callback();
  };
  const clock = window.setTimeout(() => {
    waited = true;
    look();
  }, openingWait() + STAGGER_MS);
  const stop = () => {
    window.clearTimeout(clock);
    waiting.delete(look);
  };
  waiting.add(look);
  return stop;
}

/**
 * Drawings that have already played since the page was loaded, by name. A drawing is for the
 * arrival: coming back to a page from another one must not play it again, so a named drawing
 * plays once and its content simply shows after that. A reload starts over.
 */
const drawn = new Set<string>();
export const hasDrawn = (name: string) => drawn.has(name);
export const markDrawn = (name: string) => void drawn.add(name);

/** A box counts as on screen once its top is clear of the bottom 15% of the window, whatever its height. */
export const ON_SCREEN: IntersectionObserverInit = { rootMargin: "0px 0px -15% 0px", threshold: 0 };

/** The wireframe runtime, loaded once and only when something is about to be drawn. */
let runtime: Promise<typeof import("@/vendor/transitions-ui-generation/ui-generation.js")> | undefined;
export const loadDrawRuntime = () => (runtime ??= import("@/vendor/transitions-ui-generation/ui-generation.js"));
