"use client";

import Image from "next/image";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

type Edge = "left" | "right" | "top" | "bottom";

/** The logo's colour, wiped fully out towards each edge. */
const hidden: Record<Edge, string> = {
  left: "inset(0 100% 0 0)",
  right: "inset(0 0 0 100%)",
  top: "inset(0 0 100% 0)",
  bottom: "inset(100% 0 0 0)",
};

/** Which edge of the element the pointer is nearest: where it came in, or where it left. */
function nearestEdge(event: ReactPointerEvent<HTMLElement>): Edge {
  const box = event.currentTarget.getBoundingClientRect();
  const distances: [Edge, number][] = [
    ["left", event.clientX - box.left],
    ["right", box.right - event.clientX],
    ["top", event.clientY - box.top],
    ["bottom", box.bottom - event.clientY],
  ];
  return distances.reduce((nearest, next) => (next[1] < nearest[1] ? next : nearest))[0];
}

/** The logo's shape as a mask, so the box's background colour draws it. */
const mask = (logo: string) => ({
  maskImage: `url(${logo})`,
  WebkitMaskImage: `url(${logo})`,
  maskSize: "contain",
  WebkitMaskSize: "contain",
  maskRepeat: "no-repeat",
  WebkitMaskRepeat: "no-repeat",
  maskPosition: "center",
  WebkitMaskPosition: "center",
});

interface Selection {
  select: (element: HTMLElement) => void;
  clear: () => void;
  /** Name the layer the frame rests on while nothing is pointed at. */
  rest: (element: HTMLElement | null) => void;
  /** The layer the frame is on now. */
  on: HTMLElement | null;
}

const SelectionContext = createContext<Selection | null>(null);

/** Long enough to cross the gap between two names without the frame blinking out. */
const LINGER_MS = 90;

/**
 * A paragraph whose names select like layers in a design tool. One frame,
 * with resize handles and a size tag, belongs to the whole paragraph: it
 * slides to the name you point at, and the tag counts the frame's size as it
 * changes. Wrap the names in `Layer`. A `resting` layer holds the frame while
 * nothing is pointed at, so the frame is one shared element that leaves it and
 * comes home; without one the frame appears on the first name pointed at.
 *
 * Used once, for the introduction in the profile. The frame is the one place
 * a selection is drawn in `highlight`, the colour design tools use for it.
 */
export function LayerSelect({ children }: { children: ReactNode }) {
  const box = useRef<HTMLParagraphElement>(null);
  const frame = useRef<HTMLSpanElement>(null);
  const tag = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(false);
  /** A pointer or the keyboard is on a layer: the size tag shows only then. */
  const [engaged, setEngaged] = useState(false);
  const [on, setOn] = useState<HTMLElement | null>(null);
  const home = useRef<HTMLElement | null>(null);
  const shownNow = useRef(false);
  const leaving = useRef(0);
  const counting = useRef(0);

  const count = useCallback(() => {
    cancelAnimationFrame(counting.current);
    const until = performance.now() + 260;
    const tick = () => {
      if (frame.current && tag.current)
        tag.current.textContent = `${Math.round(frame.current.offsetWidth)} × ${Math.round(frame.current.offsetHeight)}`;
      if (performance.now() < until) counting.current = requestAnimationFrame(tick);
    };
    tick();
  }, []);

  const place = useCallback(
    (element: HTMLElement) => {
      if (!box.current || !frame.current) return;
      const outer = box.current.getBoundingClientRect();
      const inner = element.getBoundingClientRect();
      const style = frame.current.style;
      // The first selection appears in place; only a change of selection travels
      if (!shownNow.current) style.transitionProperty = "opacity";
      style.transform = `translate(${inner.left - outer.left}px, ${inner.top - outer.top}px)`;
      style.width = `${inner.width}px`;
      style.height = `${inner.height}px`;
      if (!shownNow.current) {
        void frame.current.offsetWidth;
        style.transitionProperty = "";
      }
      shownNow.current = true;
      setShown(true);
      setOn(element);
      count();
    },
    [count]
  );

  const select = useCallback(
    (element: HTMLElement) => {
      window.clearTimeout(leaving.current);
      setEngaged(true);
      place(element);
    },
    [place]
  );

  const clear = useCallback(() => {
    window.clearTimeout(leaving.current);
    leaving.current = window.setTimeout(() => {
      setEngaged(false);
      if (home.current) return place(home.current);
      shownNow.current = false;
      setShown(false);
      setOn(null);
    }, LINGER_MS);
  }, [place]);

  const rest = useCallback(
    (element: HTMLElement | null) => {
      home.current = element;
      if (element && !shownNow.current) place(element);
    },
    [place]
  );

  // The paragraph rewraps with the sheet's width, and the frame follows its layer
  const onNow = useRef(on);
  onNow.current = on;
  useEffect(() => {
    if (!box.current) return;
    const observer = new ResizeObserver(() => {
      if (!onNow.current || !frame.current) return;
      const style = frame.current.style;
      style.transitionProperty = "none";
      place(onNow.current);
      void frame.current.offsetWidth;
      style.transitionProperty = "";
    });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, [place]);

  useEffect(
    () => () => {
      window.clearTimeout(leaving.current);
      cancelAnimationFrame(counting.current);
    },
    []
  );

  return (
    <SelectionContext.Provider value={{ select, clear, rest, on }}>
      <p ref={box} className="relative text-sm leading-loose">
        {children}
        {/* Width and height are animated, against the usual rule: the frame is absolutely placed
            with nothing depending on its layout, and a scaled border would not stay one pixel */}
        <span
          ref={frame}
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute left-0 top-0 z-10 border border-highlight transition-[transform,width,height,opacity] duration-ui ease-in-out motion-reduce:transition-none",
            shown ? "opacity-100" : "opacity-0"
          )}
        >
          <span className="absolute -left-1 -top-1 size-1.5 border border-highlight bg-background" />
          <span className="absolute -right-1 -top-1 size-1.5 border border-highlight bg-background" />
          <span className="absolute -bottom-1 -left-1 size-1.5 border border-highlight bg-background" />
          <span className="absolute -bottom-1 -right-1 size-1.5 border border-highlight bg-background" />
          <span
            ref={tag}
            className={cn(
              "absolute left-1/2 top-full mt-1.5 -translate-x-1/2 whitespace-nowrap bg-highlight px-1 py-0.5 font-mono text-label leading-none text-highlight-foreground transition-opacity duration-ui ease-out motion-reduce:transition-none",
              engaged ? "opacity-100" : "opacity-0"
            )}
          />
        </span>
      </p>
    </SelectionContext.Provider>
  );
}

export interface LayerProps {
  /** The name. */
  children: ReactNode;
  href: string;
  /** A square logo. In its own colours, unless `tint` is set. */
  logo: string;
  /**
   * For a one-colour mark (a black shape on nothing): the colour it fills
   * with, from `brandTints`, or `currentColor` for the text colour. The mark
   * is then drawn as a mask, so it shows on the light and the dark sheet.
   */
  tint?: string;
  /**
   * Holds the selection while nothing is pointed at: the frame starts here and
   * comes back here. One per paragraph.
   */
  resting?: boolean;
}

/**
 * One selectable name inside `LayerSelect`. Its logo rests in grey and fills
 * with its colour from the edge the pointer came in by, then empties towards
 * the edge it leaves by. A `resting` layer is selected, in colour, until
 * another is.
 */
export function Layer({ children, href, logo, tint, resting = false }: LayerProps) {
  const selection = useContext(SelectionContext);
  const link = useRef<HTMLAnchorElement>(null);
  const colour = useRef<HTMLSpanElement>(null);
  const rest = selection?.rest;
  const selected = selection?.on === link.current && link.current !== null;

  useEffect(() => {
    if (!resting || !rest) return;
    rest(link.current);
    return () => rest(null);
  }, [resting, rest]);

  // The resting layer's colour follows the frame: in when it comes home, out when it leaves
  useEffect(() => {
    if (!resting || !colour.current) return;
    colour.current.style.clipPath = selected ? "inset(0)" : hidden.right;
  }, [resting, selected]);

  const fill = (from: Edge) => {
    const element = colour.current;
    if (!element) return;
    // Start emptied towards the entry edge, without animating there, then fill
    element.style.transitionProperty = "none";
    element.style.clipPath = hidden[from];
    void element.offsetWidth;
    element.style.transitionProperty = "";
    element.style.clipPath = "inset(0)";
  };
  const empty = (towards: Edge) => {
    if (colour.current) colour.current.style.clipPath = hidden[towards];
  };

  return (
    // ds-lint-disable-next-line raw-html -- a layer draws its own selection frame; TextLink would underline inside it
    <a
      ref={link}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      data-hover-sound=""
      onPointerEnter={(event) => {
        selection?.select(event.currentTarget);
        fill(nearestEdge(event));
      }}
      onPointerLeave={(event) => {
        selection?.clear();
        // The frame comes straight back to the resting layer, so it keeps its colour
        if (!resting) empty(nearestEdge(event));
      }}
      onFocus={(event) => {
        // A pointer has already selected it; this is for the keyboard
        if (!event.currentTarget.matches(":focus-visible")) return;
        selection?.select(event.currentTarget);
        fill("left");
      }}
      onBlur={() => {
        selection?.clear();
        if (!resting) empty("left");
      }}
      className="mx-0.5 inline-flex items-center gap-1.5 whitespace-nowrap px-1.5 align-middle font-sans font-semibold focus-visible:outline-none"
    >
      <span className="relative size-5 shrink-0">
        {tint ? (
          <span className="absolute inset-0 bg-muted-foreground opacity-60" style={mask(logo)} />
        ) : (
          <Image src={logo} alt="" width={20} height={20} className="size-5 opacity-60 grayscale" />
        )}
        <span
          ref={colour}
          className="absolute inset-0 transition-[clip-path] duration-panel ease-out motion-reduce:transition-none"
          style={{ clipPath: hidden.left }}
        >
          {tint ? (
            <span className="absolute inset-0" style={{ ...mask(logo), backgroundColor: tint }} />
          ) : (
            <Image src={logo} alt="" width={20} height={20} className="size-5" />
          )}
        </span>
      </span>
      {children}
    </a>
  );
}
