// prize-card-sounds.ts

/*
 * Every sound of the prize card, made on the spot with Web Audio: no files to load.
 * A sound is a handful of short tones and bursts of filtered noise, so each one can
 * differ a little from the last, and follow the hand that makes it.
 */

const any = (from: number, to: number) => from + Math.random() * (to - from);

interface ToneOptions {
  /** Where the pitch ends up, if it moves. */
  to?: number;
  length: number;
  level: number;
  type?: OscillatorType;
  attack?: number;
}
interface NoiseOptions extends ToneOptions {
  filter?: BiquadFilterType;
  q?: number;
}

/** The two things everything is made of, a tone and a burst of noise, and the metal and thuds built from them. */
export function createSynth(context: BaseAudioContext, out: AudioNode) {
  const noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  /** A level that jumps up and dies away. */
  const envelope = (at: number, { level, length, attack = 0.001 }: ToneOptions) => {
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), at + attack);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, level * 0.004), at + attack + length);
    gain.connect(out);
    return gain;
  };

  const tone = (at: number, freq: number, options: ToneOptions) => {
    const source = context.createOscillator();
    source.type = options.type ?? "sine";
    source.frequency.setValueAtTime(freq, at);
    if (options.to) source.frequency.exponentialRampToValueAtTime(options.to, at + options.length);
    source.connect(envelope(at, options));
    source.start(at);
    source.stop(at + options.length + (options.attack ?? 0) + 0.02);
  };

  const burst = (at: number, freq: number, options: NoiseOptions) => {
    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = options.filter ?? "bandpass";
    filter.Q.value = options.q ?? 1;
    filter.frequency.setValueAtTime(freq, at);
    if (options.to) filter.frequency.exponentialRampToValueAtTime(options.to, at + options.length);
    // A narrow band lets little of the noise through: made up for here, so `level` means the same at any width
    const width = Math.max(freq, options.to ?? 0) / (options.q ?? 1);
    const level = filter.type === "bandpass" ? options.level * Math.min(4, Math.sqrt(context.sampleRate / 2 / width)) : options.level;
    source.connect(filter).connect(envelope(at, { ...options, level }));
    source.start(at, Math.random() * 0.9);
    source.stop(at + options.length + (options.attack ?? 0) + 0.02);
  };

  /** Struck metal: partials that are not in tune with each other, the high ones gone first. */
  const metal = (at: number, freq: number, { length, level }: { length: number; level: number }) => {
    [1, 2.76, 5.4, 8.93].forEach((ratio, i) => {
      if (freq * ratio < 15000) tone(at, freq * ratio * any(0.995, 1.005), { length: length / (1 + i * 0.7), level: level / (1 + i * 0.9) });
    });
  };

  /** Something heavy arriving: a tone that falls, and the knock on top of it. */
  const thud = (at: number, freq: number, { length, level }: { length: number; level: number }) => {
    tone(at, freq, { to: freq * 0.36, length, level });
    burst(at, freq * 5, { filter: "lowpass", length: length * 0.3, level: level * 0.6 });
  };

  return { context, out, noise, tone, burst, metal, thud };
}
type Synth = ReturnType<typeof createSynth>;

/** The sounds with a beginning and an end. `amount`, 0 to 1, is how hard. */
export const CUES = {
  press: (s: Synth, at: number) => s.thud(at, 210, { length: 0.05, level: 0.09 }),

  // Rattle
  clink: (s: Synth, at: number, amount: number) => {
    s.metal(at, any(1500, 2100), { length: 0.07, level: 0.018 + amount * 0.035 });
    s.burst(at, 5200, { length: 0.012, level: 0.03 + amount * 0.04 });
  },
  flip: (s: Synth, at: number) => {
    s.burst(at, 420, { to: 1700, length: 0.26, attack: 0.06, level: 0.16, q: 1.4 });
    s.metal(at + 0.3, 1320, { length: 0.42, level: 0.1 });
    s.metal(at + 0.42, 1340, { length: 0.16, level: 0.035 });
  },

  // Unscrew
  thread: (s: Synth, at: number) => {
    s.burst(at, any(2700, 3300), { length: 0.014, level: 0.085, q: 3 });
    s.tone(at, any(820, 900), { length: 0.018, level: 0.03, type: "triangle" });
  },
  screw: (s: Synth, at: number) => {
    s.tone(at, 640, { to: 1150, length: 0.05, level: 0.06, type: "triangle" });
    // Out, and then it bounces on the floor
    [[0, 0.07], [0.3, 0.04], [0.39, 0.024], [0.44, 0.013]].forEach(([late, level]) => s.metal(at + late, any(3000, 3300), { length: 0.13, level }));
  },
  swing: (s: Synth, at: number) => {
    s.metal(at, 760, { length: 0.3, level: 0.08 });
    s.tone(at + 0.05, 430, { to: 540, length: 0.2, attack: 0.05, level: 0.022, type: "sawtooth" });
  },
  fall: (s: Synth, at: number) => {
    s.burst(at, 1300, { to: 320, length: 0.38, attack: 0.08, level: 0.1, q: 1.2 });
    s.thud(at + 0.46, 170, { length: 0.14, level: 0.2 });
    s.metal(at + 0.46, 590, { length: 0.4, level: 0.09 });
    s.metal(at + 0.6, 610, { length: 0.18, level: 0.035 });
  },

  // Slam
  slam: (s: Synth, at: number) => {
    s.burst(at, 500, { to: 1900, length: 0.1, attack: 0.03, level: 0.08 });
    const hit = at + 0.13;
    s.thud(hit, 150, { length: 0.34, level: 0.4 });
    s.burst(hit, 2400, { filter: "lowpass", to: 300, length: 0.12, level: 0.18 });
    s.metal(hit, 390, { length: 0.62, level: 0.085 });
    s.metal(hit + 0.004, 1480, { length: 0.22, level: 0.03 });
  },

  // Reels
  reel: (s: Synth, at: number) => {
    s.burst(at, any(1500, 1800), { length: 0.013, level: 0.075, q: 2.5 });
    s.tone(at, any(380, 420), { length: 0.02, level: 0.035, type: "triangle" });
  },
  land: (s: Synth, at: number, amount: number) => {
    s.thud(at, 230 + amount * 70, { length: 0.1, level: 0.16 });
    s.metal(at, 980 + amount * 260, { length: 0.16, level: 0.045 });
  },
  win: (s: Synth, at: number) =>
    [1046.5, 1318.5, 1568, 2093].forEach((freq, i) => {
      s.tone(at + 0.07 + i * 0.075, freq, { length: 0.42, level: 0.06 });
      s.tone(at + 0.07 + i * 0.075, freq * 3, { length: 0.1, level: 0.012 });
    }),

  // Vault
  dial: (s: Synth, at: number) => {
    s.burst(at, any(1900, 2200), { length: 0.012, level: 0.085, q: 3 });
    s.tone(at, any(250, 280), { length: 0.028, level: 0.06, type: "triangle" });
  },
  bolt: (s: Synth, at: number) => {
    s.thud(at, 180, { length: 0.09, level: 0.2 });
    s.metal(at, 470, { length: 0.13, level: 0.05 });
  },
  unlock: (s: Synth, at: number) => {
    s.thud(at, 130, { length: 0.2, level: 0.26 });
    s.metal(at, 330, { length: 0.36, level: 0.1 });
    s.thud(at + 0.09, 105, { length: 0.16, level: 0.24 });
    // The weight of the door on its hinge
    s.burst(at + 0.12, 130, { filter: "lowpass", to: 240, length: 0.8, attack: 0.16, level: 0.26 });
    s.tone(at + 0.16, 92, { to: 124, length: 0.6, attack: 0.18, level: 0.035, type: "sawtooth" });
  },

  // Ticket
  fibre: (s: Synth, at: number, amount: number) => {
    s.burst(at, any(2200, 5200), { length: any(0.008, 0.022), level: 0.07 + amount * 0.07, q: 1.6 });
    s.burst(at + any(0.006, 0.016), any(1400, 3000), { length: 0.012, level: 0.05, q: 1.2 });
  },
  rip: (s: Synth, at: number) => {
    for (let i = 0; i < 14; i++) s.burst(at + i * 0.011 + any(0, 0.005), 1700 + i * 260, { length: any(0.012, 0.03), level: any(0.09, 0.17), q: 1.3 });
    s.burst(at, 1500, { to: 5200, length: 0.19, attack: 0.02, level: 0.12, q: 0.8 });
  },

  // Envelope
  seal: (s: Synth, at: number) => {
    s.burst(at, 2600, { length: 0.022, level: 0.1, q: 0.8 });
    s.tone(at, 520, { to: 190, length: 0.05, level: 0.1, type: "triangle" });
    [0.028, 0.05, 0.085].forEach((late) => s.burst(at + late, any(3000, 5400), { length: 0.012, level: 0.08, q: 2 }));
  },
  note: (s: Synth, at: number) => {
    s.burst(at, 2100, { to: 3600, length: 0.1, attack: 0.02, level: 0.09 });
    s.burst(at + 0.09, 1200, { length: 0.03, level: 0.09 });
  },

  // Holo
  turn: (s: Synth, at: number) => {
    s.burst(at, 600, { to: 2600, length: 0.34, attack: 0.1, level: 0.085, q: 1.4 });
    [1318.5, 1975.5, 2637].forEach((freq, i) => s.tone(at + 0.22 + i * 0.055, freq, { length: 0.55, level: 0.036, attack: 0.006 }));
  },

  /** A soft pop, then paper coming down. */
  confetti: (s: Synth, at: number) => {
    s.tone(at, 330, { to: 95, length: 0.09, level: 0.17 });
    s.burst(at, 1500, { filter: "lowpass", to: 420, length: 0.1, level: 0.17 });
    s.burst(at + 0.02, 2800, { to: 5200, length: 0.3, attack: 0.03, level: 0.035, q: 0.7 });
    for (let i = 0; i < 26; i++) {
      const late = 0.09 + 1.25 * (i / 26) ** 1.3 + any(0, 0.05);
      s.burst(at + late, any(3400, 7800), { length: any(0.008, 0.02), level: any(0.02, 0.04) * (1 - late / 1.7), q: 2.4 });
    }
  },
};
export type Cue = keyof typeof CUES;

/** The sounds that last as long as something moves. Told again each frame, they fade by themselves when they are not. */
export const RUNS = {
  /** Slam, winding up. */
  wind: { source: "triangle", freq: [70, 250], level: 0.1 },
  scratch: { source: "noise", freq: [2600, 5200], level: 0.2 },
  /** Envelope: its flap, then the note coming out. */
  paper: { source: "noise", freq: [1300, 2600], level: 0.085 },
  slide: { source: "noise", freq: [2300, 3700], level: 0.07 },
  /** Holo, charging. */
  shimmer: { source: "sine", freq: [440, 1320], level: 0.034 },
} as const satisfies Record<string, { source: OscillatorType | "noise"; freq: readonly [number, number]; level: number }>;
export type Run = keyof typeof RUNS;

/** One running sound. `set` is how loud and how high it is now, each 0 to 1. */
export function createRun(s: Synth, name: Run) {
  const { source: kind, freq, level } = RUNS[name];
  const gain = s.context.createGain();
  gain.gain.value = 0;
  gain.connect(s.out);
  const filter = s.context.createBiquadFilter();
  let pitch: AudioParam;
  let source: AudioScheduledSourceNode;
  if (kind === "noise") {
    const loop = s.context.createBufferSource();
    loop.buffer = s.noise;
    loop.loop = true;
    filter.type = "bandpass";
    filter.Q.value = 0.9;
    pitch = filter.frequency;
    source = loop;
  } else {
    const wave = s.context.createOscillator();
    wave.type = kind;
    filter.type = "lowpass";
    filter.frequency.value = 2400;
    pitch = wave.frequency;
    source = wave;
  }
  pitch.value = freq[0];
  source.connect(filter).connect(gain);
  source.start();
  return {
    set: (at: number, loud: number, high: number) => {
      pitch.setTargetAtTime(freq[0] * (freq[1] / freq[0]) ** high, at, 0.03);
      gain.gain.cancelScheduledValues(at);
      gain.gain.setTargetAtTime(level * loud, at, 0.02);
      // If nothing more is heard from the hand, it has stopped
      gain.gain.setTargetAtTime(0, at + 0.07, 0.035);
    },
    stop: () => source.stop(),
  };
}

// ----- playing them -----

// One for the page: browsers allow only a few
let context: AudioContext | undefined;
let synth: Synth | undefined;
let rest = 0;
/** The last time it was woken, which takes a moment. */
let waking = { at: -1000, done: Promise.resolve() };

/** What a page may not do before it has been touched: start a sound, or buzz. */
const allowed = () => navigator.userActivation?.hasBeenActive ?? true;

/** Starts the sound, or wakes it; to be called from a press. It goes back to sleep when nothing has played for a while. */
function wake() {
  if (!allowed() || !window.AudioContext) return;
  if (!context) {
    context = new AudioContext();
    // Everything goes through one limiter, so sounds on top of each other stay soft
    const limit = context.createDynamicsCompressor();
    limit.threshold.value = -12;
    limit.ratio.value = 6;
    limit.attack.value = 0.002;
    limit.release.value = 0.12;
    const volume = context.createGain();
    volume.gain.value = 0.8;
    limit.connect(volume).connect(context.destination);
    synth = createSynth(context, limit);
  }
  if (context.state !== "running") waking = { at: performance.now(), done: context.resume().catch(() => {}) };
  stayUp();
}
function stayUp() {
  window.clearTimeout(rest);
  rest = window.setTimeout(() => context?.suspend().catch(() => {}), 12000);
}

/** The sounds of one card. `muted` is asked before each one. */
export function createPrizeSounds(muted: () => boolean) {
  const runs = new Map<Run, { run: ReturnType<typeof createRun>; timer: number }>();
  // A sound asked for while the page may not make one is dropped, not saved up
  const ready = () => {
    if (muted() || context?.state !== "running") return;
    stayUp();
    return synth;
  };

  return {
    wake: () => {
      if (!muted()) wake();
    },
    /** For a page that has not been touched yet: on a phone a press only counts once it is over. */
    prepare: () => {
      if (!context && !muted()) wake();
    },
    play: (cue: Cue, amount = 1) => {
      const now = () => {
        const s = ready();
        if (s) CUES[cue](s, s.context.currentTime + 0.004, amount);
      };
      const asked = performance.now();
      if (context?.state === "running" || asked - waking.at > 200) return now();
      // Asked for by the very press that wakes it: a moment late is fine, any later is not
      waking.done.then(() => performance.now() - asked < 200 && now());
    },
    run: (name: Run, loud: number, high = loud) => {
      const s = ready();
      if (!s) return;
      let now = runs.get(name);
      if (!now) runs.set(name, (now = { run: createRun(s, name), timer: 0 }));
      now.run.set(s.context.currentTime, loud, high);
      window.clearTimeout(now.timer);
      const { run } = now;
      now.timer = window.setTimeout(() => {
        run.stop();
        runs.delete(name);
      }, 600);
    },
    buzz: (pattern: number | number[]) => {
      if (allowed()) navigator.vibrate?.(pattern);
    },
  };
}
export type PrizeSounds = ReturnType<typeof createPrizeSounds>;
