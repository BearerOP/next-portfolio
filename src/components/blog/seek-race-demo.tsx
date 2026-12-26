"use client";

import { Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { clock, frameAt } from "@/components/craft/seek-preview";
import { film } from "@/components/craft-page/seek-preview-demo";
import { Button, Label, Slider } from "@/components/ds";

const { duration, src, defaultTime: START } = film;
const frames = film.frames[1];
const SWEEP_MS = 2400;

interface Tally {
  /** Moments asked for, by the slider or the sweep. */
  asked: number;
  /** Pictures the video delivered. */
  shown: number;
  /** All the waiting for them, in ms. */
  waited: number;
}
const nothing: Tally = { asked: 0, shown: 0, waited: 0 };

/** All the sheets, so A is not still waiting for them while it is compared. Asked for once. */
let sheets: Promise<unknown> | undefined;
const loadSheets = () =>
  (sheets ??= Promise.all(
    [frames.src].flat().map(
      (sheet) =>
        new Promise((done) => {
          const image = new Image();
          image.onload = image.onerror = done;
          image.src = sheet;
        })
    )
  ));

/**
 * The two ways to get a preview picture, side by side and asked for the same
 * moments: cut from the storyboard, and seeked in a second copy of the video.
 * The wait for each seek is timed in the reader's own browser.
 */
export function SeekRaceDemo() {
  const video = useRef<HTMLVideoElement>(null);
  const wanted = useRef(START);
  const inFlight = useRef<{ time: number; since: number } | null>(null);
  const raf = useRef(0);
  const [time, setTime] = useState(START);
  const [tally, setTally] = useState(nothing);
  const [here, setHere] = useState(false);

  // One seek at a time, always to the newest moment, as the craft does it
  const seek = useCallback(() => {
    const element = video.current;
    if (!element || element.readyState === 0 || inFlight.current) return;
    inFlight.current = { time: wanted.current, since: performance.now() };
    element.currentTime = wanted.current;
  }, []);

  const seeked = () => {
    const done = inFlight.current;
    inFlight.current = null;
    if (!done) return;
    const waited = performance.now() - done.since;
    // The picture it opens on was not asked for by anyone
    setTally((last) => (last.asked ? { ...last, shown: last.shown + 1, waited: last.waited + waited } : last));
    if (wanted.current !== done.time) seek();
  };

  const ask = (next: number) => {
    if (next === wanted.current) return;
    wanted.current = next;
    setTime(next);
    setTally((last) => ({ ...last, asked: last.asked + 1 }));
    seek();
  };

  const sweep = async () => {
    cancelAnimationFrame(raf.current);
    await loadSheets();
    setHere(true);
    // It may have been pressed again, or left, in the meantime
    if (!video.current) return;
    cancelAnimationFrame(raf.current);
    setTally(nothing);
    const from = performance.now();
    const step = (now: number) => {
      const share = Math.min(1, Math.max(0, (now - from) / SWEEP_MS));
      ask(share * (duration - 1));
      if (share < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  };

  useEffect(() => {
    // The metadata can arrive before React is listening for it
    seek();
    return () => cancelAnimationFrame(raf.current);
  }, [seek]);

  const average = tally.shown ? Math.round(tally.waited / tally.shown) : null;

  return (
    <figure className="border border-line-strong">
      <div className="grid sm:grid-cols-2">
        <div className="border-b border-line sm:border-b-0 sm:border-r">
          <div className="flex h-8 items-center border-b border-line bg-fill px-3">
            <Label>A // Storyboards</Label>
          </div>
          <div
            role="img"
            aria-label={`The film at ${clock(time)}, from the storyboard`}
            className="relative aspect-video w-full overflow-hidden bg-fill-strong"
          >
            {/* A little larger than its box, so the frames beside it never show at the edges */}
            <div className="absolute -inset-1" style={frameAt(frames, time).style} />
          </div>
          <p className="border-t border-line p-3">
            <Label>{tally.asked} asked, {here ? "no wait" : "sheets loading"}</Label>
          </p>
        </div>
        <div>
          <div className="flex h-8 items-center border-b border-line bg-fill px-3">
            <Label>B // Second video</Label>
          </div>
          <video
            ref={video}
            src={src}
            muted
            playsInline
            preload="metadata"
            tabIndex={-1}
            aria-label={`The film at ${clock(time)}, from the video`}
            onLoadedMetadata={seek}
            onSeeked={seeked}
            className="block aspect-video w-full bg-fill-strong object-cover"
          />
          <p className="border-t border-line p-3">
            <Label>
              {tally.asked} asked, {tally.shown} shown{average === null ? "" : `, ${average}ms each`}
            </Label>
          </p>
        </div>
      </div>
      <div className="flex items-center gap-4 border-t border-line p-3">
        <Slider
          aria-label="Moment in the film"
          min={0}
          max={duration - 1}
          step={0.25}
          value={time}
          onChange={(next) => {
            cancelAnimationFrame(raf.current);
            void loadSheets().then(() => setHere(true));
            ask(next);
          }}
        />
        <Button size="sm" onClick={sweep} icon={<Play className="size-4" />}>
          Sweep
        </Button>
      </div>
      <figcaption className="border-t border-line p-3 text-xs leading-relaxed text-muted-foreground">
        Sweep runs along the whole film in {SWEEP_MS / 1000} seconds and asks both for a picture on every frame of the screen. The sheets are loaded before it starts; the video loads as it goes, and its wait is timed here, in your browser.
      </figcaption>
    </figure>
  );
}
