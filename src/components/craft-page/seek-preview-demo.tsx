"use client";

import { useState } from "react";
import { SeekPreview, type SeekPreviewProps } from "@/components/craft/seek-preview";
import { Label, Segmented, TextLink } from "@/components/ds";
import { cn } from "@/lib/utils";
import { StoryboardPanel, type Preview } from "./storyboard-panel";

const images = "/images/craft/gran-dillama";

/**
 * An open film with its storyboards in two levels, both made from the film with ffmpeg: one sheet of
 * tiny frames for the whole of it, and six sheets of larger ones, a frame for every second.
 */
export const film = {
  title: "Caminandes: Gran Dillama",
  src: "/videos/craft/gran-dillama.mp4",
  poster: `${images}-poster.webp`,
  duration: 146,
  defaultTime: 37.5,
  frames: [
    { src: `${images}-0.webp`, columns: 10, rows: 8, interval: 2, width: 80, height: 45, count: 73 },
    {
      src: [1, 2, 3, 4, 5, 6].map((sheet) => `${images}-${sheet}.webp`),
      columns: 5,
      rows: 5,
      interval: 1,
      width: 320,
      height: 180,
      count: 146,
    },
  ],
} satisfies SeekPreviewProps;

const source =
  "https://commons.wikimedia.org/wiki/File:Caminandes_-_Gran_Dillama_-_Blender_Foundation%27s_new_Open_Movie.webm";
const licence = "https://creativecommons.org/licenses/by-sa/3.0";

/** Only the mini player is cut into chapters; YouTube's bar is one piece for a video without them. */
const chapters = [
  { title: "The pampa", start: 0 },
  { title: "Something green", start: 34 },
  { title: "The other side", start: 46 },
  { title: "The shock", start: 60 },
  { title: "Power", start: 88 },
  { title: "Morning", start: 100 },
  { title: "Credits", start: 119 },
];

const layouts = [
  { value: "video", label: "YouTube" },
  { value: "mini", label: "Mini" },
] as const;
const sources = [
  { value: "sheets", label: "Storyboards" },
  { value: "video", label: "Second video" },
] as const;

/** The craft as this site shows it: the film above, in the site's sans. */
export function Film({ className, ...props }: Partial<SeekPreviewProps>) {
  return (
    <SeekPreview {...film} chapters={props.layout === "mini" ? chapters : undefined} className={cn("font-sans", className)} {...props} />
  );
}

/** The film is CC BY-SA, which asks for its makers' names wherever it is shown. */
export function FilmCredit() {
  return (
    <>
      <TextLink href={source}>Caminandes: Gran Dillama</TextLink>, (CC) caminandes.com, Blender Foundation, by Pablo Vazquez, Beorn Leonard and Francesco Siddi, music by Jan Morgenstern,{" "}
      <TextLink href={licence}>CC BY-SA 3.0</TextLink>. Made smaller, and cut into frames.
    </>
  );
}

export function SeekPreviewDemo() {
  const [layout, setLayout] = useState<(typeof layouts)[number]["value"]>("video");
  const [source, setSource] = useState<(typeof sources)[number]["value"]>("sheets");
  const [preview, setPreview] = useState<Preview>({ time: null, sheets: [] });
  const sheets = source === "sheets";

  return (
    <div className="w-full">
      <div className={cn("flex justify-center bg-hatch px-4", layout === "mini" ? "h-96 items-end pb-20" : "py-8")}>
        <div className={cn("w-full", layout === "mini" ? "max-w-lg" : "max-w-2xl")}>
          <Film layout={layout} frames={sheets ? film.frames : undefined} onPreview={setPreview} />
        </div>
      </div>
      <p className="border-t border-line px-4 py-3 text-center text-sm text-muted-foreground" aria-live="polite">
        {sheets
          ? "Point at the bar. Or hold it, drag, and pull up for the filmstrip."
          : "The same bar, asking a hidden copy of the video for each frame instead."}
      </p>
      {sheets && <StoryboardPanel levels={film.frames} preview={preview} className="border-t border-line" />}
      <div className="flex flex-wrap items-end gap-x-6 gap-y-4 border-t border-line p-4">
        <div className="flex flex-col items-start gap-2">
          <Label>Player</Label>
          <Segmented aria-label="Player" options={layouts} value={layout} onChange={setLayout} />
        </div>
        <div className="flex flex-col items-start gap-2">
          <Label>Frames from</Label>
          <Segmented aria-label="Frames from" options={sources} value={source} onChange={setSource} />
        </div>
      </div>
      <p className="border-t border-line px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        <FilmCredit />
      </p>
    </div>
  );
}
