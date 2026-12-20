"use client";

import { useState } from "react";
import { Folder, FOLDER_TINTS, type FolderFile } from "@/components/craft/folder";
import { Label, Segmented } from "@/components/ds";
import photographs from "@/data/photography.json";

/** A small copy from Next's image optimiser, since a tucked picture is under a hundred pixels wide, and a large one to view. */
const small = (file: string): FolderFile[] => {
  const photo = photographs.find((one) => one.src.endsWith(`/${file}.jpg`));
  const copy = (width: number) => `/_next/image?url=${encodeURIComponent(photo?.src ?? "")}&w=${width}&q=75`;
  // The large copy is for the viewer, which opens when a picture is pressed
  return photo ? [{ src: copy(196), full: copy(1600) }] : [];
};

type Tint = keyof typeof FOLDER_TINTS;

// Photographs from /photography, sorted the way a desktop sorts them
export const folders: { name: string; tint: Tint; files: FolderFile[]; count?: number }[] = [
  { name: "Outdoors", tint: "blue", files: ["img-2596", "img-4929", "img-0686", "img-7301"].flatMap(small), count: 24 },
  { name: "City", tint: "sand", files: ["img-6855", "img-6327", "img-7141"].flatMap(small), count: 12 },
  { name: "Evenings", tint: "rose", files: ["img-3445", "img-8177", "img-5550"].flatMap(small) },
  { name: "New folder", tint: "graphite", files: [] },
];

const colours = [
  { value: "mixed", label: "Mixed" },
  { value: "blue", label: "Blue" },
  { value: "sand", label: "Sand" },
  { value: "graphite", label: "Graphite" },
] as const;

/** Four folders on a shelf, one open at a time. `size` is each folder's width. */
export function FolderShelf({ colour = "mixed", size = 136 }: { colour?: "mixed" | Tint; size?: number }) {
  const [open, setOpen] = useState<string | null>(null);

  return (
    // Room above for the pictures, which rise over the folder when it opens
    <div className="grid grid-cols-2 justify-items-center gap-x-6 gap-y-24 px-4 pb-8 pt-24 text-foreground sm:flex sm:flex-wrap sm:items-end sm:justify-center sm:gap-x-8">
      {folders.map((folder) => (
        <Folder
          key={folder.name}
          name={folder.name}
          files={folder.files}
          count={folder.count}
          size={size}
          color={FOLDER_TINTS[colour === "mixed" ? folder.tint : colour]}
          open={open === folder.name}
          onOpenChange={(next) => setOpen(next ? folder.name : null)}
        />
      ))}
    </div>
  );
}

export function FolderDemo() {
  const [colour, setColour] = useState<(typeof colours)[number]["value"]>("mixed");

  return (
    <div className="flex flex-col font-mono">
      <FolderShelf colour={colour} />
      <div className="flex flex-wrap items-center gap-4 border-t border-line p-4">
        <Label>Colour</Label>
        <Segmented aria-label="Colour" options={colours} value={colour} onChange={setColour} />
      </div>
    </div>
  );
}
