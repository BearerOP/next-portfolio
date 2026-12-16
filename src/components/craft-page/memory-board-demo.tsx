"use client";

import { useState } from "react";
import { Shuffle } from "lucide-react";
import { MemoryBoard, type Memory, type Tune } from "@/components/craft/memory-board";
import { Button } from "@/components/ds";
import photographs from "@/data/photography.json";

// Ten from /photography, in the order the string runs, each with a tune that suits it
const picks: [file: string, caption: string, sound: Tune][] = [
  // Dusk over the lake: a slow minor arpeggio over lapping water
  ["img-2596", "blue hour", { notes: [57, 64, 67, 71, 72, 71, 67, 64], tempo: 560, ring: 2, texture: "water" }],
  // A field in flower: a bright plucked pentatonic, with birds
  ["img-4929", "mustard", { notes: [67, 71, 74, 76, 79, 76, 74, 71], tempo: 300, wave: "triangle", ring: 0.7, texture: "birds" }],
  // A phrase in Yaman over a tanpura's two held notes
  ["img-6855", "india gate", { notes: [62, 64, 66, 68, 69, null, 69, 68, 66, 64, 62, null], tempo: 480, ring: 1.6, drone: [50, 57] }],
  // Arms out on a cliff: quick, rising, major
  ["img-0686", "main character", { notes: [60, 64, 67, 72, 76, 72, 67, 64], tempo: 210, wave: "triangle", ring: 0.5 }],
  // Above the clouds: wind and a few high, far-apart notes
  ["img-7301", "window seat", { notes: [76, null, 83, null, 81, null, null, null], tempo: 700, ring: 2.5, texture: "wind" }],
  // A warm major seventh, unhurried, on a low held note
  ["img-3445", "golden", { notes: [62, 66, 69, 73, null, 69, 66, null], tempo: 640, ring: 2.2, drone: [38] }],
  // A fire crackling under a low minor tune
  ["img-8177", "bonfire", { notes: [52, null, 55, 57, null, 59, 57, null], tempo: 420, wave: "triangle", ring: 0.9, texture: "fire" }],
  // Water at the steps, and a bell now and then
  ["img-5550", "ghats", { notes: [74, null, null, 81, null, null, 78, null], tempo: 620, ring: 3, texture: "water" }],
  // A cafe: a swung major seventh
  ["img-7141", "first sip", { notes: [65, 69, 72, 76, 74, 72, 69, null], tempo: 330, wave: "triangle", ring: 0.8, swing: 0.3 }],
  // Wheels on rails, and the two-note door chime
  ["img-6327", "last metro", { notes: [79, 75, null, null, null, null, null, null], tempo: 400, ring: 1.4, texture: "rail" }],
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
