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
  /** Name the layer the frame starts on, before anything has been pointed at. */
  rest: (element: HTMLElement | null) => void;
  /** The layer the frame is on now. */
  on: HTMLElement | null;
}

const SelectionContext = createContext<Selection | null>(null);

/** The frame's colour: the layer's own, or the highlight. */
const RING = "var(--layer-ring, hsl(var(--highlight)))";

/** Long enough to cross the gap between two names without the frame blinking out. */
const LINGER_MS = 90;

/**
 * A stretch of the sheet whose names select like layers in a design tool. One
 * frame, with resize handles and a size tag, belongs to all of it: it slides to
 * the name you point at, the tag counts the frame's size as it changes, and
 * the frame stays on the last name pointed at. Wrap the names in `Layer`. A
 * `resting` layer holds the frame until then; without one the frame appears on
 * the first name pointed at.
 *
 * Used once, for the role line and the introduction in the profile. The frame
 * is the one place a selection is drawn in `highlight`, the colour design
 * tools use for it.
 */
export function LayerSelect({ children, className }: { children: ReactNode; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLSpanElement>(null);
  const tag = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(false);
  /** A pointer or the keyboard is on a layer: the size tag shows only then. */
  const [engaged, setEngaged] = useState(false);
  const [on, setOn] = useState<HTMLElement | null>(null);
  const shownNow = useRef(false);
  /** What the frame was last fitted to, to tell a real change of size from a first report. */
  const fitted = useRef({ width: 0, height: 0, box: 0 });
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
      // Each layer may bring its own colour
      if (element.dataset.ring) style.setProperty("--layer-ring", element.dataset.ring);
      else style.removeProperty("--layer-ring");
      fitted.current = { width: inner.width, height: inner.height, box: outer.width };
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
    // The frame stays where it is: only the size tag goes
    leaving.current = window.setTimeout(() => setEngaged(false), LINGER_MS);
  }, []);

  const rest = useCallback(
    (element: HTMLElement | null) => {
      if (element && !shownNow.current) place(element);
    },
    [place]
  );

  // The text rewraps with the sheet's width, and a layer may change its own
  // width (the role ticker): either way the frame follows, without easing
  useEffect(() => {
    if (!box.current) return;
    const observer = new ResizeObserver(() => {
      if (!on || !frame.current || !box.current) return;
      const now = on.getBoundingClientRect();
      const was = fitted.current;
      const same =
        Math.abs(now.width - was.width) < 0.5 &&
        Math.abs(now.height - was.height) < 0.5 &&
        Math.abs(box.current.getBoundingClientRect().width - was.box) < 0.5;
      // An observer reports once on starting: that must not cut short the frame's slide
      if (same) return;
      const style = frame.current.style;
      style.transitionProperty = "none";
      place(on);
      void frame.current.offsetWidth;
      style.transitionProperty = "";
    });
    observer.observe(box.current);
    if (on) observer.observe(on);
    return () => observer.disconnect();
  }, [place, on]);

  useEffect(
    () => () => {
      window.clearTimeout(leaving.current);
      cancelAnimationFrame(counting.current);
    },
    []
  );

  return (
    <SelectionContext.Provider value={{ select, clear, rest, on }}>
      <div ref={box} className={cn("relative", className)}>
        {children}
        {/* Width and height are animated, against the usual rule: the frame is absolutely placed
            with nothing depending on its layout, and a scaled border would not stay one pixel */}
        <span
          ref={frame}
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute left-0 top-0 z-10 border transition-[transform,width,height,opacity,border-color] duration-ui ease-in-out motion-reduce:transition-none",
            shown ? "opacity-100" : "opacity-0"
          )}
          style={{ borderColor: RING }}
        >
          <span className="absolute -left-1 -top-1 size-1.5 border bg-background" style={{ borderColor: RING }} />
          <span className="absolute -right-1 -top-1 size-1.5 border bg-background" style={{ borderColor: RING }} />
          <span className="absolute -bottom-1 -left-1 size-1.5 border bg-background" style={{ borderColor: RING }} />
          <span className="absolute -bottom-1 -right-1 size-1.5 border bg-background" style={{ borderColor: RING }} />
          <span
            ref={tag}
            className={cn(
              "absolute left-1/2 top-full mt-1.5 -translate-x-1/2 whitespace-nowrap px-1 py-0.5 font-mono text-label leading-none text-highlight-foreground transition-opacity duration-ui ease-out motion-reduce:transition-none",
              engaged ? "opacity-100" : "opacity-0"
            )}
            style={{ backgroundColor: RING }}
          />
        </span>
      </div>
    </SelectionContext.Provider>
  );
}

export interface LayerProps {
  /** The name. */
  children: ReactNode;
  /** Leave out for a name that is not a link. */
  href?: string;
  /** A square logo. In its own colours, unless `tint` is set. Leave out for a name alone. */
  logo?: string;
  /**
   * For a one-colour mark (a black shape on nothing): the colour it fills
   * with, from `brandTints`, or `currentColor` for the text colour. The mark
   * is then drawn as a mask, so it shows on the light and the dark sheet.
   */
  tint?: string;
  /** Holds the selection until a layer is pointed at. One per `LayerSelect`. */
  resting?: boolean;
  /** The frame's colour while it is on this layer, from `layerRings`. The highlight if left out. */
  ring?: string;
  className?: string;
}

/**
 * One selectable name inside `LayerSelect`. Its logo rests in grey and fills
 * with its colour from the edge the pointer came in by, and keeps it while the
 * frame is on it. Wrap it in a `Peek` to preview it in a card.
 */
export function Layer({ children, href, logo, tint, resting = false, ring, className }: LayerProps) {
  const selection = useContext(SelectionContext);
  const link = useRef<HTMLElement | null>(null);
  const colour = useRef<HTMLSpanElement>(null);
  const rest = selection?.rest;
  const selected = selection?.on === link.current && link.current !== null;

  useEffect(() => {
    if (!resting || !rest) return;
    rest(link.current);
    return () => rest(null);
  }, [resting, rest]);

  // The colour follows the frame: it stays while the frame is here, and goes when the frame does
  useEffect(() => {
    if (colour.current) colour.current.style.clipPath = selected ? "inset(0)" : hidden.right;
  }, [selected]);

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

  const content = (
    <>
      {logo && (
        <span className="relative mr-1.5 inline-block size-5 align-text-bottom">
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
      )}
      {children}
    </>
  );

  const shared = {
    "data-hover-sound": "",
    "data-ring": ring,
    onPointerEnter: (event: ReactPointerEvent<HTMLElement>) => {
      selection?.select(event.currentTarget);
      fill(nearestEdge(event));
    },
    onPointerLeave: () => selection?.clear(),
    className: cn(
      // The line's own typeface, in bold, on its baseline
      "relative mx-0.5 inline-block whitespace-nowrap px-1.5 py-0.5 align-baseline font-bold leading-normal focus-visible:outline-none",
      className
    ),
  };

  if (!href)
    return (
      <span ref={link} {...shared}>
        {content}
      </span>
    );

  return (
    // ds-lint-disable-next-line raw-html -- a layer draws its own selection frame; TextLink would underline inside it
    <a
      ref={(element) => {
        link.current = element;
      }}
      href={href}
      // A page of this site opens here; anywhere else opens beside it
      {...(href.startsWith("/") ? null : { target: "_blank", rel: "noopener noreferrer" })}
      onFocus={(event) => {
        // A pointer has already selected it; this is for the keyboard
        if (!event.currentTarget.matches(":focus-visible")) return;
        selection?.select(event.currentTarget);
        fill("left");
      }}
      onBlur={() => selection?.clear()}
      {...shared}
    >
      {content}
    </a>
  );
}
