"use client";

import { Pause, Play } from "lucide-react";
import { useRef, useState } from "react";
import { Button, IconSwap } from "@/components/ds";
import { cn } from "@/lib/utils";

interface CraftVideoProps {
  src: string;
  /** What the clip shows, e.g. "Dia Text demo". */
  label: string;
  /** For a clip whose subject is colour itself; everything else is greyscale at rest. */
  inColour?: boolean;
}

/**
 * A looping, muted preview clip with a play/pause control in its bottom-right
 * corner, so motion that starts by itself can always be stopped.
 */
export function CraftVideo({ src, label, inColour = false }: CraftVideoProps) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(true);

  const toggle = () => {
    const element = video.current;
    if (!element) return;
    if (element.paused) void element.play();
    else element.pause();
  };

  return (
    <div className="relative">
      <video
        ref={video}
        src={src}
        autoPlay
        loop
        muted
        playsInline
        preload="metadata"
        aria-label={label}
        // State follows the element, so it stays right if the browser blocks autoplay
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className={cn("block aspect-video w-full bg-fill-strong object-cover", !inColour && "media-mono")}
      />
      <div className="absolute bottom-3 right-3">
        <Button
          size="sm"
          onClick={toggle}
          aria-label={playing ? `Pause ${label}` : `Play ${label}`}
          icon={<IconSwap name={playing ? "pause" : "play"}>{playing ? <Pause className="size-4" /> : <Play className="size-4" />}</IconSwap>}
        />
      </div>
    </div>
  );
}
