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

interface Entry {
  element: HTMLElement;
  start: () => void;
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

const inPageOrder = (a: Entry, b: Entry) =>
  a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;

function again(ms: number) {
  window.clearTimeout(timer);
  timer = window.setTimeout(pump, Math.max(16, ms));
}

function pump() {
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
    entry.start();
    // The next one down gets its turn a beat later
    return again(STAGGER_MS);
  }
}

/** Joins the queue. `start` is called once, when it is this drawing's turn. */
export function joinDrawQueue(element: HTMLElement, start: () => void): QueueTicket {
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
