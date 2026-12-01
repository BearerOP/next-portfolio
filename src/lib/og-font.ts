import { readFile } from "node:fs/promises";
import path from "node:path";

// Instrument Serif Italic, the face the name and the quotes are set in on the site (SIL OFL, see
// src/assets/fonts). Read from disk on first use; the preview pictures are drawn by Node, mostly at build time.
let serif: Promise<Buffer> | undefined;

/** The one font the preview pictures are drawn with. */
export const loadSerif = () =>
  (serif ??= readFile(path.join(process.cwd(), "src/assets/fonts/InstrumentSerif-Italic.ttf")));

export const serifFont = async () =>
  [{ name: "Instrument Serif", data: await loadSerif(), style: "italic" as const, weight: 400 as const }];
