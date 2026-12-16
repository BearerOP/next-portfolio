// Makes the web copies of the photographs.
//
//   pnpm photos
//
// Originals live in photos/photography (not served, not committed). Each one is
// turned upright, has any black bars around it cut off, is scaled to fit 1600px, and saved as a JPEG in
// public/images/photography. The list the site reads, with each picture's
// size, goes to src/data/photography.json in file-name order: the first five
// are the ones the introduction deals out on hover.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, extname, join } from "node:path";
import sharp from "sharp";

const FROM = "photos/photography";
const TO = "public/images/photography";
const LIST = "src/data/photography.json";
const LONG_EDGE = 1600;

/**
 * Photographs saved on their side, with nothing in the file to say so: the
 * web copy's name, and the degrees to turn it (negative is anticlockwise).
 */
const TURN = {
  "img-3445": -90,
  "img-6672": -90,
  "img-7375": -90,
  "img-8035": -90,
  "img-8382": -90,
  "img-8467": -90,
  "img-8519": -90,
  "img-9350": -90,
  "img-9611": -90,
};

if (!existsSync(FROM)) {
  console.error(`No ${FROM} folder. Put the original photographs there.`);
  process.exit(1);
}

const files = readdirSync(FROM)
  .filter((file) => /\.(jpe?g|png|webp|avif|heic|heif)$/i.test(file))
  .sort((a, b) => a.localeCompare(b, "en", { numeric: true, sensitivity: "base" }));

rmSync(TO, { recursive: true, force: true });
mkdirSync(TO, { recursive: true });
mkdirSync("src/data", { recursive: true });
const scratch = mkdtempSync(join(tmpdir(), "photos-"));

const list = [];
for (const file of files) {
  let source = join(FROM, file);
  // sharp's own build cannot read HEIC; macOS can
  if (/\.hei[cf]$/i.test(file)) {
    const converted = join(scratch, `${basename(file, extname(file))}.jpg`);
    try {
      execFileSync("sips", ["-s", "format", "jpeg", source, "--out", converted], { stdio: "ignore" });
      source = converted;
    } catch {
      console.warn(`Skipped ${file}: HEIC needs macOS (sips) to convert.`);
      continue;
    }
  }
  const name = `${basename(file, extname(file)).toLowerCase().replace(/[^a-z0-9]+/g, "-")}.jpg`;
  // A story export is a photograph inside black bars: the bars go. Only pure
  // black is cut, and only when most of the picture is left, so a night sky stays.
  let upright = await sharp(source).rotate().toBuffer();
  try {
    const before = await sharp(upright).metadata();
    const { data, info } = await sharp(upright)
      .trim({ background: "#000000", threshold: 10 })
      .toBuffer({ resolveWithObject: true });
    const kept = (info.width * info.height) / (before.width * before.height);
    if (kept >= 0.2 && kept <= 0.92) upright = data;
  } catch {
    // Nothing to trim
  }
  const turn = TURN[name.replace(/\.jpg$/, "")];
  if (turn) upright = await sharp(upright).rotate(turn).toBuffer();
  const { width, height } = await sharp(upright)
    .resize({ width: LONG_EDGE, height: LONG_EDGE, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 80, mozjpeg: true })
    .toFile(join(TO, name));
  list.push({ src: `/images/photography/${name}`, width, height });
}

rmSync(scratch, { recursive: true, force: true });
writeFileSync(LIST, `${JSON.stringify(list, null, 2)}\n`);
console.log(`${list.length} photographs → ${TO}`);
