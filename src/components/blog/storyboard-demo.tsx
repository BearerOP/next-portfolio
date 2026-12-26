"use client";

import { useState } from "react";
import { Film, film, FilmCredit } from "@/components/craft-page/seek-preview-demo";
import { StoryboardPanel, type Preview } from "@/components/craft-page/storyboard-panel";

/**
 * The figure in the post on seek previews: the player, and under it the
 * storyboards it is reading from, each appearing as the player fetches it.
 */
export function StoryboardDemo() {
  const [preview, setPreview] = useState<Preview>({ time: null, sheets: [] });
  return (
    <figure className="border border-line-strong">
      <div className="bg-hatch p-4">
        <Film onPreview={setPreview} />
      </div>
      <StoryboardPanel levels={film.frames} preview={preview} className="border-t border-line" />
      <figcaption className="border-t border-line p-3 text-xs leading-relaxed text-muted-foreground">
        Point at the red bar, or hold it and drag. Film: <FilmCredit />
      </figcaption>
    </figure>
  );
}
