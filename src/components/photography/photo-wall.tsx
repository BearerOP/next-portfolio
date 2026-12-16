"use client";

import Image from "next/image";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { Button, Label } from "@/components/ds";

export interface Photograph {
  src: string;
  width: number;
  height: number;
}

/**
 * Three shapes, so the wall reads as one set: a photograph is cropped to the
 * nearest of them, about its middle. Opened, it is shown whole.
 */
const shapeOf = (width: number, height: number) => {
  const ratio = width / height;
  if (ratio > 1.2) return 3 / 2;
  if (ratio < 0.85) return 4 / 5;
  return 1;
};

/** What the tiles ask the image optimiser for; the viewer shows this copy until the large one arrives. */
const TILE_SIZES = "(min-width: 768px) 33vw, 50vw";
const TILE_RADIUS = 12;
const VIEW_RADIUS = 16;
/** Room kept around the open photograph, and under it for the controls. */
const MARGIN = 16;
const CONTROLS = 64;
/** A drag this far, or this fast, turns to the next photograph. */
const SWIPE_PX = 70;
const SWIPE_SPEED = 400;

const spring = { type: "spring", duration: 0.5, bounce: 0.12 } as const;

/**
 * The whole photograph inside a crop of it: a box of the photograph's own
 * shape that covers the crop and is centred on it. It is what `object-cover`
 * draws, as an element, so the picture can travel to the viewer at one scale
 * instead of being stretched from the crop's shape to its own.
 */
function coverBox(photo: Photograph, crop: number): CSSProperties {
  const own = photo.width / photo.height;
  if (own > crop) {
    const width = (own / crop) * 100;
    return { position: "absolute", top: 0, height: "100%", width: `${width}%`, left: `${(100 - width) / 2}%` };
  }
  const height = (crop / own) * 100;
  return { position: "absolute", left: 0, width: "100%", height: `${height}%`, top: `${(100 - height) / 2}%` };
}

type Ghost = { index: number; box: { left: number; top: number; width: number; height: number }; closing: boolean };

/**
 * The masonry wall, and the viewer a photograph opens in.
 *
 * A photograph grows out of its tile and goes back into it (a shared layout:
 * `layoutId`). The tiles themselves are plain; for the length of that one
 * move a stand-in is laid exactly over the tile, and it is the stand-in that
 * hands over to the viewer. That keeps the turn to the next photograph a
 * slide and not a second flight out of the wall.
 */
export function PhotoWall({ photographs }: { photographs: readonly Photograph[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const [ghost, setGhost] = useState<Ghost | null>(null);
  /** Which way the last turn went: the new photograph comes in from that side. */
  const [turn, setTurn] = useState(0);
  const [room, setRoom] = useState({ width: 0, height: 0 });
  const tiles = useRef<(HTMLButtonElement | null)[]>([]);
  const overlay = useRef<HTMLDivElement>(null);
  const closer = useRef(0);
  /** The tile focus returns to after closing. */
  const back = useRef<number | null>(null);
  const count = photographs.length;

  useEffect(() => {
    const measure = () => setRoom({ width: window.innerWidth, height: window.innerHeight });
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const boxOf = (index: number) => {
    const rect = tiles.current[index]?.getBoundingClientRect();
    return rect ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height } : null;
  };

  const show = (index: number) => {
    const box = boxOf(index);
    if (!box) return setOpen(index);
    window.clearTimeout(closer.current);
    setTurn(0);
    // The stand-in goes over the tile first, and the viewer takes its place once
    // Motion has measured it: two frames, since the first may run before Motion's own
    setGhost({ index, box, closing: false });
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        setOpen(index);
        setGhost(null);
      })
    );
  };

  const openNow = useRef(open);
  openNow.current = open;

  const close = useCallback(() => {
    const now = openNow.current;
    if (now === null) return;
    const tile = tiles.current[now];
    // The tile it goes back to may have been turned away from: bring it on screen first
    tile?.scrollIntoView({ block: "nearest" });
    const rect = tile?.getBoundingClientRect();
    setTurn(0);
    if (rect) {
      setGhost({ index: now, box: { left: rect.left, top: rect.top, width: rect.width, height: rect.height }, closing: true });
      // Should the flight never report its end (reduced motion), the stand-in still goes
      window.clearTimeout(closer.current);
      closer.current = window.setTimeout(() => setGhost(null), 700);
    }
    setOpen(null);
    back.current = now;
  }, []);

  const step = useCallback(
    (by: number) => {
      setTurn(by);
      setOpen((now) => (now === null ? now : (now + by + count) % count));
    },
    [count]
  );

  // While it is open: the keys, the page held still, and focus kept inside
  const isOpen = open !== null;
  useEffect(() => {
    if (!isOpen) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    overlay.current?.querySelector<HTMLElement>("[data-close] button, [data-close] a")?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
      if (event.key === "ArrowRight") step(1);
      if (event.key === "ArrowLeft") step(-1);
      if (event.key !== "Tab" || !overlay.current) return;
      const stops = Array.from(overlay.current.querySelectorAll<HTMLElement>("button, a[href]"));
      if (!stops.length) return;
      const at = stops.indexOf(document.activeElement as HTMLElement);
      event.preventDefault();
      stops[(at + (event.shiftKey ? -1 : 1) + stops.length) % stops.length].focus();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [isOpen, close, step]);

  // Focus goes back to the tile once its picture has landed and it can be seen again
  useEffect(() => {
    if (ghost || open !== null || back.current === null) return;
    tiles.current[back.current]?.focus({ preventScroll: true });
    back.current = null;
  }, [ghost, open]);

  useEffect(() => () => window.clearTimeout(closer.current), []);

  /** The photograph at its largest that still fits the window. */
  const fit = (photo: Photograph) => {
    const scale = Math.min(
      (room.width - MARGIN * 2) / photo.width,
      (room.height - MARGIN * 2 - CONTROLS) / photo.height,
      1
    );
    return { width: Math.round(photo.width * scale), height: Math.round(photo.height * scale) };
  };

  const shown = open === null ? null : photographs[open];
  const size = shown ? fit(shown) : null;
  const away = ghost ? photographs[ghost.index] : null;

  return (
    <>
      {/* Masonry by CSS columns, which fill top to bottom. In colour and rounded: see DESIGN.md */}
      <ul className="columns-2 gap-2 md:columns-3">
        {photographs.map((photo, index) => (
          <li key={photo.src} className="mb-2 break-inside-avoid">
            {/* ds-lint-disable-next-line raw-html -- the photograph is the button; Button is a text and icon control */}
            <button
              ref={(element) => {
                tiles.current[index] = element;
              }}
              type="button"
              onClick={() => show(index)}
              aria-label={`Open photograph ${index + 1} of ${count}`}
              className="relative block w-full cursor-zoom-in overflow-hidden rounded-xl border border-line bg-fill transition-transform duration-ui ease-out focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-highlight active:scale-95 motion-reduce:transition-none"
              style={{
                aspectRatio: shapeOf(photo.width, photo.height),
                // Its picture is out in the viewer, or on its way there or back
                visibility: open === index || ghost?.index === index ? "hidden" : undefined,
              }}
            >
              <Image
                src={photo.src}
                alt=""
                fill
                sizes={TILE_SIZES}
                // The first row is on screen at once; the rest load as they come up
                priority={index < 3}
                className="object-cover"
              />
            </button>
          </li>
        ))}
      </ul>

      {room.width > 0 &&
        createPortal(
          <>
            {/* The stand-in: exactly over its tile, and the other end of the viewer's shared layout */}
            {ghost && away && (
              <motion.div
                layoutId={`photo-${away.src}`}
                transition={spring}
                onLayoutAnimationComplete={() => ghost.closing && setGhost(null)}
                className="pointer-events-none fixed z-50 overflow-hidden"
                style={{ ...ghost.box, borderRadius: TILE_RADIUS }}
              >
                <motion.div
                  layoutId={`photo-picture-${away.src}`}
                  transition={spring}
                  style={coverBox(away, shapeOf(away.width, away.height))}
                >
                  <Image src={away.src} alt="" fill sizes={TILE_SIZES} className="object-cover" />
                </motion.div>
              </motion.div>
            )}

            <AnimatePresence>
              {isOpen && (
                <motion.div
                  key="backdrop"
                  aria-hidden="true"
                  className="fixed inset-0 z-40 bg-background/90 backdrop-blur-sm"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                />
              )}
            </AnimatePresence>

            <div
              ref={overlay}
              role="dialog"
              aria-modal="true"
              aria-label="Photograph"
              hidden={!isOpen && !ghost?.closing}
              // A press on the area around the picture closes it
              onClick={(event) => event.target === event.currentTarget && close()}
              className={isOpen ? "fixed inset-0 z-50" : "pointer-events-none fixed inset-0 z-50"}
            >
              <AnimatePresence initial={false} custom={turn}>
                {shown && size && open !== null && (
                  <motion.div
                    key={shown.src}
                    layoutId={`photo-${shown.src}`}
                    custom={turn}
                    variants={{
                      // A turn slides; opening and closing are the shared layout's to draw
                      enter: (way: number) => (way ? { x: way * 120, opacity: 0, scale: 0.94 } : {}),
                      rest: { x: 0, opacity: 1, scale: 1 },
                      leave: (way: number) => (way ? { x: way * -120, opacity: 0, scale: 0.94 } : { opacity: 0 }),
                    }}
                    initial="enter"
                    animate="rest"
                    exit="leave"
                    transition={spring}
                    drag="x"
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.35}
                    onDragEnd={(_, info) => {
                      if (info.offset.x < -SWIPE_PX || info.velocity.x < -SWIPE_SPEED) step(1);
                      else if (info.offset.x > SWIPE_PX || info.velocity.x > SWIPE_SPEED) step(-1);
                    }}
                    className="absolute cursor-grab touch-pan-y overflow-hidden bg-fill active:cursor-grabbing"
                    style={{
                      width: size.width,
                      height: size.height,
                      left: (room.width - size.width) / 2,
                      top: (room.height - CONTROLS - size.height) / 2,
                      borderRadius: VIEW_RADIUS,
                    }}
                  >
                    <motion.div layoutId={`photo-picture-${shown.src}`} transition={spring} className="absolute inset-0">
                      {/* The tile's copy is already here; the large one is drawn over it when it arrives */}
                      <Image src={shown.src} alt="" fill sizes={TILE_SIZES} className="object-cover" draggable={false} />
                      <Image
                        src={shown.src}
                        alt={`Photograph ${open + 1} of ${count}`}
                        fill
                        sizes="100vw"
                        className="object-cover"
                        draggable={false}
                      />
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>

              {isOpen && open !== null && (
                <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-2">
                  <Button size="sm" onClick={() => step(-1)} aria-label="Previous photograph" icon={<ArrowLeft className="size-4" />} />
                  <Label>
                    {open + 1} / {count}
                  </Label>
                  <Button size="sm" onClick={() => step(1)} aria-label="Next photograph" icon={<ArrowRight className="size-4" />} />
                  <span data-close="">
                    <Button size="sm" variant="ghost" onClick={close} icon={<X className="size-4" />}>
                      Close
                    </Button>
                  </span>
                </div>
              )}
            </div>
          </>,
          document.body
        )}
    </>
  );
}
