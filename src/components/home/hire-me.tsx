"use client";

import { useRef, useState } from "react";
import { Annotation } from "@/components/ds";
import useSound from "@/hooks/use-sound";
import { contactInfo } from "@/lib/resume";

export const MAILTO = `mailto:${contactInfo.email}?subject=${encodeURIComponent("Let's work together")}`;

/** Must match the `wiggle` animation duration in tailwind.config.ts. */
const WIGGLE_MS = 450;

/**
 * The "hire me" note beside the avatar. Clicking it chimes, shakes the note,
 * then opens a new email. The same address is the Email button in the frame,
 * so nothing is lost below `lg`, where the gutter (and this note) is hidden.
 */
export function HireMe() {
  const [wiggling, setWiggling] = useState(false);
  const busy = useRef(false);
  const alert = useSound("/audio/switch.wav");

  const hire = () => {
    if (busy.current) return;
    alert();

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      window.location.href = MAILTO;
      return;
    }

    busy.current = true;
    setWiggling(true);
    // Let the shake finish before the mail app takes focus
    setTimeout(() => {
      window.location.href = MAILTO;
      busy.current = false;
      // Already shaking from hover means no animation end fires to clear this
      setWiggling(false);
    }, WIGGLE_MS);
  };

  return (
    <Annotation
      side="left"
      align="bottom"
      onClick={hire}
      aria-label={`Hire me: email ${contactInfo.email}`}
      wiggling={wiggling}
      onWiggleEnd={() => setWiggling(false)}
    >
      hire me
    </Annotation>
  );
}
