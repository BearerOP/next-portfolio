// subscription-calendar-sounds.ts

export type Cue = "tick" | "pop" | "coin" | "stamp" | "tear" | "whoosh";
let audio: { context: AudioContext; out: GainNode; noise: AudioBuffer } | undefined;

/** Small sounds made on the spot with Web Audio: no files to load. */
export function play(cue: Cue) {
  if (!window.AudioContext) return;
  if (!audio) {
    const context = new AudioContext();
    const out = context.createGain();
    out.gain.value = 0.6;
    out.connect(context.destination);
    const noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
    noise.getChannelData(0).forEach((_, i, data) => (data[i] = Math.random() * 2 - 1));
    audio = { context, out, noise };
  }
  const { context, out, noise } = audio;
  void context.resume();
  const now = context.currentTime + 0.01;
  const level = (at: number, peak: number, attack: number, length: number) => {
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(peak, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + length);
    gain.connect(out);
    return gain;
  };
  const tone = (at: number, from: number, to: number, peak: number, length: number, type: OscillatorType = "sine") => {
    const source = context.createOscillator();
    source.type = type;
    source.frequency.setValueAtTime(from, at);
    source.frequency.exponentialRampToValueAtTime(to, at + length);
    source.connect(level(at, peak, 0.004, length));
    source.start(at);
    source.stop(at + length + 0.05);
  };
  const air = (at: number, from: number, to: number, peak: number, attack: number, length: number) => {
    const source = context.createBufferSource();
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + attack + length);
    source.connect(filter).connect(level(at, peak, attack, length));
    source.start(at, Math.random() * 0.4);
    source.stop(at + attack + length + 0.05);
  };
  if (cue === "tick") tone(now, 900, 620, 0.05, 0.03);
  if (cue === "pop") tone(now, 340, 640, 0.12, 0.07);
  if (cue === "coin") [988, 1319].forEach((pitch, i) => tone(now + i * 0.07, pitch, pitch, 0.07, 0.18 + i * 0.12, "triangle"));
  if (cue === "stamp") {
    tone(now, 170, 60, 0.32, 0.12);
    air(now, 1400, 500, 0.2, 0.003, 0.06);
  }
  if (cue === "tear") for (let i = 0; i < 9; i++) air(now + i * 0.035, 2600 + i * 140, 1500, 0.12, 0.003, 0.03);
  if (cue === "whoosh") air(now, 500, 2400, 0.16, 0.07, 0.16);
}
