import { readFile } from "node:fs/promises";
import path from "node:path";

// Poppins Regular, the face of the home page's link preview (SIL OFL, see src/assets/fonts). The page
// previews and the quote pictures follow it. Read from disk on first use; the pictures are drawn by Node,
// mostly at build time. The path is written out in full so the build can see which file a route needs.
let sans: Promise<Buffer> | undefined;

export const loadSans = () => (sans ??= readFile(path.join(process.cwd(), "src/assets/fonts/Poppins-Regular.ttf")));

/** The one font the preview pictures are drawn with. */
export const sansFont = async () =>
  [{ name: "Poppins", data: await loadSans(), style: "normal" as const, weight: 400 as const }];
