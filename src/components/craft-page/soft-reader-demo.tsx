"use client";

import { useState } from "react";
import { SOFT_READER_ICONS, SoftReader, type SoftReaderPage, type SoftReaderProps } from "@/components/craft/soft-reader";
import { Label, Segmented, Slider } from "@/components/ds";
import { cn } from "@/lib/utils";

/** The site's own sound switch, read before each sound. */
const muted = () => window.localStorage.getItem("kobra-sound-muted") === "1";

export const readerPages: readonly SoftReaderPage[] = [
  {
    id: "story",
    label: "Story",
    icon: SOFT_READER_ICONS.book,
    paragraphs: [
      "The last bus to the salt lake leaves at ten past six, and on most evenings nobody is on it but Meera and the driver.",
      "She sits by the left window, where the rubber has come loose and the wind hums one long note all the way out of town.",
      "That evening the lake had gone completely still. No birds, no boats, only the sky lying on its back in the water.",
      "She took off her shoes and walked in up to her ankles. The ripples went out in rings and, a long way off, something sent them back.",
      "Not an echo. An echo repeats what you said. This came slower, and a little kinder, the way a friend answers a question you were afraid to ask.",
      "So she took another step, just to be sure. The water thought about it. Then, from the far side of the lake, came two small rings in reply.",
      "Meera laughed out loud. Behind her the driver switched off his engine, folded his newspaper and, without a word, began to untie his shoes.",
      "They stood there until the first star came out, and then until the second one answered it.",
      "On the way home the window hummed its one long note. For the first time, she hummed along.",
    ],
  },
  {
    id: "letters",
    label: "Letters",
    icon: SOFT_READER_ICONS.talk,
    paragraphs: [
      "Dear Meera, I read your story on the night train and missed my stop. I am writing this from a platform I have never seen before. It is rather nice here.",
      "Dear Meera, my grandfather drove that bus for thirty years. He says he never once untied his shoes, but he smiled for a long time before he said it.",
      "Dear Meera, I went to the lake with my daughter. We waited an hour and nothing answered. Then she told me I was standing too loudly.",
      "Dear Meera, what does the second star say?",
      "Dear Meera, I have started taking the seat by the window that hums. Somebody had already left a cushion on it.",
      "Dear Meera, please write another one. I have found my way home now and have nothing to read.",
    ],
  },
  {
    id: "kept",
    label: "Lines worth keeping",
    icon: SOFT_READER_ICONS.star,
    paragraphs: [
      "The sky lying on its back in the water.",
      "An echo repeats what you said.",
      "The way a friend answers a question you were afraid to ask.",
      "The water thought about it.",
      "Until the first star came out, and then until the second one answered it.",
      "She told me I was standing too loudly.",
      "I have found my way home now and have nothing to read.",
      "For the first time, she hummed along.",
    ],
  },
];

/** The reader alone, in the middle of the box it is given. It opens a few lines in, where its top is already soft. */
export function ReaderFigure({ blur, shrink, align, className }: Pick<SoftReaderProps, "blur" | "shrink" | "align" | "className">) {
  return (
    <div className={cn("flex w-full items-center justify-center bg-fill-strong px-6 py-12 font-sans", className)}>
      <SoftReader pages={readerPages} blur={blur} shrink={shrink} align={align} start={5} muted={muted} />
    </div>
  );
}

const sides = [
  { value: "left", label: "Left" },
  { value: "center", label: "Center" },
  { value: "right", label: "Right" },
] as const;

/** The reader, how soft its lines leave, and to which side. */
export function SoftReaderDemo() {
  const [blur, setBlur] = useState(1);
  const [shrink, setShrink] = useState(1);
  const [align, setAlign] = useState<(typeof sides)[number]["value"]>("center");
  return (
    <div className="w-full">
      <ReaderFigure blur={blur} shrink={shrink} align={align} />
      <div className="grid border-t border-line sm:grid-cols-2">
        <div className="flex items-center gap-4 p-4">
          <Label>Blur</Label>
          <Slider aria-label="Blur" value={blur} max={2} step={0.1} onChange={setBlur} />
          <Label tone="default">{blur.toFixed(1)}</Label>
        </div>
        <div className="flex items-center gap-4 border-t border-line p-4 sm:border-l sm:border-t-0">
          <Label>Shrink</Label>
          <Slider aria-label="Shrink" value={shrink} max={2} step={0.1} onChange={setShrink} />
          <Label tone="default">{shrink.toFixed(1)}</Label>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-line p-4 sm:col-span-2">
          <Label>Shrinks to</Label>
          <Segmented aria-label="Side the lines shrink to" options={sides} value={align} onChange={setAlign} />
        </div>
      </div>
    </div>
  );
}
