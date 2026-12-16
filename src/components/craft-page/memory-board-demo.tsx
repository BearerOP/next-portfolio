"use client";

import { useState } from "react";
import { Shuffle } from "lucide-react";
import { MemoryBoard, type Memory, type Tune } from "@/components/craft/memory-board";
import { Button } from "@/components/ds";
import photographs from "@/data/photography.json";

/** A song's thirty-second preview, as the iTunes Search API lists it (previewUrl); it is played from Apple, not copied here. */
const preview = (path: string) => `https://audio-ssl.itunes.apple.com/itunes-assets/${path}`;

// Ten from /photography, in the order the string runs, each with the song that goes with it
const picks: [file: string, caption: string, sound: Tune | string][] = [
  // "blue", yung kai
  ["img-2596", "blue hour", preview("AudioPreview221/v4/35/82/0f/35820f58-856a-3def-922c-d554152e0c0d/mzaf_3599226039290781217.plus.aac.p.m4a")],
  // "Main Yahaan Hoon", Udit Narayan, from Veer-Zaara
  ["img-4929", "mustard", preview("AudioPreview211/v4/4c/5c/ed/4c5ced5d-1a44-8434-ad20-4b5550022b46/mzaf_6284604560251344771.plus.aac.p.m4a")],
  // "All The Stars", Kendrick Lamar and SZA
  ["img-6855", "india gate", preview("AudioPreview221/v4/ea/8b/2c/ea8b2cf4-95f2-b0b3-ffc5-10f4611bf98f/mzaf_6758805407695014001.plus.aac.p.m4a")],
  // "100 Million", DIVINE and Karan Aujla
  ["img-0686", "main character", preview("AudioPreview221/v4/67/ef/30/67ef3093-06d3-f15c-15a2-a640441073d3/mzaf_12530136523303525923.plus.aac.p.m4a")],
  // Above the clouds: wind and a few high, far-apart notes
  ["img-7301", "window seat", { notes: [76, null, 83, null, 81, null, null, null], tempo: 700, ring: 2.5, texture: "wind" }],
  // "golden hour", JVKE
  ["img-3445", "golden", preview("AudioPreview221/v4/28/f3/d8/28f3d803-255f-434e-cc6b-b393575cb3f2/mzaf_10013788889842484282.plus.aac.p.m4a")],
  // "The Night We Met", Lord Huron
  ["img-8177", "bonfire", preview("AudioPreview211/v4/64/b4/f3/64b4f3e5-d4f9-ec10-e6af-b6c26bde9b47/mzaf_8621887946764980860.plus.aac.p.m4a")],
  // "Make You Mine", PUBLIC
  ["img-5550", "ghats", preview("AudioPreview221/v4/e4/14/2d/e4142dbf-94c7-f671-8ee5-419818d34fa3/mzaf_15907419845287850740.plus.aac.p.m4a")],
  // "Espresso", Sabrina Carpenter
  ["img-7141", "first sip", preview("AudioPreview211/v4/48/14/5f/48145fa9-a5b6-32a0-45e8-05af48e52b9c/mzaf_6315924685303002328.plus.aac.p.m4a")],
  // "No One Noticed", The Marías
  ["img-6327", "last metro", preview("AudioPreview211/v4/46/59/68/465968ed-5c6d-0f97-167d-6f53b74793fc/mzaf_12576584058255046082.plus.aac.p.m4a")],
];

const memories: Memory[] = picks.flatMap(([file, caption, sound]) => {
  const photo = photographs.find((one) => one.src.endsWith(`/${file}.jpg`));
  return photo ? [{ id: file, caption, sound, ...photo }] : [];
});

/** The site's own sound switch, read each time a memory starts. */
const muted = () => window.localStorage.getItem("kobra-sound-muted") === "1";

export function MemoryBoardFigure({ seed = 7 }: { seed?: number }) {
  return <MemoryBoard className="board-sheet" memories={memories} seed={seed} muted={muted} />;
}

export function MemoryBoardDemo() {
  const [seed, setSeed] = useState(7);

  return (
    <div className="flex flex-col">
      <MemoryBoardFigure seed={seed} />
      <div className="-mt-px flex items-center justify-between gap-2 border-t border-line p-4">
        <Button size="sm" variant="secondary" icon={<Shuffle className="size-4" />} onClick={() => setSeed((value) => value + 1)}>
          Scatter again
        </Button>
      </div>
    </div>
  );
}
