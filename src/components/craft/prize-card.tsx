// prize-card.tsx
"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { createPrizeSounds, type PrizeSounds } from "./prize-card-sounds";
import { css } from "./prize-card-styles";

/** What is between the visitor and the prize. */
export const PRIZE_VARIANTS = ["rattle", "unscrew", "slam", "reels", "vault", "scratch", "ticket", "envelope", "holo"] as const;
export type PrizeVariant = (typeof PRIZE_VARIANTS)[number];

export interface PrizeCardProps {
  variant?: PrizeVariant;
  /** The prize, as it is written: "$100", "₹5,000", "20%". */
  amount?: string;
  /** The heading and the line under it, before the prize is claimed. */
  title?: string;
  note?: string;
  /** The same two, once it is. */
  claimedTitle?: string;
  claimedNote?: string;
  /** What the button says. Scratch has its own, since it can be done by hand. */
  prompt?: string;
  /** The code on the back of the holo card. */
  code?: string;
  /** `auto` is dark under a `.dark` class and light otherwise. */
  tone?: "auto" | "dark" | "light";
  /** The element of the title. */
  as?: "h2" | "h3" | "h4" | "p";
  /** No sound. A function is asked before each one, for a switch that lives elsewhere. */
  muted?: boolean | (() => boolean);
  /** The prize is claimed. To start over, give the card a new `key`. */
  onClaim?: () => void;
  className?: string;
  style?: CSSProperties;
}
type Card = PrizeCardProps & Required<Pick<PrizeCardProps, "amount" | "code" | "tone">>;

type Phase = "idle" | "holding" | "claimed";

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const inOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const vars = (values: Record<string, string | number>) => values as CSSProperties;
/** How far through its own stretch of the hold something is, 0 to 1. */
const span = (p: number, from: number, to: number) => clamp((p - from) / (to - from));
/** Whether the hold has just gone past a point, or past one of `n` evenly spaced ones. */
const reached = (p: number, was: number, point: number) => was < point && p >= point;
const stepped = (p: number, was: number, n: number) => Math.floor(p * n) !== Math.floor(was * n);

// ----- the hold -----

interface HoldOptions {
  /** How long the hold takes, in ms. */
  ms?: number;
  /** Letting go early keeps what was done, instead of running it back. */
  keep?: boolean;
  /** Called with the progress, 0 to 1, and what it was before: whenever it changes, and once at the start. */
  onFrame?: (p: number, was: number, sound: PrizeSounds) => void;
  /** Called once, at the end. */
  onDone?: (sound: PrizeSounds) => void;
}

/**
 * The hold: progress runs up while the button is down and back, faster, when it is let go,
 * so an early release undoes itself. It is written to `--p` on the card, frame by frame,
 * without rendering; only the phase is state.
 */
function useHold({ muted, onClaim }: Card, { ms = 1500, keep = false, onFrame, onDone }: HoldOptions = {}) {
  const root = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const at = useRef({ p: 0, down: false, done: false, frame: 0, last: 0, finger: null as number | null });
  // The latest of what was passed in, for the frames and presses in between renders
  const latest = useRef({ muted, onClaim, onFrame, onDone });
  useLayoutEffect(() => {
    latest.current = { muted, onClaim, onFrame, onDone };
  });
  const sound = useMemo(
    () =>
      createPrizeSounds(() => {
        const { muted } = latest.current;
        return typeof muted === "function" ? muted() : !!muted;
      }),
    []
  );

  const show = useCallback((p: number) => {
    const was = at.current.p;
    at.current.p = p;
    root.current?.style.setProperty("--p", p.toFixed(4));
    latest.current.onFrame?.(p, was, sound);
  }, [sound]);

  const finish = useCallback(() => {
    const now = at.current;
    if (now.done) return;
    now.done = true;
    now.down = false;
    cancelAnimationFrame(now.frame);
    show(1);
    setPhase("claimed");
    latest.current.onDone?.(sound);
    sound.buzz([12, 40, 24]);
    latest.current.onClaim?.();
  }, [show, sound]);

  const run = useCallback(() => {
    const now = at.current;
    cancelAnimationFrame(now.frame);
    now.last = performance.now();
    const tick = (time: number) => {
      const passed = Math.min(50, time - now.last);
      now.last = time;
      const p = clamp(now.p + (now.down ? passed / ms : keep ? 0 : -passed / (ms * 0.35)));
      show(p);
      if (p >= 1) return finish();
      if (now.down || (p > 0 && !keep)) now.frame = requestAnimationFrame(tick);
    };
    now.frame = requestAnimationFrame(tick);
  }, [finish, keep, ms, show]);

  /** `finger` is the pointer that holds it, so another one coming and going changes nothing. */
  const press = useCallback((finger: number | null = null) => {
    const now = at.current;
    if (now.done || now.down) return;
    now.down = true;
    now.finger = finger;
    setPhase("holding");
    sound.wake();
    sound.play("press");
    run();
  }, [run, sound]);

  const release = useCallback((finger?: number) => {
    const now = at.current;
    if (now.done || !now.down || (finger !== undefined && finger !== now.finger)) return;
    now.down = false;
    setPhase("idle");
    // The end of a touch may start a sound where its beginning may not
    sound.wake();
    run();
  }, [run, sound]);

  /** For a prize that is worked by hand: sets the progress to wherever the hand has got to. */
  const scrub = useCallback(
    (p: number) => {
      const now = at.current;
      if (now.done || now.down) return;
      cancelAnimationFrame(now.frame);
      if (p >= 1) finish();
      else show(clamp(p));
    },
    [finish, show]
  );
  /** The hand let go: runs back what `scrub` did. */
  const drop = useCallback(() => {
    if (!at.current.done && !at.current.down) run();
  }, [run]);

  const progress = useCallback(() => at.current.p, []);

  useLayoutEffect(() => {
    const now = at.current;
    show(now.p);
    return () => cancelAnimationFrame(now.frame);
  }, [show]);

  // The first press anywhere on the page readies the sound, so the first hold on a phone is not silent
  useEffect(() => {
    const events = ["pointerup", "keydown"] as const;
    events.forEach((name) => document.addEventListener(name, sound.prepare));
    return () => events.forEach((name) => document.removeEventListener(name, sound.prepare));
  }, [sound]);

  return { root, phase, sound, press, release, finish, scrub, drop, progress };
}

type Hold = ReturnType<typeof useHold>;

// ----- confetti -----

const COLOURS = ["#22b573", "#34d399", "#a3e635", "#22d3ee", "#67e8f9", "#e2e8f0", "#94a3b8"];

interface Bit {
  x: number; y: number; vx: number; vy: number; w: number; h: number; turn: number; spin: number; flip: number; flop: number; life: number; colour: string;
}

/** Drawn on a canvas that reaches past the card, and only while there is something in the air. */
function Confetti({ fire, sound, from = 0.3, count = 90, delay = 0 }: { fire: boolean; sound: PrizeSounds; from?: number; count?: number; delay?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!fire || !canvas || !context || still()) return;
    let frame = 0;
    const timer = window.setTimeout(() => {
      sound.play("confetti");
      const { clientWidth: width, clientHeight: height } = canvas;
      const scale = Math.min(2, devicePixelRatio);
      canvas.width = width * scale;
      canvas.height = height * scale;
      const bits: Bit[] = Array.from({ length: count }, (_, i) => {
        // Mostly up and out, a few flat
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.5;
        const speed = 260 + Math.random() * 520;
        const round = Math.random() < 0.14;
        return {
          x: width / 2 + (Math.random() - 0.5) * 130,
          y: 80 + (height - 160) * from + (Math.random() - 0.5) * 24,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          w: round ? 6 : 5 + Math.random() * 3,
          h: round ? 6 : 9 + Math.random() * 5,
          turn: Math.random() * 6.3,
          spin: (Math.random() - 0.5) * 9,
          flip: Math.random() * 6.3,
          flop: 5 + Math.random() * 8,
          life: 1.5 + Math.random() * 1.1,
          colour: COLOURS[i % COLOURS.length],
        };
      });
      let last = performance.now();
      const tick = (time: number) => {
        const t = Math.min(0.04, (time - last) / 1000);
        last = time;
        context.setTransform(scale, 0, 0, scale, 0, 0);
        context.clearRect(0, 0, width, height);
        let alive = false;
        for (const bit of bits) {
          bit.life -= t;
          if (bit.life <= 0) continue;
          alive = true;
          // Thrown hard, stopped by the air, then falling at a paper's pace
          const drag = Math.exp(-3.1 * t);
          bit.vx *= drag;
          bit.vy = bit.vy * drag + 620 * t;
          bit.x += (bit.vx + Math.sin(bit.flip) * 22) * t;
          bit.y += bit.vy * t;
          bit.turn += bit.spin * t;
          bit.flip += bit.flop * t;
          context.save();
          context.globalAlpha = clamp(bit.life / 0.5);
          context.translate(bit.x, bit.y);
          context.rotate(bit.turn);
          context.scale(1, 0.25 + 0.75 * Math.abs(Math.cos(bit.flip)));
          context.fillStyle = bit.colour;
          context.beginPath();
          context.roundRect(-bit.w / 2, -bit.h / 2, bit.w, bit.h, 2);
          context.fill();
          context.restore();
        }
        if (alive) frame = requestAnimationFrame(tick);
        else context.clearRect(0, 0, width, height);
      };
      frame = requestAnimationFrame(tick);
    }, delay);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [fire, sound, from, count, delay]);
  return <canvas ref={ref} aria-hidden="true" className="pz__confetti" />;
}

// Where the bits hang in the reference, in percent of the stage, with their turn and colour
const HANGING = [
  [17.5, 34, -8, "#22b573"], [27, 27, 0, "#34c77b"], [33, 23, 0, "#a3c93a"], [57, 29, -35, "#2bd4d9"], [64, 25, 50, "#3cc47c"],
  [80, 29, 45, "#1fa463"], [85, 40, -60, "#3cc47c"], [22.5, 55, -25, "#22d3ee"], [15, 72, -45, "#cbd2dc"], [23.5, 74, -55, "#5fd0f3"],
  [81.5, 61, -20, "#5fd0f3"], [73.5, 71, 0, "#cfd6df"], [83.5, 74, 80, "#8f9dc2"],
] as const;

/** The confetti that hangs round the number before anything happens. It draws in with the hold and is thrown out by the claim. */
function Hanging() {
  return (
    <div aria-hidden="true" className="pz-hang">
      {HANGING.map(([x, y, turn, colour], i) => (
        <i key={i} style={{ left: `${x}%`, top: `${y}%`, background: colour, "--turn": `${turn}deg`, "--x": (50 - x) / 50, "--y": (60 - y) / 50, "--i": i } as CSSProperties} data-dot={i === 2 || undefined} />
      ))}
    </div>
  );
}

// ----- materials -----

function Amount({ card }: { card: Card }) {
  return <span className="pz-num"><Written text={card.amount} /></span>;
}

const EMOJI = /(\p{Regional_Indicator}{2}|\p{Extended_Pictographic}[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f]*)/u;
/** The amount as text: an emoji in it keeps its own colours, and a ₹ stands a little clear of the figure after it. */
function Written({ text }: { text: string }) {
  return (
    <>
      {text.split(EMOJI).map((part, i) =>
        i % 2 ? (
          <span key={i} className="pz-emoji">{part}</span>
        ) : part.startsWith("₹") ? (
          <span key={i}><span className="pz-rupee">₹</span>{part.slice(1)}</span>
        ) : (
          part
        )
      )}
    </>
  );
}

function Screw({ corner }: { corner: "tl" | "tr" | "bl" | "br" }) {
  return <i className={`pz-screw pz-screw--${corner}`} />;
}

function Plate({ children }: { children: ReactNode }) {
  return (
    <span className="pz-plate">
      {(["tl", "tr", "bl", "br"] as const).map((corner) => <Screw key={corner} corner={corner} />)}
      <b>{children}</b>
    </span>
  );
}

// ----- the card -----

/** What a reader would count as letters: a flag or a heart is one. */
const lettersOf = (text: string) =>
  typeof Intl.Segmenter === "function" ? Array.from(new Intl.Segmenter().segment(text), ({ segment }) => segment) : [...text];
/** Roughly how wide a text is in this bold, in ems. Set a little smaller than it could be is fine. */
const widthOf = (text: string) =>
  lettersOf(text).reduce((sum, letter) => sum + (/[.,:'’|\s]/.test(letter) ? 0.3 : letter === "1" ? 0.5 : EMOJI.test(letter) ? 1.3 : /[MW%@₹\p{Lu}]/u.test(letter) ? 0.85 : 0.64), 0);
/** One reel for each letter; a comma or a point stays with the letter before it. */
const reelsOf = (amount: string) =>
  lettersOf(amount).reduce<string[]>((reels, letter) => {
    if (/[.,]/.test(letter) && reels.length) reels[reels.length - 1] += letter;
    else if (letter.trim()) reels.push(letter);
    return reels;
  }, []);

interface ShellProps {
  card: Card;
  hold: Hold;
  /** Names the prize, for its own CSS. */
  kind: PrizeVariant;
  /** The prize, at the top of the card. */
  children: ReactNode;
  /** What the button says, when the card does not. */
  prompt?: string;
  busy: string;
  confetti?: { from?: number; count?: number; delay?: number };
}

function Shell({ card, hold, kind, children, prompt: own = "Hold to claim", busy, confetti }: ShellProps) {
  const { root, phase, sound, press, release, finish, progress } = hold;
  const { amount, tone, prompt = own, as: Title = "h3" } = card;
  const claimed = phase === "claimed";
  // A tap where a hold was meant: the button says so for a moment
  const [hint, setHint] = useState(false);
  useEffect(() => {
    if (!hint) return;
    const timer = window.setTimeout(() => setHint(false), 1400);
    return () => window.clearTimeout(timer);
  }, [hint]);
  const words = [
    { shown: phase === "idle" && !hint, text: prompt },
    { shown: phase === "idle" && hint, text: "Press and hold" },
    { shown: phase === "holding", text: busy },
  ];
  const key = (event: KeyboardEvent, act: () => void) => {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (!event.repeat) act();
  };
  const letGo = (event: PointerEvent) => {
    if (phase === "holding" && event.type === "pointerup" && progress() < 0.15) setHint(true);
    release(event.pointerId);
  };

  return (
    <div
      ref={root}
      className={`pz ${card.className ?? ""}`}
      style={{ ...vars({ "--w": widthOf(amount).toFixed(2), "--n": reelsOf(amount).length }), ...card.style }}
      data-kind={kind}
      data-tone={tone}
      data-phase={phase}
      data-hint={hint || undefined}
    >
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div className="pz__card">
        <div className="pz__stage" aria-hidden="true">{children}</div>
        <div className="pz__words" aria-live="polite">
          {/* Both are always there, so the card is the same height before and after */}
          <div aria-hidden={claimed} data-shown={!claimed}>
            <Title className="pz__title">{card.title ?? "Claim your prize!"}</Title>
            <p className="pz__note">{card.note ?? `Your first reward is here: ${amount}, just for joining.`}</p>
          </div>
          <div aria-hidden={!claimed} data-shown={claimed}>
            <Title className="pz__title">{card.claimedTitle ?? "It’s all yours"}</Title>
            <p className="pz__note">{card.claimedNote ?? `${amount} is in your balance. Spend it on anything you like.`}</p>
          </div>
        </div>
        <button
          type="button"
          className="pz__hold"
          // For a page with click sounds of its own: the card makes the sound here
          data-sound="none"
          aria-disabled={claimed}
          aria-label={claimed ? "Claimed" : prompt}
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            setHint(false);
            press(event.pointerId);
          }}
          onPointerUp={letGo}
          onPointerCancel={letGo}
          onLostPointerCapture={letGo}
          onBlur={() => release()}
          onContextMenu={(event) => event.preventDefault()}
          onKeyDown={(event) => key(event, () => press())}
          onKeyUp={(event) => key(event, () => release())}
          // A screen reader's press has no length: it claims at once
          onClick={(event) => {
            if (event.detail !== 0) return;
            sound.wake();
            finish();
          }}
        >
          <span className="pz__key"><span className="pz__fill" /></span>
          <span className="pz__label">
            {words.map(({ shown, text }, i) => (
              <span key={i} data-shown={shown}>{text}</span>
            ))}
            <span data-shown={claimed}>
              <svg viewBox="0 0 16 16" aria-hidden="true"><path pathLength={1} d="m3.5 8.5 3 3 6-7" /></svg>
              Claimed
            </span>
          </span>
        </button>
      </div>
      <Confetti fire={claimed} sound={sound} {...confetti} />
    </div>
  );
}

// ----- the prizes -----

/** The reference: the plate rattles harder the longer it is held, then flips over. */
function Rattle(card: Card) {
  const plate = useRef<HTMLSpanElement>(null);
  const hold = useHold(card, {
    onDone: (sound) => sound.play("flip"),
    onFrame: (p, was, sound) => {
      // Faster and harder towards the end
      if (p > was && p < 1 && stepped(p * p, was * was, 26)) sound.play("clink", p);
      const power = still() || p >= 1 ? 0 : p * p * 3.2;
      const any = () => (Math.random() - 0.5) * 2 * power;
      if (plate.current) plate.current.style.transform = `translate(${any()}px, ${any()}px) rotate(${any() * 0.6}deg)`;
    },
  });
  return (
    <Shell card={card} hold={hold} kind="rattle" busy="Keep holding">
      <Hanging />
      <Amount card={card} />
      <span ref={plate} className="pz-at-plate">
        <span className="pz-flip">
          <Plate>YOU WON</Plate>
          <Plate>CLAIMED</Plate>
        </span>
      </span>
    </Shell>
  );
}

/** Four screws come out one after another; on the last one the plate swings, then drops off the number. */
function Unscrew(card: Card) {
  const plate = useRef<HTMLSpanElement>(null);
  const hold = useHold(card, {
    ms: 2200,
    onDone: (sound) => sound.play("fall"),
    onFrame: (p, was, sound) => {
      if (stepped(p, was, 44)) sound.play("thread");
      [0.25, 0.5, 0.75, 1].forEach((point) => {
        if (!reached(p, was, point)) return;
        sound.play("screw");
        sound.buzz(8);
        // Held by one screw, the plate swings down
        if (point === 0.75) sound.play("swing");
      });
      const box = plate.current;
      if (!box) return;
      // The one the plate swings from, top left, comes out last
      const order = ["br", "bl", "tr", "tl"];
      let out = 0;
      order.forEach((corner, i) => {
        const q = span(p, i * 0.25, (i + 1) * 0.25);
        const screw = box.querySelector<HTMLElement>(`.pz-screw--${corner}`);
        screw?.style.setProperty("--q", q.toFixed(3));
        screw?.toggleAttribute("data-out", q >= 1);
        if (q >= 1) out += 1;
      });
      box.dataset.out = String(out);
    },
  });
  return (
    <Shell card={card} hold={hold} kind="unscrew" busy="Keep turning" confetti={{ delay: 160 }}>
      <Hanging />
      <Amount card={card} />
      <span ref={plate} className="pz-at-plate" data-out="0">
        <span className="pz-plate">
          <Screw corner="tl" /><Screw corner="tr" /><Screw corner="bl" /><Screw corner="br" />
          <b>YOU WON</b>
        </span>
      </span>
    </Shell>
  );
}

/** Holding winds the plate up over the card; at the end it comes down hard. */
function Slam(card: Card) {
  const hold = useHold(card, {
    ms: 1200,
    onDone: (sound) => sound.play("slam"),
    onFrame: (p, was, sound) => {
      if (p > was && p < 1) sound.run("wind", p);
    },
  });
  // The word changes under the blow, not before it
  const [struck, setStruck] = useState(false);
  const claimed = hold.phase === "claimed";
  useEffect(() => {
    if (!claimed) return;
    const timer = window.setTimeout(() => setStruck(true), 130);
    return () => window.clearTimeout(timer);
  }, [claimed]);
  return (
    <Shell card={card} hold={hold} kind="slam" busy="Winding up" confetti={{ from: 0.34, delay: 130, count: 110 }}>
      <Hanging />
      <Amount card={card} />
      <span className="pz-ring" />
      <span className="pz-at-plate">
        <Plate>{struck ? "CLAIMED" : "YOU WON"}</Plate>
      </span>
    </Shell>
  );
}

const GLYPHS = ["7", "$", "3", "★", "0", "¢", "1", "8", "♦", "0", "5", "$", "2", "9", "1", "0"];
/** A reel for each letter of the amount. They run while it is held and land one at a time. They run back if it is let go. */
function Reels(card: Card) {
  const reels = useRef<(HTMLSpanElement | null)[]>([]);
  const strips = useMemo(
    () => reelsOf(card.amount).map((land, reel) => [...Array.from({ length: 13 + reel * 6 }, (_, i) => GLYPHS[(i * 5 + reel * 3) % GLYPHS.length]), land]),
    [card.amount]
  );
  const hold = useHold(card, {
    ms: 2300,
    onDone: (sound) => sound.play("win"),
    onFrame: (p, was, sound) => {
      const calm = still();
      let ticked = false;
      strips.forEach((strip, i) => {
        // The first lands a little before halfway, the last at the end
        const lands = strips.length === 1 ? 1 : 0.46 + (i * 0.54) / (strips.length - 1);
        // Up to speed at once, then a long slowing down onto the glyph
        const turned = (p: number) => (calm ? Math.floor(span(p, 0, lands)) : 1 - (1 - span(p, 0, lands)) ** 2.6) * (strip.length - 1);
        const q = span(p, 0, lands);
        const at = turned(p);
        ticked ||= !calm && q < 1 && Math.round(at) !== Math.round(turned(was));
        if (reached(p, was, lands)) {
          sound.play("land", i / strips.length);
          sound.buzz(10);
        }
        const reel = reels.current[i];
        if (!reel) return;
        reel.style.transform = `translateY(${-at * 72}px)`;
        reel.parentElement!.toggleAttribute("data-landed", q >= 1);
      });
      // However many reels are turning, one tick a frame
      if (ticked) sound.play("reel");
    },
  });
  return (
    <Shell card={card} hold={hold} kind="reels" busy="Keep it spinning">
      <span className="pz-machine">
        {strips.map((strip, i) => (
          <span key={i} className="pz-reel">
            <span ref={(element) => { reels.current[i] = element; }}>
              {strip.map((glyph, n) => <b key={n}>{glyph}</b>)}
            </span>
          </span>
        ))}
        <i className="pz-payline" />
      </span>
      <span className="pz-at-plate pz-pop"><Plate>YOU WON</Plate></span>
    </Shell>
  );
}

/** The wheel turns, eight bolts draw in, and the door swings open on the money. */
function Vault(card: Card) {
  const id = useId().replace(/:/g, "");
  const hold = useHold(card, {
    ms: 2000,
    onDone: (sound) => sound.play("unlock"),
    onFrame: (p, was, sound) => {
      if (stepped(p, was, 34)) sound.play("dial");
      if (p < 1 && [0.3, 0.6, 0.88].some((point) => reached(p, was, point))) {
        sound.play("bolt");
        sound.buzz(10);
      }
    },
  });
  return (
    <Shell card={card} hold={hold} kind="vault" busy="Keep turning" confetti={{ delay: 420 }}>
      <span className="pz-safe">
        <span className="pz-safe__inside"><Amount card={card} /></span>
        <svg viewBox="0 0 200 200" className="pz-safe__frame">
          <defs>
            <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#eef2f7" /><stop offset=".45" stopColor="#a9b4c4" /><stop offset=".6" stopColor="#d5dce6" /><stop offset="1" stopColor="#7b8798" />
            </linearGradient>
          </defs>
          <circle cx="100" cy="100" r="91" fill="none" stroke={`url(#${id}s)`} strokeWidth="14" />
          <circle cx="100" cy="100" r="98" fill="none" stroke="#fff" strokeOpacity=".35" />
          <circle cx="100" cy="100" r="84" fill="none" stroke="#000" strokeOpacity=".45" strokeWidth="1.5" />
          {Array.from({ length: 16 }, (_, i) => (
            <circle key={i} r="2" cx="100" cy="9" transform={`rotate(${i * 22.5 + 11.25} 100 100)`} fill="#5f6b7c" stroke="#fff" strokeOpacity=".4" strokeWidth=".6" />
          ))}
        </svg>
        <span className="pz-safe__door">
          {/* Its thickness, then the plain steel of the inside */}
          {[-4, -2, 0, 2, 4].map((z) => <i key={z} style={{ transform: `translateZ(${z}px)` }} />)}
          <svg viewBox="0 0 200 200" className="pz-safe__back">
            <circle cx="100" cy="100" r="80" fill="#8c98a9" stroke="#4b5665" />
            <circle cx="100" cy="100" r="66" fill="#a7b2c1" stroke="#fff" strokeOpacity=".4" />
            {Array.from({ length: 4 }, (_, i) => (
              <path key={i} d="M40 100h120" stroke="#7a8697" strokeWidth="9" strokeLinecap="round" transform={`rotate(${i * 45} 100 100)`} />
            ))}
            <circle cx="100" cy="100" r="22" fill="#6c798b" stroke="#4b5665" /><circle cx="100" cy="100" r="9" fill="#4b5665" />
          </svg>
          <svg viewBox="0 0 200 200" className="pz-safe__front">
            <defs>
              <radialGradient id={`${id}d`} cx=".36" cy=".28" r=".9">
                <stop offset="0" stopColor="#f3f6fa" /><stop offset=".5" stopColor="#b4bfce" /><stop offset="1" stopColor="#74808f" />
              </radialGradient>
            </defs>
            {Array.from({ length: 8 }, (_, i) => (
              <g key={i} transform={`rotate(${i * 45} 100 100)`}>
                <rect className="pz-bolt" x="172" y="93" width="17" height="14" rx="3" fill="#cfd7e2" stroke="#566173" strokeWidth="1" />
              </g>
            ))}
            <circle cx="100" cy="100" r="80" fill={`url(#${id}d)`} stroke="#5b6676" strokeWidth="1" />
            <circle cx="100" cy="100" r="64" fill="none" stroke="#5b6676" strokeOpacity=".5" />
            <circle cx="100" cy="100" r="65.2" fill="none" stroke="#fff" strokeOpacity=".5" />
            {/* The ring the wheel is read against */}
            {Array.from({ length: 40 }, (_, i) => (
              <path key={i} d={i % 5 ? "M100 41v4" : "M100 40v8"} stroke="#3f4957" strokeWidth={i % 5 ? 1 : 2} transform={`rotate(${i * 9} 100 100)`} />
            ))}
            <g className="pz-wheel">
              {Array.from({ length: 5 }, (_, i) => (
                <g key={i} transform={`rotate(${i * 72} 100 100)`}>
                  <path d="M100 100V60" stroke="#38424f" strokeWidth="8" strokeLinecap="round" />
                  <path d="M98.4 98V60" stroke="#8c98a8" strokeWidth="1.6" strokeLinecap="round" />
                  <circle cx="100" cy="60" r="7" fill="#2b343f" /><circle cx="98" cy="58" r="2.2" fill="#a9b4c4" />
                </g>
              ))}
              <circle cx="100" cy="100" r="15" fill="#4b5665" stroke="#222a34" /><circle cx="96" cy="95" r="4.5" fill="#cbd4df" opacity=".7" />
            </g>
          </svg>
        </span>
      </span>
    </Shell>
  );
}

const COLS = 26;
const ROWS = 12;
/** Scratch the foil off by hand, or hold and it is done for you. What is scratched stays scratched. */
function Scratch(card: Card) {
  const foil = useRef<HTMLCanvasElement>(null);
  const work = useRef({ cleared: new Set<number>(), last: null as [number, number] | null, auto: null as [number, number] | null, by: false, finger: -1 });
  const ready = useRef(false);

  const rub = (from: [number, number] | null, to: [number, number]) => {
    const canvas = foil.current;
    const pen = canvas?.getContext("2d");
    if (!canvas || !pen) return;
    const { clientWidth: w, clientHeight: h } = canvas;
    pen.globalCompositeOperation = "destination-out";
    pen.lineWidth = 30;
    pen.lineCap = "round";
    pen.beginPath();
    pen.moveTo(...(from ?? to));
    pen.lineTo(to[0] + 0.01, to[1]);
    pen.stroke();
    const start = from ?? to;
    // Louder and brighter the faster it goes
    const speed = clamp(Math.hypot(to[0] - start[0], to[1] - start[1]) / 24);
    if (speed > 0) hold.sound.run("scratch", 0.35 + speed * 0.65, speed);
    const steps = Math.max(1, Math.ceil(Math.hypot(to[0] - start[0], to[1] - start[1]) / 6));
    for (let s = 0; s <= steps; s++) {
      const x = start[0] + ((to[0] - start[0]) * s) / steps;
      const y = start[1] + ((to[1] - start[1]) * s) / steps;
      for (let c = 0; c < COLS; c++)
        for (let r = 0; r < ROWS; r++)
          if (Math.hypot(((c + 0.5) * w) / COLS - x, ((r + 0.5) * h) / ROWS - y) < 14) work.current.cleared.add(r * COLS + c);
    }
  };

  const hold = useHold(card, {
    ms: 2000,
    keep: true,
    onFrame: (p) => {
      const canvas = foil.current;
      if (!canvas || !ready.current || p <= 0 || work.current.by) return;
      // Back and forth from one corner to the other
      const { clientWidth: w, clientHeight: h } = canvas;
      const wave = (p * 9) % 2;
      const to: [number, number] = [12 + (w - 24) * (wave < 1 ? wave : 2 - wave), 10 + (h - 20) * p];
      rub(work.current.auto, to);
      work.current.auto = to;
    },
  });

  useEffect(() => {
    const canvas = foil.current;
    const pen = canvas?.getContext("2d");
    if (!canvas || !pen) return;
    const { clientWidth: w, clientHeight: h } = canvas;
    const scale = Math.min(2, devicePixelRatio);
    canvas.width = w * scale;
    canvas.height = h * scale;
    pen.scale(scale, scale);
    const silver = pen.createLinearGradient(0, 0, w, h);
    [["0", "#c3ccd9"], [".3", "#eef2f7"], [".5", "#aeb9c9"], [".72", "#e2e8f0"], ["1", "#9aa6b8"]].forEach(([at, colour]) => silver.addColorStop(Number(at), colour));
    pen.fillStyle = silver;
    pen.fillRect(0, 0, w, h);
    pen.save();
    pen.rotate(-0.3);
    pen.font = `700 11px ${getComputedStyle(canvas).fontFamily}`;
    pen.fillStyle = "rgb(71 85 105 / .2)";
    for (let y = 0; y < h * 2; y += 20) for (let x = -60; x < w + 60; x += 58) pen.fillText("PRIZE $", x + ((y / 20) % 2) * 29, y);
    pen.restore();
    for (let i = 0; i < 700; i++) {
      pen.fillStyle = i % 2 ? "rgb(255 255 255 / .3)" : "rgb(51 65 85 / .12)";
      pen.fillRect(Math.random() * w, Math.random() * h, 1, 1);
    }
    ready.current = true;
  }, []);

  const spot = (event: PointerEvent<HTMLCanvasElement>): [number, number] => {
    const box = event.currentTarget.getBoundingClientRect();
    return [((event.clientX - box.left) * event.currentTarget.clientWidth) / box.width, ((event.clientY - box.top) * event.currentTarget.clientHeight) / box.height];
  };
  const drag = (event: PointerEvent<HTMLCanvasElement>) => {
    const now = work.current;
    if (!now.last || event.pointerId !== now.finger) return;
    // Claimed in the middle of a stroke: there is no foil left to rub
    if (hold.progress() >= 1) return void (now.last = null);
    const to = spot(event);
    // What the hand clears is added to whatever is done already
    const before = now.cleared.size;
    rub(now.last, to);
    now.last = to;
    now.by = true;
    hold.scrub(hold.progress() + (now.cleared.size - before) / (COLS * ROWS) / 0.62);
    now.by = false;
  };

  const lift = (event: PointerEvent) => {
    if (event.pointerId === work.current.finger) work.current.last = null;
  };

  return (
    <Shell card={card} hold={hold} kind="scratch" prompt="Scratch, or hold" busy="Scratching">
      <span className="pz-scratch">
        <span className="pz-scratch__under"><Amount card={card} /></span>
        <canvas
          ref={foil}
          onPointerDown={(event) => {
            // One finger at a time
            if (event.button !== 0 || work.current.last) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            hold.sound.wake();
            work.current.finger = event.pointerId;
            work.current.last = spot(event);
            drag(event);
          }}
          onPointerMove={drag}
          onPointerUp={lift}
          onPointerCancel={lift}
          onLostPointerCapture={lift}
        />
      </span>
    </Shell>
  );
}

/** A paper ticket. Holding tears the stub along its perforation; so does pulling it. */
function Ticket(card: Card) {
  // The finger on the stub, and where the pull began
  const pull = useRef<{ finger: number; from: number } | null>(null);
  const hold = useHold(card, {
    ms: 1500,
    onDone: (sound) => sound.play("rip"),
    onFrame: (p, was, sound) => {
      if (p > was && p < 1 && stepped(p, was, 48)) sound.play("fibre", Math.random());
    },
  });
  const letGo = (event: PointerEvent) => {
    if (event.pointerId !== pull.current?.finger) return;
    pull.current = null;
    hold.drop();
  };
  return (
    <Shell card={card} hold={hold} kind="ticket" busy="Keep tearing" confetti={{ delay: 60 }}>
      <span className="pz-ticket">
        <span className="pz-ticket__main">
          <small>Winner</small>
          <b><Written text={card.amount} /></b>
          <em>Admit one · N° 000100</em>
        </span>
        <span
          className="pz-ticket__stub"
          onPointerDown={(event) => {
            if (event.button !== 0 || pull.current) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            hold.sound.wake();
            // Caught on its way back, it stays where it was caught
            const p = hold.progress();
            pull.current = { finger: event.pointerId, from: event.clientX - p * 80 };
            hold.scrub(p);
          }}
          onPointerMove={(event) => {
            if (event.pointerId === pull.current?.finger) hold.scrub(clamp((event.clientX - pull.current.from) / 80));
          }}
          onPointerUp={letGo}
          onPointerCancel={letGo}
          onLostPointerCapture={letGo}
        >
          <span><small>Tear here</small><b>CLAIM</b></span>
        </span>
      </span>
    </Shell>
  );
}

/** The flap lifts, the letter slides up out of the envelope, and the bubble on its corner gets a tick. */
function Envelope(card: Card) {
  const box = useRef<HTMLSpanElement>(null);
  // The bubble carries the amount's own sign
  const mark = card.amount.match(/\p{Sc}|%/u)?.[0] ?? "★";
  const flapAt = (p: number) => inOut(span(p, 0.08, 0.5));
  const riseAt = (p: number) => inOut(span(p, 0.42, 1));
  const hold = useHold(card, {
    ms: 1800,
    onDone: (sound) => sound.play("note"),
    onFrame: (p, was, sound) => {
      const flap = flapAt(p);
      const rise = riseAt(p);
      if (reached(p, was, 0.05)) {
        sound.play("seal");
        sound.buzz(12);
      }
      // Paper is as loud as it is fast
      const folding = clamp(Math.abs(flap - flapAt(was)) / 0.05);
      const sliding = clamp(Math.abs(rise - riseAt(was)) / 0.04);
      if (folding > 0) sound.run("paper", folding, flap);
      if (sliding > 0) sound.run("slide", sliding, rise);
      box.current?.style.setProperty("--flap", String(flap));
      box.current?.style.setProperty("--rise", String(rise));
    },
  });
  return (
    <Shell card={card} hold={hold} kind="envelope" busy="Opening" confetti={{ from: 0.2 }}>
      <span ref={box} className="pz-env">
        {/* The letter is text, so it goes between two drawings: what is behind it, and what is in front */}
        <svg viewBox="0 0 240 250">
          <rect x="11" y="78" width="218.5" height="159.5" rx="28" fill="var(--edge)" />
          <path className="pz-env__inside" d="M22 106Q22 88 40 88H200.5Q218.5 88 218.5 106V160H22Z" />
          <g className="pz-env__up">
            <path d="M11 112V100Q11 81 27 71L104 18Q120 7 136 18L213.5 71Q229.5 81 229.5 100V112Z" fill="var(--edge)" />
            <path d="M22 150V104Q22 89 32 82L107 28.5Q120 19 133 28.5L208.5 82Q218.5 89 218.5 104V150Z" fill="var(--inside)" />
          </g>
        </svg>
        <span className="pz-env__note"><small>You won</small><b><Written text={card.amount} /></b></span>
        <svg viewBox="0 0 240 250">
          <path d="M11 106L13.5 96.5L108 149.5Q120 156.5 132 149.5L227 96.5L229.5 106V209.5a28 28 0 0 1-28 28H39a28 28 0 0 1-28-28Z" fill="var(--edge)" />
          <path d="M17.5 125Q17.5 114 27.5 119L120.2 169L213 119Q223 114 223 125V204a26 26 0 0 1-26 26H43.5a26 26 0 0 1-26-26Z" fill="var(--face)" />
          <path className="pz-env__down" d="M42 81H198.5Q222 82 211 99L134 158Q120.2 168 106.5 158L29.5 99Q18.5 82 42 81Z" fill="var(--flap-face)" stroke="var(--edge)" strokeWidth="6.5" strokeLinejoin="round" />
          <g className="pz-env__at">
            <g className="pz-env__bubble">
              <circle cx="228" cy="38" r="31.8" />
              <circle cx="207.5" cy="61" r="11" />
              <text x="228" y="38" dy=".36em" textAnchor="middle">{mark}</text>
              <path pathLength={1} d="M215.5 39l8.5 8.5 16-18" />
            </g>
          </g>
        </svg>
      </span>
    </Shell>
  );
}

/** A foil gift card that leans to the pointer. Holding floods it with colour, then it turns over to its code. */
function Holo(card: Card) {
  const box = useRef<HTMLSpanElement>(null);
  const hold = useHold(card, {
    ms: 1600,
    onDone: (sound) => sound.play("turn"),
    onFrame: (p, was, sound) => {
      if (p > was && p < 1) sound.run("shimmer", 0.3 + p * 0.7, p);
    },
  });
  const lean = (x: number, y: number) => {
    box.current?.style.setProperty("--mx", String(x));
    box.current?.style.setProperty("--my", String(y));
  };
  return (
    <Shell card={card} hold={hold} kind="holo" busy="Charging" confetti={{ delay: 200 }}>
      <span
        className="pz-holo"
        ref={box}
        style={vars({ "--mx": 0, "--my": 0 })}
        onPointerMove={(event) => {
          if (event.pointerType === "touch" || still()) return;
          const area = event.currentTarget.getBoundingClientRect();
          lean(((event.clientX - area.left) / area.width) * 2 - 1, ((event.clientY - area.top) / area.height) * 2 - 1);
        }}
        onPointerLeave={() => lean(0, 0)}
      >
        <span className="pz-holo__card">
          <span className="pz-holo__turn">
            <span className="pz-holo__side">
              <i className="pz-holo__foil" /><i className="pz-holo__glare" />
              <small>Gift card</small><b><Written text={card.amount} /></b><em>Welcome reward</em>
            </span>
            <span className="pz-holo__side pz-holo__side--back">
              <i className="pz-holo__stripe" /><small>Your code</small><code>{card.code}</code>
            </span>
          </span>
        </span>
      </span>
    </Shell>
  );
}

const PRIZES: Record<PrizeVariant, ComponentType<Card>> = {
  rattle: Rattle,
  unscrew: Unscrew,
  slam: Slam,
  reels: Reels,
  vault: Vault,
  scratch: Scratch,
  ticket: Ticket,
  envelope: Envelope,
  holo: Holo,
};

/**
 * A prize behind a hold: press the button and keep it down until whatever is in the way gives.
 * Let go early and it undoes itself. The confetti flies past the card's edges, so give the box
 * round it some room and `overflow: clip`.
 */
export function PrizeCard({ variant = "rattle", amount = "$100", code = "WELCOME 100", tone = "auto", ...rest }: PrizeCardProps) {
  const Prize = PRIZES[variant];
  // An empty amount is no amount
  const written = amount.trim() || "$100";
  // Another prize, or another amount, is another card
  return <Prize key={`${variant} ${written}`} amount={written} code={code} tone={tone} {...rest} />;
}
