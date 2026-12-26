// mailbox.tsx
"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"

export interface MailboxProps {
  /** The title and the line under it, while there is mail. */
  title?: string
  text?: string
  /** The same two, once it is empty. */
  emptyTitle?: string
  emptyText?: string
  /** What the button says, before and after. */
  prompt?: string
  emptyPrompt?: string
  /** The button was pressed. To fill the mailbox again, give it a new `key`. */
  onEmpty?: () => void
  /** No sound. A function is asked before each one, for a switch that lives elsewhere. */
  muted?: boolean | (() => boolean)
  /** `auto` is dark under a `.dark` class and light otherwise. */
  theme?: "auto" | "light" | "dark"
  /** The element of the title. */
  as?: "h2" | "h3" | "h4" | "p"
  className?: string
  style?: CSSProperties
}

/** Where each letter drifts, and how far it turns, as it flies out. The last one is on top and goes first. */
const LETTERS = [
  [-7, -6],
  [9, 7],
  [-10, -8],
  [7, 5],
  [-5, -7],
] as const
/** Between one letter and the next, then from the last one to the flap coming down, in ms. */
const STEP = 190
const REST = 420

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

/** A mailbox with one thing to do. Press the button: the letters fly out one by one, the envelope shuts, and its bubble gets a tick. */
export function Mailbox({
  title = "Your mailbox is full",
  text = "New mail will bounce until you make some room.",
  emptyTitle = "All clear",
  emptyText = "There is room for new mail again.",
  prompt = "Empty mailbox",
  emptyPrompt = "Emptied",
  onEmpty,
  muted = false,
  theme = "auto",
  as: Title = "h2",
  className = "",
  style,
}: MailboxProps) {
  const [gone, setGone] = useState(0)
  const [empty, setEmpty] = useState(false)
  const started = useRef(false)
  const timers = useRef<number[]>([])
  const quiet = useRef(muted)
  useEffect(() => {
    quiet.current = muted
  })
  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), [])

  const press = () => {
    if (started.current) return
    started.current = true
    const play = (cue: Cue, amount?: number) => {
      if (!(typeof quiet.current === "function" ? quiet.current() : quiet.current)) sound(cue, amount)
    }
    const later = (ms: number, act: () => void) => timers.current.push(window.setTimeout(act, ms))
    const shut = () => {
      setEmpty(true)
      play("shut")
      later(260, () => play("tick"))
    }
    play("press")
    onEmpty?.()
    if (still()) {
      setGone(LETTERS.length)
      return shut()
    }
    LETTERS.forEach((_, i) =>
      later(i * STEP, () => {
        setGone(i + 1)
        play("letter", i / (LETTERS.length - 1))
      })
    )
    later(LETTERS.length * STEP + REST, shut)
  }

  return (
    <div className={`mbx ${className}`} data-theme={theme} data-empty={empty || undefined} data-busy={(gone > 0 && !empty) || undefined} style={style}>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <svg className="mbx__art" viewBox="0 0 240 250" aria-hidden="true">
        <g className="mbx__box">
          <rect x="11" y="78" width="218.5" height="159.5" rx="28" fill="var(--mbx-edge)" />
          <path className="mbx__inside" d="M22 106Q22 88 40 88H200.5Q218.5 88 218.5 106V160H22Z" />
          <g className="mbx__up">
            <path d="M11 112V100Q11 81 27 71L104 18Q120 7 136 18L213.5 71Q229.5 81 229.5 100V112Z" fill="var(--mbx-edge)" />
            <path d="M22 150V104Q22 89 32 82L107 28.5Q120 19 133 28.5L208.5 82Q218.5 89 218.5 104V150Z" fill="var(--mbx-inside)" />
          </g>
          {LETTERS.map(([x, turn], i) => (
            <g key={i} className="mbx__letter" data-gone={i >= LETTERS.length - gone || undefined} style={{ "--x": `${x}px`, "--r": `${turn}deg` } as CSSProperties}>
              <rect x="27.5" y="52" width="186" height="128" rx="20" fill="var(--mbx-paper)" stroke="var(--mbx-rule)" strokeWidth="1.5" />
              <path d="M88 106L34 147.5M152.5 106L206.5 147.5" stroke="var(--mbx-rule)" strokeWidth="4" />
              <path d="M29 67L36 60L112 121Q120.2 127.5 128.5 121L204.5 60L211.5 67L129.5 135Q120.2 143 111 135Z" fill="var(--mbx-fold)" />
              <path d="M34 59Q40 52 48 52H193Q201 52 207 59L129 121Q120.2 128 111.5 121Z" fill="var(--mbx-paper)" />
              <path d="M35 60L111.5 121Q120.2 128 129 121L205.5 60" fill="none" stroke="var(--mbx-rule)" strokeWidth="4" />
            </g>
          ))}
          <path d="M11 106L13.5 96.5L108 149.5Q120 156.5 132 149.5L227 96.5L229.5 106V209.5a28 28 0 0 1-28 28H39a28 28 0 0 1-28-28Z" fill="var(--mbx-edge)" />
          <path d="M17.5 125Q17.5 114 27.5 119L120.2 169L213 119Q223 114 223 125V204a26 26 0 0 1-26 26H43.5a26 26 0 0 1-26-26Z" fill="var(--mbx-face)" />
          <path className="mbx__down" d="M42 81H198.5Q222 82 211 99L134 158Q120.2 168 106.5 158L29.5 99Q18.5 82 42 81Z" fill="var(--mbx-flap)" stroke="var(--mbx-edge)" strokeWidth="6.5" strokeLinejoin="round" />
        </g>
        <g className="mbx__at">
          <g className="mbx__bubble">
            <circle cx="228" cy="38" r="31.8" />
            <circle cx="207.5" cy="61" r="11" />
            <path className="mbx__alert" d="M213 25h6.6l-1 18.3h-4.6zM224.7 25h6.6l-1 18.3h-4.6zM236.4 25h6.6l-1 18.3h-4.6zM213 48.5a3.3 3.3 0 1 0 6.6 0a3.3 3.3 0 1 0-6.6 0M224.7 48.5a3.3 3.3 0 1 0 6.6 0a3.3 3.3 0 1 0-6.6 0M236.4 48.5a3.3 3.3 0 1 0 6.6 0a3.3 3.3 0 1 0-6.6 0" />
            <path className="mbx__tick" pathLength={1} d="M215.5 39l8.5 8.5 16-18" />
          </g>
        </g>
      </svg>
      <div className="mbx__words" aria-live="polite">
        {/* Both are always there, so nothing below them moves */}
        <div aria-hidden={empty} data-shown={!empty}>
          <Title className="mbx__title">{title}</Title>
          <p className="mbx__text">{text}</p>
        </div>
        <div aria-hidden={!empty} data-shown={empty}>
          <Title className="mbx__title">{emptyTitle}</Title>
          <p className="mbx__text">{emptyText}</p>
        </div>
      </div>
      {/* It makes its own sound, so a page with click sounds should leave it alone */}
      <button type="button" className="mbx__button" data-sound="none" aria-disabled={gone > 0 || empty} aria-label={empty ? emptyPrompt : prompt} onClick={press}>
        <span data-shown={!empty}>{prompt}</span>
        <span data-shown={empty}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3.5 8.5l3 3 6-7" />
          </svg>
          {emptyPrompt}
        </span>
      </button>
    </div>
  )
}

// ----- sound -----

type Cue = "press" | "letter" | "shut" | "tick"

// One for the page, made at the first press: browsers allow only a few, and none before that
let audio: { context: AudioContext; out: AudioNode; noise: AudioBuffer } | undefined

function sound(cue: Cue, amount = 0) {
  if (!window.AudioContext) return
  if (!audio) {
    const context = new AudioContext()
    const out = context.createGain()
    out.gain.value = 0.7
    out.connect(context.destination)
    const noise = context.createBuffer(1, context.sampleRate, context.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    audio = { context, out, noise }
  }
  const { context, out, noise } = audio
  const asked = performance.now()

  const make = () => {
    // Woken too late: a sound after its moment is worse than none
    if (performance.now() - asked > 200) return
    const now = context.currentTime + 0.005
    /** A level that rises to `level` and dies away. */
    const fade = (at: number, level: number, attack: number, length: number) => {
      const gain = context.createGain()
      gain.gain.setValueAtTime(0.0001, at)
      gain.gain.exponentialRampToValueAtTime(level, at + attack)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + length)
      gain.connect(out)
      return gain
    }
    const tone = (at: number, from: number, to: number, level: number, length: number) => {
      const source = context.createOscillator()
      source.frequency.setValueAtTime(from, at)
      source.frequency.exponentialRampToValueAtTime(to, at + length)
      source.connect(fade(at, level, 0.004, length))
      source.start(at)
      source.stop(at + length + 0.05)
    }
    const paper = (at: number, from: number, to: number, level: number, attack: number, length: number) => {
      const source = context.createBufferSource()
      source.buffer = noise
      const filter = context.createBiquadFilter()
      filter.type = "bandpass"
      filter.Q.value = 0.9
      filter.frequency.setValueAtTime(from, at)
      filter.frequency.exponentialRampToValueAtTime(to, at + attack + length)
      source.connect(filter).connect(fade(at, level, attack, length))
      source.start(at, Math.random() * 0.5)
      source.stop(at + attack + length + 0.05)
    }

    if (cue === "press") tone(now, 210, 90, 0.12, 0.05)
    if (cue === "letter") {
      // Slides out of the others, then off through the air; each a little higher than the last
      const lift = 1 + amount * 0.5
      paper(now, 2600 * lift, 3400 * lift, 0.13, 0.004, 0.035)
      paper(now + 0.03, 700 * lift, 3000 * lift, 0.2, 0.07, 0.2)
    }
    if (cue === "shut") {
      // The flap folds over and lands
      paper(now, 2400, 900, 0.14, 0.05, 0.1)
      tone(now + 0.16, 190, 70, 0.26, 0.11)
      paper(now + 0.16, 1100, 500, 0.16, 0.003, 0.05)
    }
    if (cue === "tick") {
      tone(now, 784, 784, 0.09, 0.22)
      tone(now + 0.09, 1175, 1175, 0.09, 0.4)
    }
  }
  if (context.state === "running") make()
  else context.resume().then(make, () => {})
}

// ----- styles -----

const css = `
.mbx{--mbx-ink:#1d1d1f;--mbx-muted:#6e6e73;--mbx-accent:#0071e3;--mbx-edge:#e2e2e4;--mbx-inside:#cfcfd2;--mbx-face:#f3f3f4;--mbx-flap:#fafafa;--mbx-paper:#fff;--mbx-fold:#f5f5f5;--mbx-rule:#d6d6d6;--mbx-bubble:#6b6b6b;--mbx-bubble-ink:#fff;
  --s:cubic-bezier(.3,1.32,.45,1);display:flex;flex-direction:column;align-items:center;width:100%;color:var(--mbx-ink);text-align:center;line-height:1.45;-webkit-font-smoothing:antialiased}
.mbx[data-theme=dark],.dark .mbx[data-theme=auto]{--mbx-ink:#f5f5f7;--mbx-muted:#98989d;--mbx-edge:#46464a;--mbx-inside:#222225;--mbx-face:#333337;--mbx-flap:#3d3d41;--mbx-paper:#f2f2f4;--mbx-fold:#e6e6e9;--mbx-rule:#c2c2c7;--mbx-bubble:#d6d6da;--mbx-bubble-ink:#1d1d1f}
.mbx *{box-sizing:border-box}

.mbx__art{display:block;width:13rem;max-width:80%;height:auto;margin-bottom:1rem;overflow:visible;transition:transform .8s var(--s)}
.mbx[data-empty] .mbx__art{transform:translateY(-1rem)}
.mbx__box{transform-origin:120px 235px;animation:mbx-breathe 4.5s ease-in-out infinite}
@keyframes mbx-breathe{50%{transform:scale(1.012,.99)}}
.mbx__letter{transform-origin:120px 116px;transition:transform .5s var(--s)}
.mbx__letter[data-gone]{transform:translate(calc(var(--x)*5),-190px) rotate(calc(var(--r)*3)) scale(.72);opacity:0;pointer-events:none;transition:transform .8s cubic-bezier(.4,0,.2,1),opacity .3s .42s}
/* The flap is two drawings, one up and one down: each folds flat before the other unfolds */
.mbx__inside{fill:var(--mbx-inside);transition:fill .15s}
.mbx__up{transform-origin:120px 96px}
.mbx__down{transform-origin:120px 82px;transform:scaleY(0)}
.mbx[data-empty] .mbx__inside{fill:var(--mbx-edge)}
.mbx[data-empty] .mbx__up{transform:scaleY(0);transition:transform .16s ease-in}
.mbx[data-empty] .mbx__down{transform:none;transition:transform .34s var(--s) .16s}
.mbx__at{transition:transform .6s var(--s)}
.mbx[data-empty] .mbx__at{transform:translate(-4px,44px)}
.mbx__bubble{fill:var(--mbx-bubble);transform-origin:228px 38px;transition:fill .3s;animation:mbx-nudge 3.4s 1s infinite}
@keyframes mbx-nudge{0%,86%,100%{transform:none}89%{transform:rotate(-7deg)}92%{transform:rotate(6deg)}95%{transform:rotate(-3deg)}}
.mbx[data-empty] .mbx__bubble{fill:var(--mbx-accent);animation:mbx-pop .46s cubic-bezier(.2,.8,.2,1)}
@keyframes mbx-pop{0%{transform:scale(.6)}55%{transform:scale(1.08)}100%{transform:none}}
.mbx__alert{fill:var(--mbx-bubble-ink);transition:opacity .15s}
.mbx[data-empty] .mbx__alert{opacity:0}
.mbx__tick{fill:none;stroke:#fff;stroke-width:4.5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1;stroke-dashoffset:1;opacity:0}
.mbx[data-empty] .mbx__tick{opacity:1;stroke-dashoffset:0;transition:stroke-dashoffset .36s cubic-bezier(.65,0,.35,1) .24s}

.mbx__words,.mbx__button{display:grid;place-items:center}
.mbx__words>*,.mbx__button>*{grid-area:1/1;transition:opacity .4s,filter .4s,transform .6s cubic-bezier(.2,.9,.25,1)}
.mbx :is(.mbx__words,.mbx__button)>[data-shown=false]{opacity:0;filter:blur(5px);transform:translateY(6px);transition-duration:.14s}
.mbx .mbx__title{margin:0;font-size:1.75rem;font-weight:400;line-height:1.1;letter-spacing:-.036em}
.mbx .mbx__text{max-width:20rem;margin:.625rem auto 0;font-size:1rem;letter-spacing:-.014em;color:var(--mbx-muted);text-wrap:balance}
.mbx .mbx__button{appearance:none;height:2.75rem;margin:1.25rem 0 0;padding:0 1.25rem;border:0;border-radius:1.375rem;background:var(--mbx-accent);color:#fff;font:inherit;font-size:.9375rem;letter-spacing:-.01em;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;transition:background-color .15s,transform .15s,opacity .3s}
.mbx__button>span{display:flex;align-items:center;gap:.375rem}
.mbx__button svg{width:1rem;height:1rem;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.mbx .mbx__button:active:not([aria-disabled=true]){transform:scale(.97)}
.mbx .mbx__button[aria-disabled=true]{opacity:.6;cursor:default}
.mbx .mbx__button:focus-visible{outline:3px solid color-mix(in srgb,var(--mbx-accent) 55%,transparent);outline-offset:3px}
@media (hover:hover){
  .mbx__button:hover:not([aria-disabled=true]){background:color-mix(in srgb,var(--mbx-accent) 90%,#fff)}
  /* The button and the envelope belong together: pointing at either lifts the letters */
  .mbx:not([data-busy],[data-empty]):is(:has(.mbx__button:hover),:has(.mbx__art:hover)) .mbx__letter{transform:translateY(-8px)}
}
@media (prefers-reduced-motion:reduce){.mbx,.mbx *{animation:none!important;transition-duration:.01s!important;transition-delay:0s!important}}
`
