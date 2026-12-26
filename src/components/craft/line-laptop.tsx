// line-laptop.tsx
"use client"

import { useEffect, useRef, type CSSProperties, type PointerEvent } from "react"

export interface LineLaptopProps {
  /** What it types to itself while nobody touches it. Letters, digits, spaces and , . [ are keys here. */
  text?: string
  /** How far the pointer and a click reach, from 0 to 5. */
  intensity?: number
  /** The key under the pointer changed, or was pressed; `null` when nothing is touched. */
  onKey?: (name: string | null) => void
  /** Keys of the visitor's own keyboard press the ones drawn here, while it is on screen. */
  listen?: boolean
  /** No sound. A function is asked before each one, for a switch that lives elsewhere. */
  muted?: boolean | (() => boolean)
  /** `auto` is dark under a `.dark` class and light otherwise. */
  theme?: "auto" | "light" | "dark"
  label?: string
  className?: string
  style?: CSSProperties
}

type Point = readonly [number, number]

// ----- the drawing: everything is measured in keys, and seen from above one corner -----

/** One key to the right goes right and down; one row to the front goes left and down. */
const flat = (x: number, y: number): Point => [(x - y) * 33, (x + y) * 16.5]
/** The lid stands on the back edge and leans away from it. */
const upright = (x: number, up: number): Point => [x * 33 + up * 7.4, x * 16.5 - up * 40.7]

const WIDTH = 14
const DEPTH = 9.7
const LID = 9.4

/** A rectangle with round corners, as points on the plane it lies in. */
function rounded(x0: number, y0: number, x1: number, y1: number, r: number, to: (x: number, y: number) => Point) {
  const corners = [
    [x1 - r, y0 + r, -90],
    [x1 - r, y1 - r, 0],
    [x0 + r, y1 - r, 90],
    [x0 + r, y0 + r, 180],
  ] as const
  return corners.flatMap(([x, y, from]) =>
    Array.from({ length: 9 }, (_, i) => {
      const angle = ((from + i * 11.25) * Math.PI) / 180
      return to(x + Math.cos(angle) * r, y + Math.sin(angle) * r)
    })
  )
}
const n = (value: number) => Math.round(value * 100) / 100
const line = (points: readonly Point[], down = 0) => points.map(([x, y], i) => `${i ? "L" : "M"}${n(x)} ${n(y + down)}`).join("")
const shape = (points: readonly Point[]) => `${line(points)}Z`

/** The outline of a flat shape given thickness: the smallest convex line round both its faces. */
function outline(face: readonly Point[], dx: number, dy: number) {
  const points = [...face, ...face.map(([x, y]): Point => [x + dx, y + dy])].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = (list: readonly Point[]) => {
    const kept: Point[] = []
    for (const p of list) {
      while (kept.length > 1) {
        const [a, b] = [kept[kept.length - 2], kept[kept.length - 1]]
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break
        kept.pop()
      }
      kept.push(p)
    }
    return kept.slice(0, -1)
  }
  return shape([...half(points), ...half([...points].reverse())])
}

const deck = rounded(0, 0, WIDTH, DEPTH, 1, flat)
const lid = rounded(0, 0, WIDTH, LID, 0.7, upright)
const drawing = {
  lid: outline(lid, 13, -4),
  /** Only where the edge has a thickness to show: from the top left corner round to the bottom right one. */
  lidFace: line(lid.slice(5, 23)),
  screen: shape(rounded(0.7, 0.75, WIDTH - 0.7, LID - 0.65, 0.4, upright)),
  base: outline(deck, 0, 26),
  deck: line(deck.slice(5, 22)),
  well: shape(rounded(0.5, 0.35, WIDTH - 0.5, 5.95, 0.4, flat)),
  pad: shape(rounded(4.3, 6.4, 9.7, 9.1, 0.4, flat)),
}

// ----- the keys -----

/** How tall a key stands, and how much of that is left when it is all the way down. */
const TALL = 19
const LOW = 4
const GAP = 0.075
/** Where the first key starts. */
const LEFT = 0.75
const BACK = 0.55

const ROWS: readonly (readonly (string | readonly [string, number])[])[] = [
  ["esc", "1", "2", "3", "4", "5", "6", "7", "8", "9", "0", ["delete", 1.5]],
  [["tab", 1.5], "q", "w", "e", "r", "t", "y", "u", "i", "o", "p", "["],
  [["caps", 1.75], "a", "s", "d", "f", "g", "h", "j", "k", "l", ["return", 1.75]],
  [["shift", 2.25], "z", "x", "c", "v", "b", "n", "m", ",", ".", ["shift right", 1.25]],
  ["fn", "control", "option", ["command", 1.25], ["space", 5], ["command right", 1.25], "left", "right"],
]

interface Key {
  name: string
  x0: number
  x1: number
  y0: number
  y1: number
  /** Its foot, seen as two lines from its left corner to its right one: round the back, and round the front. */
  back: readonly Point[]
  front: readonly Point[]
}
// Back to front and left to right, which is also the order they are painted in
const KEYS: readonly Key[] = ROWS.flatMap((row, r) => {
  let x = LEFT
  return row.map((entry): Key => {
    const [name, width] = typeof entry === "string" ? [entry, 1] : entry
    const [x0, x1, y0, y1] = [x + GAP, x + width - GAP, BACK + r + GAP, BACK + r + 1 - GAP]
    x += width
    const foot = rounded(x0, y0, x1, y1, 0.22, flat)
    const place = (way: number) => foot.reduce((best, [px], i) => (px * way > foot[best][0] * way ? i : best), 0)
    const walk = (from: number, to: number) => {
      const out: Point[] = []
      for (let i = from; ; i = (i + 1) % foot.length) {
        out.push(foot[i])
        if (i === to) return out
      }
    }
    const [left, right] = [place(-1), place(1)]
    return { name, x0, x1, y0, y1, back: walk(left, right), front: walk(right, left) }
  })
})
const RIGHT = LEFT + 12.5
const FRONT = BACK + 5

const body = (key: Key, height: number) => `${line(key.back, -height)}${line(key.front).replace("M", "L")}Z`
/** The near edge of its top, stopping short of the corners so it does not run into the outline. */
const brim = (key: Key, height: number) => line(key.front.slice(3, -3), -height)
/** From a place on the keyboard to the nearest edge of a key. */
const away = (key: Key, x: number, y: number) => Math.hypot(Math.max(key.x0 - x, 0, x - key.x1), Math.max(key.y0 - y, 0, y - key.y1))

const NAMES: Record<string, string> = {
  " ": "space",
  Escape: "esc",
  Backspace: "delete",
  Tab: "tab",
  CapsLock: "caps",
  Enter: "return",
  Shift: "shift",
  Fn: "fn",
  Control: "control",
  Alt: "option",
  Meta: "command",
  ArrowLeft: "left",
  ArrowRight: "right",
}
const CODES: Record<string, string> = { Comma: ",", Period: ".", BracketLeft: "[" }
/** Where somebody may be writing. A slider or a checkbox is not such a place. */
const FIELD = "input:not([type=range],[type=checkbox],[type=radio],[type=button],[type=submit]), textarea, select, [contenteditable]"
const keyNamed = (name: string) => KEYS.findIndex((key) => key.name === name)

/** How fast a ripple runs, in keys a second. */
const SPEED = 17

/**
 * A laptop drawn in lines that types to itself. Keys go down under the pointer and leave a dark
 * trail as they come up again; a click sends a ripple out from its key. Frames are only drawn
 * while a key is moving, and never off screen.
 */
export function LineLaptop({
  text = "hello there, nice to meet you. ",
  intensity = 2.6,
  onKey,
  listen = true,
  muted = false,
  theme = "auto",
  label = "Line drawing of an open laptop, typing to itself",
  className = "",
  style,
}: LineLaptopProps) {
  const svg = useRef<SVGSVGElement>(null)
  const engine = useRef<ReturnType<typeof createEngine> | null>(null)
  const props = useRef({ text, intensity, onKey, listen, muted })
  useEffect(() => {
    props.current = { text, intensity, onKey, listen, muted }
  })
  useEffect(() => {
    const running = createEngine(svg.current!, () => props.current)
    engine.current = running
    return () => running.stop()
  }, [])

  useEffect(() => engine.current?.retype(), [text])

  const point = (event: PointerEvent) => engine.current?.point(event.clientX, event.clientY)
  const leave = () => engine.current?.leave()
  return (
    <svg
      ref={svg}
      viewBox="-332 -398 888 826"
      role="img"
      aria-label={label}
      className={`lap ${className}`}
      data-theme={theme}
      style={style}
      onPointerMove={point}
      onPointerDown={(event) => {
        if (event.button !== 0) return
        point(event)
        engine.current?.click()
      }}
      // A finger that is lifted is not over anything any more
      onPointerUp={(event) => event.pointerType !== "mouse" && leave()}
      onPointerLeave={leave}
      onPointerCancel={leave}
    >
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <path className="lap__edge" d={drawing.lid} />
      <path className="lap__faint" d={drawing.lidFace} />
      <path className="lap__faint" d={drawing.screen} />
      <path className="lap__edge" d={drawing.base} />
      <path className="lap__faint" d={drawing.deck} />
      <path className="lap__faint" d={drawing.well} />
      <path className="lap__faint" d={drawing.pad} />
      {KEYS.map((key) => (
        <g key={key.name} data-key="">
          <path className="lap__key" d={body(key, TALL)} />
          <path className="lap__faint" d={brim(key, TALL)} />
        </g>
      ))}
    </svg>
  )
}

function createEngine(svg: SVGSVGElement, props: () => Pick<LineLaptopProps, "text" | "intensity" | "onKey" | "listen" | "muted">) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)")
  const parts = [...svg.querySelectorAll<SVGGElement>("[data-key]")].map((group) => [...group.children] as SVGPathElement[])
  // Per key: how far down it is (0 to 1), how fast it goes, and how dark its line is
  const state = KEYS.map(() => ({ down: 0, speed: 0, ink: 0 }))
  /** Held by the typing, or by the visitor's own keyboard. */
  const held = new Set<number>()
  let pointer: Point | null = null
  let ripples: { x: number; y: number; at: number }[] = []
  let frame = 0
  let before = 0
  let shown = false
  let typing = 0
  let letter = 0
  let told: string | null = null
  /** The key under the pointer. */
  let over: string | null = null

  const reach = () => Math.min(5, Math.max(0, props().intensity ?? 2.6))
  const tell = (name: string | null) => {
    if (name === told) return
    told = name
    props().onKey?.(name)
  }

  function draw(now: number) {
    // A tab that was away comes back with one long frame, and a first one can have begun before it was asked for
    const step = Math.min(0.032, Math.max(0, (now - before) / 1000))
    before = now
    const wide = 0.35 + reach() * 0.75
    ripples = ripples.filter(({ at }) => (now - at) / 1000 < (1 + reach() * 3) / SPEED + 0.15)
    let moving = ripples.length > 0
    KEYS.forEach((key, i) => {
      const one = state[i]
      let target = held.has(i) ? 1 : 0
      if (pointer) target = Math.max(target, 1 - (away(key, ...pointer) / wide) ** 2)
      for (const { x, y, at } of ripples) {
        const run = ((now - at) / 1000) * SPEED
        const near = 1 - Math.abs(away(key, x, y) - run) / 1.3
        target = Math.max(target, near * Math.max(0, 1 - run / (1 + reach() * 3)) * 1.1)
      }
      target = Math.min(1, Math.max(0, target))
      // A key that is well on its way down is as dark as it gets, one that hardly moves stays pale
      const share = Math.min(1, Math.max(0, (target - 0.12) / 0.5))
      const dark = share * share * (3 - 2 * share)
      if (calm.matches) {
        one.down = target
        one.speed = 0
        one.ink = dark
      } else {
        // Two halves a frame, so a slow one does not overshoot
        for (let half = 0; half < 2; half++) {
          one.speed += ((target - one.down) * 900 - one.speed * 52) * (step / 2)
          one.down += one.speed * (step / 2)
        }
        // The line darkens as the key goes and fades after it has come back: that is the trail
        one.ink += (dark - one.ink) * (1 - Math.exp(-step * (dark > one.ink ? 16 : 5)))
      }
      const rest = Math.abs(target - one.down) < 0.002 && Math.abs(one.speed) < 0.02 && Math.abs(dark - one.ink) < 0.004
      if (rest) {
        one.down = target
        one.speed = 0
        one.ink = dark
      } else moving = true
      const height = TALL - (TALL - LOW) * Math.min(1.05, Math.max(-0.04, one.down))
      const [outer, top] = parts[i]
      const d = body(key, height)
      if (outer.getAttribute("d") !== d) {
        outer.setAttribute("d", d)
        top.setAttribute("d", brim(key, height))
      }
      outer.style.setProperty("--ink", `${Math.round(one.ink * 100)}%`)
    })
    frame = moving && shown ? requestAnimationFrame(draw) : 0
  }
  const wake = () => {
    if (frame || !shown) return
    before = performance.now()
    frame = requestAnimationFrame(draw)
  }

  /** One letter after another, with the small hesitations of a person. */
  function type() {
    window.clearTimeout(typing)
    if (!shown || pointer || calm.matches || document.hidden) return
    const text = (props().text ?? "").toLowerCase()
    if (!text) return
    const sign = text[letter++ % text.length]
    const i = keyNamed(sign === " " ? "space" : sign)
    if (i >= 0) {
      held.add(i)
      wake()
      window.setTimeout(() => {
        held.delete(i)
        wake()
      }, 85 + Math.random() * 45)
    }
    typing = window.setTimeout(type, (sign === " " ? 210 : /[.,]/.test(sign) ? 480 : 125) + Math.random() * 110)
  }
  const rest = (wait: number) => {
    window.clearTimeout(typing)
    typing = window.setTimeout(type, wait)
  }

  const cue = () => {
    const { muted } = props()
    if (!(typeof muted === "function" ? muted() : muted)) knock()
  }
  const press = (event: KeyboardEvent) => {
    if (!props().listen || !shown || event.repeat) return
    // Somebody writing in a field is not playing with this
    if ((event.composedPath()[0] as HTMLElement).closest?.(FIELD)) return
    const name = event.key === "Shift" || event.key === "Meta" ? NAMES[event.key] + (event.location === 2 ? " right" : "") : NAMES[event.key] ?? event.key.toLowerCase()
    let i = keyNamed(name)
    // "!" is still the key 1, and a letter of another alphabet is still where it is
    if (i < 0) i = keyNamed(CODES[event.code] ?? event.code.replace(/^(Key|Digit)/, "").toLowerCase())
    if (i < 0) return
    held.add(i)
    tell(KEYS[i].name)
    wake()
    rest(1600)
  }
  /** All of them: with a modifier down, a browser may never say that the other key came up. */
  const release = () => {
    held.clear()
    tell(over)
    wake()
  }
  window.addEventListener("keydown", press)
  window.addEventListener("keyup", release)
  window.addEventListener("blur", release)
  document.addEventListener("visibilitychange", type)
  calm.addEventListener("change", type)
  const watch = new IntersectionObserver(([entry]) => {
    shown = entry.isIntersecting
    if (!shown) return
    wake()
    rest(500)
  })
  watch.observe(svg)

  return {
    point(clientX: number, clientY: number) {
      const matrix = svg.getScreenCTM()?.inverse()
      if (!matrix) return
      const { x: sx, y: sy } = new DOMPoint(clientX, clientY).matrixTransform(matrix)
      // Back from the picture to the keyboard, at about the height of the tops of the keys
      const [across, along] = [sx / 33, (sy + TALL * 0.7) / 16.5]
      const [x, y] = [(along + across) / 2, (along - across) / 2]
      const on = x > LEFT - 0.3 && x < RIGHT + 0.3 && y > BACK - 0.3 && y < FRONT + 0.3
      if (!on) return this.leave()
      pointer = [x, y]
      const nearest = KEYS.reduce((best, key) => (away(key, x, y) < away(best, x, y) ? key : best))
      over = nearest.name
      tell(over)
      wake()
    },
    leave() {
      if (!pointer) return
      pointer = null
      over = null
      tell(null)
      wake()
      rest(700)
    },
    click() {
      if (!pointer) return
      cue()
      if (!calm.matches) ripples.push({ x: pointer[0], y: pointer[1], at: performance.now() })
      wake()
    },
    /** The words are new: from their first letter. */
    retype() {
      letter = 0
      rest(500)
    },
    stop() {
      cancelAnimationFrame(frame)
      window.clearTimeout(typing)
      watch.disconnect()
      window.removeEventListener("keydown", press)
      window.removeEventListener("keyup", release)
      window.removeEventListener("blur", release)
      document.removeEventListener("visibilitychange", type)
      calm.removeEventListener("change", type)
      shown = false
    },
  }
}

let audio: AudioContext | undefined
/** A key landing: a short knock with a little click on top, never twice the same. */
function knock() {
  if (!window.AudioContext) return
  audio ??= new AudioContext()
  const context = audio
  void context.resume()
  const now = context.currentTime + 0.005
  const vary = 0.92 + Math.random() * 0.16
  for (const [from, to, level, length] of [
    [210, 90, 0.16, 0.05],
    [2400, 1500, 0.025, 0.014],
  ] as const) {
    const tone = context.createOscillator()
    const gain = context.createGain()
    tone.type = "triangle"
    tone.frequency.setValueAtTime(from * vary, now)
    tone.frequency.exponentialRampToValueAtTime(to * vary, now + length)
    gain.gain.setValueAtTime(level, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + length)
    tone.connect(gain).connect(context.destination)
    tone.start(now)
    tone.stop(now + length + 0.01)
  }
}

const css = `
.lap{--lap-paper:#fdfdfd;--lap-line:#9b9b9b;--lap-faint:#dcdcdc;--lap-ink:#111;display:block;width:100%;height:auto;overflow:visible;touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
.lap[data-theme=dark],.dark .lap[data-theme=auto]{--lap-paper:#0a0a0a;--lap-line:#66666b;--lap-faint:#2e2e31;--lap-ink:#fafafa}
/* The same line at every size */
.lap path{vector-effect:non-scaling-stroke;stroke-width:1;stroke-linejoin:round;stroke-linecap:round}
.lap__edge{fill:var(--lap-paper);stroke:var(--lap-line)}
.lap__faint{fill:none;stroke:var(--lap-faint)}
.lap__key{fill:var(--lap-paper);stroke:var(--lap-line);stroke:color-mix(in srgb,var(--lap-ink) var(--ink,0%),var(--lap-line))}
`
