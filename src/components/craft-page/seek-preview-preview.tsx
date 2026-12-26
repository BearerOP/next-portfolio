"use client";

import { Film, FilmCredit } from "./seek-preview-demo";

/** The Seek Preview figure on the home page: the player, full width. */
export function SeekPreviewPreview() {
  return (
    <div>
      <div className="flex justify-center bg-hatch p-4 sm:px-8 sm:py-6">
        <div className="w-full max-w-2xl">
          <Film />
        </div>
      </div>
      <p className="border-t border-line px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        <FilmCredit />
      </p>
    </div>
  );
}
