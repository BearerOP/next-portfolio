"use client";

import { Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Dial, SkyWindow, Stops, Strip, SunPath, Tuner, type DayDialProps } from "@/components/craft/day-dials";
import { DitherFooter, TIMES } from "@/components/craft/dither-footer";
import { DITHER_BUTTERFLY, DITHER_IMAGE, DITHER_TITLE, sheetStyle } from "@/components/craft-page/dither-footer-demo";
import { Button, Tabs } from "@/components/ds";

const sliders = [
  {
    id: "path",
    label: "Sun path",
    note: "The one the footer now ships with. The day as one wave over a horizon line. The sun rides it and sets behind the line; what comes out underneath is the moon, on a dotted path. Drag anywhere along it.",
    Control: SunPath,
  },
  {
    id: "tuner",
    label: "Tuner",
    note: "The needle stays put and the day slides under it, like a radio scale: a tick every quarter hour, a numeral every three. It has no ends, so midnight is somewhere you pass through.",
    Control: Tuner,
  },
  {
    id: "strip",
    label: "Strip",
    note: "Twenty-four skies in a row, each dithered into the next the way the picture is. A frame picks the hour and the sun or moon rides above it.",
    Control: Strip,
  },
  {
    id: "dial",
    label: "Dial",
    note: "Sun and moon on one arm over a patch of ground. Turn it like a knob: as one goes down on the right the other comes up on the left.",
    Control: Dial,
  },
  {
    id: "window",
    label: "Window",
    note: "A small sky of its own, with hills, stars and both lights. Drag across it to turn the large one; the notch under the frame is where you are in the day.",
    Control: SkyWindow,
  },
  {
    id: "stops",
    label: "Stops",
    note: "Four named times to press, and a rail between them to drag. Pressing one runs the day round to it the short way.",
    Control: Stops,
  },
] as const satisfies readonly { id: string; label: string; note: string; Control: ((props: DayDialProps) => JSX.Element) }[];

/** Each direction on the footer itself, turning the same day. */
export function DaySliders() {
  const [id, setId] = useState<(typeof sliders)[number]["id"]>("path");
  const [time, setTime] = useState<number>(TIMES.day);
  const frame = useRef(0);
  const slider = sliders.find((one) => one.id === id) ?? sliders[0];
  const Control = slider.Control;

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  /** Midnight to midnight in ten seconds, to watch a control move. */
  const run = () => {
    cancelAnimationFrame(frame.current);
    const began = performance.now();
    const tick = (now: number) => {
      const at = Math.min(1, (now - began) / 10000);
      setTime(at === 1 ? TIMES.day : at);
      if (at < 1) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };

  return (
    <>
      <Tabs aria-label="Day slider" items={sliders} value={id} onChange={setId} />
      <div className="flex items-start justify-between gap-4 border-b border-line p-4">
        <p className="text-sm leading-relaxed text-muted-foreground">{slider.note}</p>
        <Button size="sm" variant="secondary" icon={<Play className="size-4" />} onClick={run}>
          Run a day
        </Button>
      </div>
      <div className="relative">
        <DitherFooter
          title={DITHER_TITLE}
          style={sheetStyle}
          image={DITHER_IMAGE}
          butterfly={DITHER_BUTTERFLY}
          landscape
          time={time}
          onTimeChange={setTime}
          timeSlider={false}
        />
        <div className="absolute inset-x-0 bottom-0 flex justify-end p-6 sm:p-10">
          <Control value={time} onChange={setTime} />
        </div>
      </div>
    </>
  );
}
