import { useRef } from "react";

/** The switch in the navbar (`SoundSwitch`) writes this; every sound on the site checks it. */
export function isSoundMuted() {
  try {
    return localStorage.getItem("kobra-sound-muted") === "1";
  } catch {
    return false;
  }
}

/** A recorded one-shot, for the few sounds that are not interface cues (the avatar's switch). */
const useSound = (src: string, volume = 0.5) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const play = () => {
    if (isSoundMuted()) return;
    if (!audioRef.current) {
      audioRef.current = new Audio(src);
    }
    audioRef.current.volume = volume;
    audioRef.current.currentTime = 0;
    audioRef.current.play().catch(() => {});
  };

  return play;
};

export default useSound;
