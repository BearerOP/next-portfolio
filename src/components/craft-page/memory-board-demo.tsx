"use client";

import { useState } from "react";
import { Shuffle } from "lucide-react";
import { MemoryBoard, type Memory } from "@/components/craft/memory-board";
import { Button } from "@/components/ds";
import photographs from "@/data/photography.json";

// Ten from /photography, in the order the string runs, each with the song that goes with it.
// A song is its thirty-second preview as the iTunes Search API lists it (previewUrl), played from Apple and not copied here.
const picks: [file: string, caption: string, title: string, artist: string, track: number, preview: string][] = [
  ["img-2596", "blue hour", "blue", "yung kai", 1776246888, "AudioPreview221/v4/35/82/0f/35820f58-856a-3def-922c-d554152e0c0d/mzaf_3599226039290781217.plus.aac.p.m4a"],
  ["img-4929", "mustard", "Main Yahaan Hoon", "Udit Narayan", 673583145, "AudioPreview211/v4/4c/5c/ed/4c5ced5d-1a44-8434-ad20-4b5550022b46/mzaf_6284604560251344771.plus.aac.p.m4a"],
  ["img-6912", "india gate", "All The Stars", "Kendrick Lamar, SZA", 1440903307, "AudioPreview221/v4/ea/8b/2c/ea8b2cf4-95f2-b0b3-ffc5-10f4611bf98f/mzaf_6758805407695014001.plus.aac.p.m4a"],
  ["img-0686", "main character", "100 Million", "DIVINE, Karan Aujla", 1725168071, "AudioPreview221/v4/67/ef/30/67ef3093-06d3-f15c-15a2-a640441073d3/mzaf_12530136523303525923.plus.aac.p.m4a"],
  ["img-7301", "window seat", "End of Beginning", "Djo", 1632448108, "AudioPreview211/v4/38/81/10/38811007-ad71-7ca0-bb8c-fd26a0290add/mzaf_5172426609768569448.plus.aac.p.m4a"],
  ["img-3445", "golden", "golden hour", "JVKE", 1631223935, "AudioPreview221/v4/28/f3/d8/28f3d803-255f-434e-cc6b-b393575cb3f2/mzaf_10013788889842484282.plus.aac.p.m4a"],
  ["img-8177", "bonfire", "The Night We Met", "Lord Huron", 1806531961, "AudioPreview211/v4/64/b4/f3/64b4f3e5-d4f9-ec10-e6af-b6c26bde9b47/mzaf_8621887946764980860.plus.aac.p.m4a"],
  ["img-5550", "ghats", "Make You Mine", "PUBLIC", 1474871034, "AudioPreview221/v4/e4/14/2d/e4142dbf-94c7-f671-8ee5-419818d34fa3/mzaf_15907419845287850740.plus.aac.p.m4a"],
  ["img-7141", "first sip", "Espresso", "Sabrina Carpenter", 1744253558, "AudioPreview211/v4/48/14/5f/48145fa9-a5b6-32a0-45e8-05af48e52b9c/mzaf_6315924685303002328.plus.aac.p.m4a"],
  ["img-6327", "last metro", "No One Noticed", "The Marías", 1733731157, "AudioPreview211/v4/46/59/68/465968ed-5c6d-0f97-167d-6f53b74793fc/mzaf_12576584058255046082.plus.aac.p.m4a"],
];

const memories: Memory[] = picks.flatMap(([file, caption, title, artist, track, preview]) => {
  const photo = photographs.find((one) => one.src.endsWith(`/${file}.jpg`));
  if (!photo) return [];
  return [
    {
      id: file,
      caption,
      ...photo,
      // The cards are small, so they get a small copy from Next's image optimiser
      thumb: `/_next/image?url=${encodeURIComponent(photo.src)}&w=640&q=75`,
      sound: `https://audio-ssl.itunes.apple.com/itunes-assets/${preview}`,
      song: { title, artist, href: `https://music.apple.com/in/song/${track}` },
    },
  ];
});

/** The site's own sound switch, read each time a memory starts. */
const muted = () => window.localStorage.getItem("kobra-sound-muted") === "1";

export function MemoryBoardFigure({ seed = 7 }: { seed?: number }) {
  // `figure-stage figure-board`: the board's tall shape on a narrow screen, from the server's HTML on (globals.css)
  return (
    <div className="figure-stage figure-board">
      <MemoryBoard className="board-sheet" memories={memories} seed={seed} muted={muted} />
    </div>
  );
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
