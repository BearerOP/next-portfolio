"use client";

import { Volume2, VolumeX } from "lucide-react";
import type { ReactNode } from "react";
import { Button, IconSwap, Tooltip } from "@/components/ds";
import { setSoundMuted, useSoundMuted } from "@/components/ui/sound";
import { isSoundMuted } from "@/hooks/use-sound";

const SRC = "/audio/waterfall-sound.mp3";
/** Quiet: it is the sound of a picture, heard only while the pointer is on it. */
const VOLUME = 0.22;
const FADE_IN_MS = 500;
const FADE_OUT_MS = 700;

// The audio element lives outside React, so leaving and coming back to the
// picture carries on the same loop instead of starting another.
let audio: HTMLAudioElement | null = null;
let fade = 0;
let wanted = false;

/** Ramp the volume rather than cutting it, then pause once silent. */
function fadeTo(target: number, ms: number) {
  const element = audio;
  if (!element) return;
  cancelAnimationFrame(fade);
  const from = element.volume;
  const startedAt = performance.now();
  const step = (now: number) => {
    const progress = Math.min((now - startedAt) / ms, 1);
    // Clamped: rounding at the end of a fade can land a hair below 0, which the browser rejects with an error
    element.volume = Math.min(1, Math.max(0, from + (target - from) * progress));
    if (progress < 1) fade = requestAnimationFrame(step);
    else if (target === 0) element.pause();
  };
  fade = requestAnimationFrame(step);
}

// Something else on the page is playing audio (the Spotify preview). This is a
// temporary hold, separate from the visitor's own on/off choice.
let held = false;

/** True while other audio has the floor; the site's own sounds stay quiet. */
export function isSoundHeld() {
  return held;
}

/** Quiets the waterfall while other audio plays. Does not change the visitor's choice. */
export function holdAmbientSound(hold: boolean) {
  if (held === hold) return;
  held = hold;
  if (hold) fadeTo(0, FADE_OUT_MS);
  else if (wanted) start();
}

function start() {
  wanted = true;
  if (document.hidden || held || isSoundMuted()) return;
  if (!audio) {
    audio = new Audio(SRC);
    audio.loop = true;
    audio.volume = 0;
  }
  audio
    .play()
    .then(() => fadeTo(wanted && !held && !isSoundMuted() ? VOLUME : 0, FADE_IN_MS))
    .catch(() => {
      // Blocked until the visitor has clicked or typed somewhere; the next hover will work
    });
}

function stop() {
  wanted = false;
  fadeTo(0, FADE_OUT_MS);
}

/**
 * The waterfall is heard only while the mouse is over the picture of it: it
 * fades in on the way in and out on the way off. Touch has no hover, so a
 * phone stays silent. Respects the navbar's sound switch.
 */
export function WaterfallSound({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={className}
      onPointerEnter={(event) => event.pointerType === "mouse" && start()}
      onPointerLeave={stop}
    >
      {children}
    </div>
  );
}

/**
 * Navbar switch for every sound on the site: the interface cues, the hover
 * tick and the waterfall. On by default, remembered across visits.
 */
export function SoundSwitch() {
  const muted = useSoundMuted();

  return (
    <Tooltip content={muted ? "Sound off" : "Sound on"} side="bottom">
      <Button
        variant="ghost"
        onClick={() => {
          if (!muted) stop();
          setSoundMuted(!muted);
        }}
        aria-label={muted ? "Turn sounds on" : "Turn sounds off"}
        // It answers for itself: a swoosh as the sound comes back, nothing as it goes
        dataAttributes={{ "data-sound": "none" }}
        icon={<IconSwap name={muted ? "off" : "on"}>{muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}</IconSwap>}
      />
    </Tooltip>
  );
}
