"use client";

import { Pause, Play } from "lucide-react";
import { useRef, useState } from "react";
import { Button, IconSwap } from "@/components/ds";

interface ClipProps {
  /** A 16:9 clip, already framed (a phone on a desk, a screen recording). */
  src: string;
  /** What the clip shows, read out in place of the picture. */
  label: string;
  caption?: string;
}

/**
 * A recorded clip in a post: looping and silent, the full width of the
 * column, with a play/pause control so motion that starts by itself can be
 * stopped. It is shown in colour: these clips are about what the colours are.
 */
export function Clip({ src, label, caption }: ClipProps) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(true);

  const toggle = () => {
    const element = video.current;
    if (!element) return;
    if (element.paused) void element.play();
    else element.pause();
  };

  return (
    <figure className="border border-line-strong">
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
        className="block aspect-video w-full bg-fill-strong object-cover"
      />
      <figcaption className="flex items-center justify-between gap-4 border-t border-line p-3">
        <span className="text-xs leading-relaxed text-muted-foreground">{caption}</span>
        <Button
          size="sm"
          onClick={toggle}
          aria-label={playing ? `Pause: ${label}` : `Play: ${label}`}
          icon={<IconSwap name={playing ? "pause" : "play"}>{playing ? <Pause className="size-4" /> : <Play className="size-4" />}</IconSwap>}
        />
      </figcaption>
    </figure>
  );
}
