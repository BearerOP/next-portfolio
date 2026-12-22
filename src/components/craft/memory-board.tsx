// memory-board.tsx
"use client"

/* eslint-disable @next/next/no-img-element -- the board works outside Next.js too */

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react"

export interface Memory {
  id: string
  src: string
  /** The picture's own size, for its shape on the board. */
  width: number
  height: number
  caption: string
  alt?: string
  /** A smaller copy for the card. The box always shows `src`. */
  thumb?: string
  /** The song in `sound`, named in the box; with `href` the name is a link to it. */
  song?: { title: string; artist: string; href?: string }
  /** What plays while the memory is in the box: a clip, or a tune for
      the board's own synth. Without one, it plays a few notes picked from the
      picture's colours. */
  sound?: string | Tune
}

export interface Tune {
  /** The melody as MIDI notes, played round and round; null is a rest. */
  notes: (number | null)[]
  /** Milliseconds per note. */
  tempo?: number
  wave?: OscillatorType
  /** Seconds a note rings for. */
  ring?: number
  /** Notes held underneath, quietly, for as long as it plays. */
  drone?: number[]
  /** A bed of noise shaped into something: lapping water, a fire, wind, a train on its rails, birds. */
  texture?: "water" | "fire" | "wind" | "rail" | "birds"
  /** 0 to 0.5: how late every second note falls. */
  swing?: number
}

export interface MemoryBoardProps {
  memories: Memory[]
  /** Two lines in the corner. Left out, the corner is empty. */
  title?: string
  subtitle?: string
  /** The two lines in the empty box. */
  prompt?: [string, string]
  /** The tag that follows the pointer. Empty to leave it out. */
  you?: string
  /** Keep quiet. A function is asked each time a memory starts. */
  muted?: boolean | (() => boolean)
  /** When a clip ends, go on to the next memory along the string. */
  advance?: boolean
  /** Changes how the cards are scattered. */
  seed?: number
  /** Let the strings sway a little while nothing else is happening. */
  sway?: boolean
  /** Show the button that grows the board out of its place to fill the screen. */
  fullscreen?: boolean
  className?: string
  style?: CSSProperties
}

interface Spot {
  /** Centre, as fractions of the board. */
  x: number
  y: number
  /** Width, as a fraction of the board's width. */
  w: number
  /** Tilt, in degrees. */
  turn: number
}

function random(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A loose ring round the box: even angles, then a nudge and a tilt each. */
function scatter(memories: Memory[], tall: boolean, seed: number): Spot[] {
  const next = random(seed)
  const count = memories.length
  return memories.map((memory, index) => {
    const shape = memory.width / memory.height
    const w = tall ? (shape > 1.2 ? 0.27 : shape < 0.85 ? 0.18 : 0.22) : shape > 1.2 ? 0.155 : shape < 0.85 ? 0.1 : 0.12
    const angle = (-150 + (index * 360) / count) * (Math.PI / 180)
    const x = 0.5 + Math.cos(angle) * (tall ? 0.34 : 0.4) + (next() - 0.5) * 0.04
    const y = 0.5 + Math.sin(angle) * (tall ? 0.4 : 0.37) + (next() - 0.5) * 0.04
    return {
      x: Math.min(1 - w / 2 - 0.01, Math.max(w / 2 + 0.01, x)),
      y: Math.min(0.88, Math.max(0.12, y)),
      w,
      turn: (next() - 0.5) * 12,
    }
  })
}

/* ------------------------------------------------------------------------ */
/* Sound                                                                     */
/* ------------------------------------------------------------------------ */

const SCALE = [0, 2, 4, 7, 9]

/** Four notes from a picture: its hue picks the key, its light the octave. */
function notesFor(image: HTMLImageElement): number[] {
  let hue = 0
  let light = 0.5
  let rich = 0.5
  try {
    const canvas = document.createElement("canvas")
    canvas.width = canvas.height = 8
    const context = canvas.getContext("2d")
    if (context) {
      context.drawImage(image, 0, 0, 8, 8)
      const data = context.getImageData(0, 0, 8, 8).data
      let r = 0
      let g = 0
      let b = 0
      for (let i = 0; i < data.length; i += 4) {
        r += data[i]
        g += data[i + 1]
        b += data[i + 2]
      }
      r /= 16320
      g /= 16320
      b /= 16320
      const max = Math.max(r, g, b)
      const min = Math.min(r, g, b)
      light = (max + min) / 2
      rich = max === 0 ? 0 : (max - min) / max
      if (max !== min) {
        hue = max === r ? ((g - b) / (max - min)) % 6 : max === g ? (b - r) / (max - min) + 2 : (r - g) / (max - min) + 4
        hue = (hue * 60 + 360) % 360
      }
    }
  } catch {
    // A picture from another origin cannot be read; it gets the default notes
  }
  const root = 50 + Math.round(light * 10) + SCALE[Math.floor(hue / 72) % SCALE.length]
  return rich > 0.45 ? [root, root + 7, root + 12, root + 16] : [root, root + 7, root + 9, root + 14]
}

const CLIP_VOLUME = 0.3

const pitch = (note: number) => 440 * Math.pow(2, (note - 69) / 12)

class Voice {
  private context: AudioContext | null = null
  private bus: GainNode | null = null
  private timers: number[] = []
  private clip: HTMLAudioElement | null = null
  private noise: AudioBuffer | null = null
  /** Drones, beds and sways: things that run until they are told to stop. */
  private running: AudioScheduledSourceNode[] = []

  /** `end` is called when a clip has played through, `time` with how far through it is, 0 to 1. */
  play(memory: Memory, image: HTMLImageElement | null, hooks: { end?: () => void; time?: (part: number) => void } = {}) {
    this.stop()
    if (typeof memory.sound !== "string") return this.tune(memory.sound, image)
    const clip = new Audio(memory.sound)
    clip.volume = 0
    clip.ontimeupdate = () => {
      if (clip.duration) hooks.time?.(clip.currentTime / clip.duration)
    }
    clip.onended = () => hooks.end?.()
    // A clip that will not load gives way to notes from the picture
    clip.onerror = () => {
      if (this.clip !== clip) return
      this.clip = null
      this.tune(undefined, image)
    }
    void clip.play().catch(() => undefined)
    this.clip = clip
    this.fade(clip, CLIP_VOLUME, 700)
  }

  /** Move a clip's volume there over some milliseconds. A fade in gives up if the clip is replaced. */
  private fade(clip: HTMLAudioElement, to: number, ms: number, then?: () => void) {
    const from = clip.volume
    const began = performance.now()
    const timer = window.setInterval(() => {
      // A hidden tab runs timers slowly, so there it simply arrives
      const part = document.hidden ? 1 : Math.min(1, (performance.now() - began) / ms)
      if (to > 0 && this.clip !== clip) return window.clearInterval(timer)
      clip.volume = from + (to - from) * part
      if (part === 1) {
        window.clearInterval(timer)
        then?.()
      }
    }, 30)
  }

  /** Pause or carry on. Returns whether it is now paused. */
  toggle() {
    if (this.clip) {
      if (this.clip.paused) void this.clip.play().catch(() => undefined)
      else this.clip.pause()
      return this.clip.paused
    }
    const context = this.context
    if (!context || !this.bus) return false
    if (context.state === "running") {
      void context.suspend()
      return true
    }
    void context.resume()
    return false
  }

  private tune(given: Tune | undefined, image: HTMLImageElement | null) {
    const Context = window.AudioContext
    if (!Context) return
    const context = this.context ?? new Context()
    this.context = context
    void context.resume()
    const tune: Tune = given ?? { notes: image ? notesFor(image) : [57, 64, 69, 73] }

    // Everything of this memory's goes through one gain, so it can fade out as one
    const bus = context.createGain()
    bus.gain.setValueAtTime(0.0001, context.currentTime)
    bus.gain.exponentialRampToValueAtTime(1, context.currentTime + 0.4)
    bus.connect(context.destination)
    this.bus = bus

    const tempo = tune.tempo ?? 460
    const ring = tune.ring ?? 1.5
    let step = 0
    const strike = () => {
      // Paused: the clock has stopped, so nothing is struck
      if (context.state !== "running" && step > 0) return
      const index = step++
      const note = tune.notes[index % tune.notes.length]
      if (note === null) return
      const late = index % 2 === 1 ? ((tune.swing ?? 0) * tempo) / 1000 : 0
      const now = context.currentTime + late
      const tone = context.createOscillator()
      const level = context.createGain()
      tone.type = tune.wave ?? "sine"
      tone.frequency.value = pitch(note)
      level.gain.setValueAtTime(0.0001, now)
      level.gain.exponentialRampToValueAtTime(tune.wave && tune.wave !== "sine" ? 0.07 : 0.11, now + 0.02)
      level.gain.exponentialRampToValueAtTime(0.0001, now + ring)
      tone.connect(level).connect(bus)
      tone.start(now)
      tone.stop(now + ring + 0.1)
    }
    strike()
    this.timers.push(window.setInterval(strike, tempo))

    for (const note of tune.drone ?? []) {
      const tone = context.createOscillator()
      const level = context.createGain()
      tone.frequency.value = pitch(note)
      level.gain.value = 0.035
      tone.connect(level).connect(bus)
      tone.start()
      this.running.push(tone)
    }
    if (tune.texture) this.texture(tune.texture, context, bus)
  }

  /** Two seconds of white noise, made once and looped under every texture. */
  private hiss(context: AudioContext) {
    if (!this.noise) {
      const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      this.noise = buffer
    }
    const source = context.createBufferSource()
    source.buffer = this.noise
    source.loop = true
    this.running.push(source)
    return source
  }

  private texture(kind: NonNullable<Tune["texture"]>, context: AudioContext, bus: GainNode) {
    /** A looping bed of filtered noise; returns its gain to be played with. */
    const bed = (type: BiquadFilterType, frequency: number, gain: number, q = 0.7) => {
      const source = this.hiss(context)
      const filter = context.createBiquadFilter()
      const level = context.createGain()
      filter.type = type
      filter.frequency.value = frequency
      filter.Q.value = q
      level.gain.value = gain
      source.connect(filter).connect(level).connect(bus)
      source.start()
      return { filter, level }
    }
    /** A slow sway on any parameter. */
    const sway = (param: AudioParam, rate: number, depth: number) => {
      const lfo = context.createOscillator()
      const amount = context.createGain()
      lfo.frequency.value = rate
      amount.gain.value = depth
      lfo.connect(amount).connect(param)
      lfo.start()
      this.running.push(lfo)
    }
    const blip = (level: GainNode, peak: number, length: number, at = 0) => {
      const now = context.currentTime + at
      level.gain.cancelScheduledValues(now)
      level.gain.setValueAtTime(peak, now)
      level.gain.exponentialRampToValueAtTime(0.0001, now + length)
    }

    if (kind === "water") {
      const { level } = bed("lowpass", 520, 0.06)
      sway(level.gain, 0.17, 0.04)
      const { level: wash } = bed("bandpass", 1400, 0.012)
      sway(wash.gain, 0.11, 0.01)
    } else if (kind === "wind") {
      const { filter, level } = bed("bandpass", 420, 0.07, 0.5)
      sway(filter.frequency, 0.09, 180)
      sway(level.gain, 0.13, 0.03)
    } else if (kind === "fire") {
      bed("lowpass", 180, 0.07)
      const { level } = bed("highpass", 1800, 0.0001)
      const crackle = () => {
        blip(level, 0.03 + Math.random() * 0.07, 0.03 + Math.random() * 0.05)
        this.timers.push(window.setTimeout(crackle, 40 + Math.random() * 220))
      }
      crackle()
    } else if (kind === "rail") {
      bed("lowpass", 120, 0.05)
      const { level } = bed("bandpass", 240, 0.0001, 1.2)
      const clack = () => {
        blip(level, 0.16, 0.07)
        blip(level, 0.12, 0.07, 0.14)
      }
      clack()
      this.timers.push(window.setInterval(clack, 620))
    } else {
      const chirp = () => {
        const count = context.state !== "running" ? 0 : Math.random() < 0.4 ? 3 : 2
        for (let i = 0; i < count; i++) {
          const now = context.currentTime + i * 0.11
          const tone = context.createOscillator()
          const level = context.createGain()
          const from = 2400 + Math.random() * 900
          tone.frequency.setValueAtTime(from, now)
          tone.frequency.exponentialRampToValueAtTime(from * 1.35, now + 0.07)
          level.gain.setValueAtTime(0.0001, now)
          level.gain.exponentialRampToValueAtTime(0.025, now + 0.015)
          level.gain.exponentialRampToValueAtTime(0.0001, now + 0.09)
          tone.connect(level).connect(bus)
          tone.start(now)
          tone.stop(now + 0.1)
        }
        this.timers.push(window.setTimeout(chirp, 700 + Math.random() * 1500))
      }
      chirp()
    }
  }

  stop() {
    this.timers.forEach((timer) => {
      window.clearInterval(timer)
      window.clearTimeout(timer)
    })
    this.timers = []
    const clip = this.clip
    this.clip = null
    if (clip) {
      clip.ontimeupdate = clip.onended = clip.onerror = null
      this.fade(clip, 0, 350, () => clip.pause())
    }
    const bus = this.bus
    const context = this.context
    this.bus = null
    if (bus && context) {
      // Fade, then cut it loose: its drones and beds stop with it
      bus.gain.cancelScheduledValues(context.currentTime)
      bus.gain.setTargetAtTime(0.0001, context.currentTime, 0.08)
      const running = this.running
      this.running = []
      window.setTimeout(() => {
        running.forEach((node) => node.stop())
        bus.disconnect()
      }, 500)
    }
  }

  close() {
    this.stop()
    const context = this.context
    this.context = null
    if (context) window.setTimeout(() => void context.close(), 600)
  }
}

/* ------------------------------------------------------------------------ */
/* The board                                                                 */
/* ------------------------------------------------------------------------ */

interface Body {
  x: number
  y: number
  vx: number
  vy: number
  /** Where it is heading, as fractions of the board. */
  tx: number
  ty: number
}

/** The low point of a strand: it is pulled toward where it would hang, and
    overshoots on the way, which is what makes the string look elastic. */
interface Strand {
  x: number
  y: number
  vx: number
  vy: number
  /** How far apart its ends are when every card is at home. */
  rest: number
}

const GROW_MS = 520
const GROW = ["left", "top", "width", "height"].map((side) => `${side} ${GROW_MS}ms cubic-bezier(.22,1,.36,1)`).join(",")

/** The box's shape for a picture: its own, though very long or very tall ones stop at two to one. */
const boxShape = (memory: Memory) => Math.min(2, Math.max(0.5, memory.width / memory.height))

/** Photographs scattered round a box and tied to one another with string.
    Press one, or drag it onto the box, to see it there and hear it. */
export function MemoryBoard({
  memories,
  title,
  subtitle,
  prompt = ["drop a memory here", "see what it sounds like"],
  you = "YOU",
  muted = false,
  advance = true,
  seed = 7,
  sway = true,
  fullscreen = true,
  className,
  style,
}: MemoryBoardProps) {
  const board = useRef<HTMLDivElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const tag = useRef<HTMLSpanElement>(null)
  const cards = useRef<(HTMLButtonElement | null)[]>([])
  const strings = useRef<(SVGPathElement | null)[]>([])
  const bodies = useRef<Body[]>([])
  const strands = useRef<Strand[]>([])
  const size = useRef({ w: 0, h: 0 })
  const drag = useRef<{ index: number; dx: number; dy: number; sx: number; sy: number; moved: boolean } | null>(null)
  const frame = useRef(0)
  const voice = useRef<Voice | null>(null)
  const bar = useRef<HTMLElement>(null)
  const next = useRef<(index: number) => void>(() => undefined)
  /** True while the strings should keep swaying: the board is in sight and motion is welcome. */
  const alive = useRef(false)

  const [tall, setTall] = useState(false)
  const [ready, setReady] = useState(false)
  const [active, setActive] = useState<string | null>(null)
  const [held, setHeld] = useState<number | null>(null)
  const [over, setOver] = useState(false)
  const [quiet, setQuiet] = useState(false)
  const [paused, setPaused] = useState(false)
  /** The picture on its way from its card to the box. */
  const [flight, setFlight] = useState<{ key: number; src: string; box: CSSProperties } | null>(null)
  /** Filling the screen, or on its way there or back. */
  const [full, setFull] = useState(false)
  /** The height the board left behind in the page, held open while it is away. */
  const [gap, setGap] = useState<number | null>(null)
  const hold = useRef<HTMLDivElement>(null)
  const travel = useRef(0)

  const spots = useMemo(() => scatter(memories, tall, seed), [memories, tall, seed])

  // Each card to the next, a second strand on every third, and two to the box
  const links = useMemo(() => {
    const list: { a: number; b: number; sag: number }[] = []
    for (let i = 0; i < memories.length - 1; i++) {
      list.push({ a: i, b: i + 1, sag: 0.16 + (i % 3) * 0.05 })
      if (i % 3 === 1) list.push({ a: i, b: i + 1, sag: 0.3 })
    }
    if (memories.length > 3) {
      list.push({ a: Math.floor(memories.length * 0.3), b: -1, sag: 0.2 })
      list.push({ a: Math.floor(memories.length * 0.72), b: -1, sag: 0.14 })
    }
    return list
  }, [memories.length])

  const ends = useCallback(
    (index: number) => {
      const link = links[index]
      const { w, h } = size.current
      const from = bodies.current[link.a]
      const to = link.b < 0 ? { x: w / 2, y: h / 2 } : bodies.current[link.b]
      return from && to ? { from, to } : null
    },
    [links],
  )

  /** Where a strand's low point would hang: it sags with its slack, and pulls
      nearly straight when its ends are dragged apart. */
  const hang = useCallback(
    (index: number) => {
      const pair = ends(index)
      const strand = strands.current[index]
      if (!pair) return null
      const reach = Math.hypot(pair.to.x - pair.from.x, pair.to.y - pair.from.y)
      const slack = Math.min(1.9, Math.max(0.2, (strand?.rest || reach) / Math.max(reach, 1)))
      // A slow drift, each strand in its own time, as if the air were moving
      const drift = alive.current ? Math.min(7, reach * 0.03) : 0
      const now = performance.now() / 1000
      return {
        x: (pair.from.x + pair.to.x) / 2 + Math.sin(now * 0.8 + index * 1.9) * drift,
        y: (pair.from.y + pair.to.y) / 2 + reach * links[index].sag * slack * slack + Math.sin(now * 1.1 + index * 2.7) * drift * 0.6,
        reach,
      }
    },
    [ends, links],
  )

  /** Put every strand at rest where it hangs, as after a resize. */
  const rest = useCallback(() => {
    strands.current = links.map((_, index) => ({ x: 0, y: 0, vx: 0, vy: 0, rest: 0 }))
    links.forEach((_, index) => {
      const at = hang(index)
      if (at) Object.assign(strands.current[index], { x: at.x, y: at.y, rest: at.reach })
    })
  }, [hang, links])

  const draw = useCallback(() => {
    bodies.current.forEach((body, index) => {
      const card = cards.current[index]
      const spot = spots[index]
      if (!card || !spot) return
      const lifted = drag.current?.index === index
      // A card leans into the way it is moving
      const lean = Math.max(-10, Math.min(10, body.vx * 0.9))
      card.style.transform = `translate(${body.x}px, ${body.y}px) translate(-50%, -50%) rotate(${(lifted ? 0 : spot.turn) + lean}deg) scale(${lifted ? 1.05 : 1})`
    })
    links.forEach((_, index) => {
      const path = strings.current[index]
      const pair = ends(index)
      const strand = strands.current[index]
      if (!path || !pair || !strand) return
      path.setAttribute("d", `M${pair.from.x} ${pair.from.y}Q${strand.x} ${strand.y} ${pair.to.x} ${pair.to.y}`)
    })
  }, [ends, links, spots])

  /** Spring every card toward where it is heading and every strand toward
      where it hangs, until all of it has come to rest. */
  const settle = useCallback(() => {
    window.cancelAnimationFrame(frame.current)
    // With reduced motion nothing springs: things are simply where they belong
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const step = () => {
      const { w, h } = size.current
      let moving = false
      bodies.current.forEach((body, index) => {
        if (drag.current?.index === index) return
        const gx = body.tx * w - body.x
        const gy = body.ty * h - body.y
        if (still || Math.abs(gx) + Math.abs(gy) + Math.abs(body.vx) + Math.abs(body.vy) < 0.3) {
          Object.assign(body, { x: body.tx * w, y: body.ty * h, vx: 0, vy: 0 })
          return
        }
        body.vx = (body.vx + gx * 0.085) * 0.8
        body.vy = (body.vy + gy * 0.085) * 0.8
        body.x += body.vx
        body.y += body.vy
        moving = true
      })
      strands.current.forEach((strand, index) => {
        const at = hang(index)
        if (!at) return
        const gx = at.x - strand.x
        const gy = at.y - strand.y
        if (still || Math.abs(gx) + Math.abs(gy) + Math.abs(strand.vx) + Math.abs(strand.vy) < 0.15) {
          Object.assign(strand, { x: at.x, y: at.y, vx: 0, vy: 0 })
          return
        }
        // Loosely damped, so it swings past and back a few times
        strand.vx = (strand.vx + gx * 0.06) * 0.9
        strand.vy = (strand.vy + gy * 0.06) * 0.9
        strand.x += strand.vx
        strand.y += strand.vy
        moving = true
      })
      draw()
      if (moving || drag.current || alive.current) frame.current = window.requestAnimationFrame(step)
    }
    frame.current = window.requestAnimationFrame(step)
  }, [draw, hang])

  /** Flick the strands tied to one card, as if it had been tugged. */
  const pluck = useCallback(
    (index: number) => {
      links.forEach((link, order) => {
        const strand = strands.current[order]
        if (strand && (link.a === index || link.b === index)) strand.vy += (order % 2 ? -1 : 1) * Math.max(6, strand.rest * 0.06)
      })
      settle()
    },
    [links, settle],
  )

  // Measure the board; lay the cards out afresh when its shape changes
  useEffect(() => {
    const el = board.current
    if (!el) return
    const measure = () => {
      const w = el.clientWidth
      const h = el.clientHeight
      size.current = { w, h }
      setTall(w < 600)
      const fresh = bodies.current.length !== spots.length
      if (fresh) bodies.current = spots.map((spot) => ({ x: spot.x * w, y: spot.y * h, vx: 0, vy: 0, tx: spot.x, ty: spot.y }))
      else bodies.current.forEach((body) => Object.assign(body, { x: body.tx * w, y: body.ty * h, vx: 0, vy: 0 }))
      rest()
      draw()
      setReady(w > 0)
    }
    measure()
    const resize = new ResizeObserver(measure)
    resize.observe(el)
    return () => resize.disconnect()
  }, [draw, rest, spots])

  // A new scatter (the board turned tall, or a new seed) sends every card home
  useEffect(() => {
    bodies.current.forEach((body, index) => {
      body.tx = spots[index].x
      body.ty = spots[index].y
    })
    settle()
  }, [settle, spots])

  // The newest settle, for effects that should not start over when the scatter changes
  const wake = useRef(settle)
  useEffect(() => {
    wake.current = settle
  }, [settle])

  const clear = useCallback(() => {
    voice.current?.stop()
    setActive(null)
  }, [])

  const load = useCallback(
    (index: number) => {
      const memory = memories[index]
      setActive(memory.id)
      setPaused(false)
      if (bar.current) bar.current.style.transform = "scaleX(0)"
      const silent = typeof muted === "function" ? muted() : muted
      setQuiet(silent)
      voice.current ??= new Voice()
      if (silent) voice.current.stop()
      else
        voice.current.play(memory, cards.current[index]?.querySelector("img") ?? null, {
          time: (part) => {
            if (bar.current) bar.current.style.transform = `scaleX(${part})`
          },
          end: () => {
            if (advance && memories.length > 1) next.current((index + 1) % memories.length)
            else setPaused(true)
          },
        })
      pluck(index)

      // The picture leaves its card for the box: drawn where the box will be, and moved back to where the card is
      const { w, h } = size.current
      const body = bodies.current[index]
      const spot = spots[index]
      if (body && spot && w && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const shape = boxShape(memory)
        const width = (w < 600 ? 0.38 : 0.21) * Math.sqrt(shape) * w
        setFlight({
          key: Date.now(),
          src: memory.thumb ?? memory.src,
          box: {
            left: w / 2 - width / 2,
            top: h / 2 - width / shape / 2,
            width,
            height: width / shape,
            "--mb-dx": `${body.x - w / 2}px`,
            "--mb-dy": `${body.y - h / 2}px`,
            "--mb-s": (spot.w * w) / width,
            "--mb-turn": `${spot.turn}deg`,
          } as CSSProperties,
        })
      }
    },
    [advance, memories, muted, pluck, spots],
  )
  useEffect(() => {
    next.current = load
  }, [load])

  const pause = () => setPaused(voice.current?.toggle() ?? false)

  // Go quiet when the board is out of sight, and for good when it is gone
  useEffect(() => {
    const el = board.current
    if (!el) return
    const still = window.matchMedia("(prefers-reduced-motion: reduce)")
    let seen = false
    const breathe = () => {
      const was = alive.current
      alive.current = sway && seen && !document.hidden && !still.matches
      if (alive.current !== was) wake.current()
    }
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting
      if (!seen) clear()
      breathe()
    })
    watch.observe(el)
    const hide = () => {
      if (document.hidden) clear()
      breathe()
    }
    document.addEventListener("visibilitychange", hide)
    return () => {
      watch.disconnect()
      document.removeEventListener("visibilitychange", hide)
      window.cancelAnimationFrame(frame.current)
      voice.current?.close()
      voice.current = null
      alive.current = false
    }
  }, [clear, sway])

  // Over the whole screen. The board leaves its place in the page (a stand-in keeps the gap), is laid over
  // everything, and its box is moved from where it was to the edges of the window; the cards follow as it grows.
  const expand = () => {
    const el = board.current
    if (!el) return
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const put = (box: { left: number; top: number; width: number; height: number }) =>
      Object.assign(el.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` })
    window.clearTimeout(travel.current)

    if (!full) {
      const from = el.getBoundingClientRect()
      setGap(from.height)
      setFull(true)
      el.dataset.full = ""
      put(from)
      // The top layer, where no ancestor can clip it or carry it along
      if ("showPopover" in el) {
        el.setAttribute("popover", "manual")
        el.showPopover()
      }
      document.documentElement.style.overflow = "hidden"
      void el.offsetWidth
      el.style.transition = still ? "none" : GROW
      put({ left: 0, top: 0, width: window.innerWidth, height: window.innerHeight })
      travel.current = window.setTimeout(
        () => Object.assign(el.style, { transition: "", left: "0", top: "0", width: "100vw", height: "100dvh" }),
        still ? 0 : GROW_MS,
      )
    } else {
      document.documentElement.style.overflow = ""
      const to = hold.current?.getBoundingClientRect()
      put(el.getBoundingClientRect())
      void el.offsetWidth
      el.style.transition = still ? "none" : GROW
      if (to) put(to)
      travel.current = window.setTimeout(
        () => {
          Object.assign(el.style, { transition: "", left: "", top: "", width: "", height: "" })
          if (el.hasAttribute("popover")) {
            el.hidePopover()
            el.removeAttribute("popover")
          }
          setFull(false)
          setGap(null)
        },
        still || !to ? 0 : GROW_MS,
      )
    }
  }

  const shrink = useRef(expand)
  useEffect(() => {
    shrink.current = expand
  })

  // Escape brings it back; leaving the page gives the page its scroll back
  useEffect(() => {
    if (!full) return
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") shrink.current()
    }
    document.addEventListener("keydown", key)
    return () => document.removeEventListener("keydown", key)
  }, [full])
  useEffect(
    () => () => {
      window.clearTimeout(travel.current)
      document.documentElement.style.overflow = ""
    },
    [],
  )

  const inBox = (clientX: number, clientY: number) => {
    const rect = box.current?.getBoundingClientRect()
    return Boolean(rect && clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom)
  }

  const down = (index: number) => (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return
    const rect = board.current?.getBoundingClientRect()
    const body = bodies.current[index]
    if (!rect || !body) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = {
      index,
      dx: event.clientX - rect.left - body.x,
      dy: event.clientY - rect.top - body.y,
      sx: event.clientX,
      sy: event.clientY,
      moved: false,
    }
  }

  const move = (event: PointerEvent<HTMLButtonElement>) => {
    const grip = drag.current
    const rect = board.current?.getBoundingClientRect()
    if (!grip || !rect) return
    if (!grip.moved && Math.hypot(event.clientX - grip.sx, event.clientY - grip.sy) < 5) return
    if (!grip.moved) {
      grip.moved = true
      setHeld(grip.index)
      settle()
    }
    const body = bodies.current[grip.index]
    const x = event.clientX - rect.left - grip.dx
    const y = event.clientY - rect.top - grip.dy
    body.vx = x - body.x
    body.vy = y - body.y
    body.x = x
    body.y = y
    setOver(inBox(event.clientX, event.clientY))
  }

  const up = (event: PointerEvent<HTMLButtonElement>) => {
    const grip = drag.current
    if (!grip) return
    drag.current = null
    setHeld(null)
    setOver(false)
    const { w, h } = size.current
    const body = bodies.current[grip.index]
    const spot = spots[grip.index]
    if (!grip.moved) {
      load(grip.index)
    } else if (inBox(event.clientX, event.clientY)) {
      // Onto the box: it plays there, and the card goes back to its place
      body.tx = spot.x
      body.ty = spot.y
      load(grip.index)
    } else {
      // Anywhere else: it stays where it was put, inside the board
      body.tx = Math.min(1 - spot.w / 2, Math.max(spot.w / 2, body.x / w))
      body.ty = Math.min(0.92, Math.max(0.08, body.y / h))
    }
    settle()
  }

  const follow = (event: PointerEvent<HTMLDivElement>) => {
    const rect = board.current?.getBoundingClientRect()
    if (!rect || !tag.current || event.pointerType !== "mouse") return
    tag.current.style.transform = `translate(${event.clientX - rect.left + 14}px, ${event.clientY - rect.top + 16}px)`
    tag.current.dataset.on = ""
  }

  const current = memories.find((memory) => memory.id === active)
  const shape = current ? boxShape(current) : 1

  return (
    <>
      {gap === null ? null : <div ref={hold} aria-hidden="true" style={{ height: gap }} />}
      <div
        ref={board}
        className={className ? `mb ${className}` : "mb"}
        style={style}
        data-tall={tall ? "" : undefined}
        data-ready={ready ? "" : undefined}
        data-full={full ? "" : undefined}
        onPointerMove={follow}
        onPointerLeave={() => {
          if (tag.current) delete tag.current.dataset.on
        }}
      >
        <style dangerouslySetInnerHTML={{ __html: css }} />
        <div className="mb__head">
          {title ? <div className="mb__title">{title}</div> : null}
          {subtitle ? <div className="mb__subtitle">{subtitle}</div> : null}
        </div>

        <svg className="mb__strings" aria-hidden="true">
          {links.map((_, index) => (
            <path
              key={index}
              ref={(el) => {
                strings.current[index] = el
              }}
            />
          ))}
        </svg>

        <div
          ref={box}
          className="mb__box"
          data-over={over ? "" : undefined}
          data-full={current ? "" : undefined}
          aria-live="polite"
          // The box takes the picture's own shape, at about the same area, so nothing is cut off
          style={current ? ({ "--mb-shape": shape, "--mb-grow": Math.sqrt(shape) } as CSSProperties) : undefined}
        >
          {current ? (
            <>
              <img
                key={current.id}
                className="mb__shown"
                src={current.src}
                alt={current.alt ?? current.caption}
                draggable={false}
                // The card's copy shows until the full picture has arrived
                style={current.thumb ? { backgroundImage: `url("${current.thumb}")` } : undefined}
              />
              <div className="mb__playing">
                <button type="button" className="mb__pause" onClick={pause} disabled={quiet} aria-label={paused ? "Play" : "Pause"}>
                  <span className="mb__bars" data-quiet={quiet || paused ? "" : undefined} aria-hidden="true">
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                </button>
                <span className="mb__what">
                  <span className="mb__name">{current.caption}</span>
                  {quiet ? (
                    <span className="mb__song">sound is off</span>
                  ) : current.song ? (
                    <span className="mb__song">
                      {current.song.href ? (
                        <a href={current.song.href} target="_blank" rel="noreferrer">
                          {current.song.title} · {current.song.artist}
                        </a>
                      ) : (
                        `${current.song.title} · ${current.song.artist}`
                      )}
                    </span>
                  ) : null}
                </span>
                <i ref={bar} className="mb__bar" aria-hidden="true" />
              </div>
              <button type="button" className="mb__clear" onClick={clear} aria-label="Take it out of the box">
                <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="m4.5 4.5 7 7m0-7-7 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
              </button>
            </>
          ) : (
            <p className="mb__prompt">
              {prompt[0]}
              <br />
              {prompt[1]}
            </p>
          )}
        </div>

        {flight ? (
          <img
            key={flight.key}
            className="mb__fly"
            src={flight.src}
            alt=""
            style={flight.box}
            onAnimationEnd={() => setFlight(null)}
          />
        ) : null}

        {memories.map((memory, index) => (
          <button
            key={memory.id}
            ref={(el) => {
              cards.current[index] = el
            }}
            type="button"
            className="mb__card"
            style={{ width: `${(spots[index]?.w ?? 0.15) * 100}%` }}
            data-held={held === index ? "" : undefined}
            data-active={active === memory.id ? "" : undefined}
            aria-label={`Play ${memory.caption}`}
            aria-pressed={active === memory.id}
            onPointerDown={down(index)}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            onKeyDown={(event) => {
              const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault()
                load(index)
              } else if (step) {
                // Along the string, to the next card or the one before
                event.preventDefault()
                cards.current[(index + step + memories.length) % memories.length]?.focus()
              } else if (event.key === "Escape") {
                clear()
              }
            }}
          >
            <span className="mb__photo" style={{ aspectRatio: `${memory.width} / ${memory.height}` }}>
              <img src={memory.thumb ?? memory.src} alt={memory.alt ?? ""} draggable={false} loading="lazy" />
            </span>
            <span className="mb__caption">{memory.caption}</span>
          </button>
        ))}

        {fullscreen ? (
          <button type="button" className="mb__full" onClick={expand} aria-pressed={full} aria-label={full ? "Leave full screen" : "Full screen"}>
            {/* Both drawings, one over the other: the one that applies comes in as the other leaves */}
            {["M2.5 6V2.5H6M13.5 6V2.5H10M2.5 10v3.5H6M13.5 10v3.5H10", "M6 2.5V6H2.5M10 2.5V6h3.5M6 13.5V10H2.5M10 13.5V10h3.5"].map((d, leave) => (
              <svg key={d} viewBox="0 0 16 16" fill="none" aria-hidden="true" data-on={full === Boolean(leave) ? "" : undefined}>
                <path d={d} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ))}
          </button>
        ) : null}

        {you ? (
          <span ref={tag} className="mb__you" aria-hidden="true">
            {you}
          </span>
        ) : null}
      </div>
    </>
  )
}

const css = `
.mb{
  --mb-ground:#f6f6f5;--mb-card:#fff;--mb-edge:rgb(0 0 0/.08);
  --mb-ink:#1a1a1c;--mb-dim:#8b8b90;--mb-string:#e889b5;
  --mb-shadow:0 1px 2px rgb(0 0 0/.06),0 10px 24px -10px rgb(0 0 0/.22);
  position:relative;width:100%;aspect-ratio:16/10.4;overflow:hidden;container-type:inline-size;
  background:var(--mb-ground);color:var(--mb-ink);
  font-family:var(--mb-font,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif);
  touch-action:pan-y;user-select:none;-webkit-user-select:none;
}
.dark .mb,.mb[data-theme="dark"]{
  --mb-ground:#151516;--mb-card:#27272a;--mb-edge:rgb(255 255 255/.1);
  --mb-ink:#ededee;--mb-dim:#8e8e93;--mb-string:#d9719f;
  --mb-shadow:0 1px 2px rgb(0 0 0/.4),0 14px 28px -12px rgb(0 0 0/.8);
}
.mb[data-tall]{aspect-ratio:3/5.2}
.mb[data-full]{position:fixed;inset:auto;z-index:1000;margin:0;padding:0;border:0;max-width:none;max-height:none;aspect-ratio:auto}
.mb[data-full]::backdrop{background:none}
.mb>*:not(style){opacity:0;transition:opacity .5s}
.mb[data-ready]>*:not(style){opacity:1}

.mb__head{position:absolute;left:1.6cqw;top:1.6cqw;z-index:1;pointer-events:none}
.mb__title{font-size:max(13px,1.15cqw);font-weight:500}
.mb__subtitle{margin-top:.3em;font-size:max(11px,.85cqw);color:var(--mb-dim)}

.mb__strings{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.mb__strings path{fill:none;stroke:var(--mb-string);stroke-width:1.4;stroke-linecap:round}

.mb__box{position:absolute;left:50%;top:50%;width:calc(21% * var(--mb-grow,1));aspect-ratio:var(--mb-shape,1);transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;overflow:hidden;border-radius:max(14px,1.8cqw);background:var(--mb-card);box-shadow:0 0 0 1px var(--mb-edge),var(--mb-shadow);transition:opacity .5s,transform .3s cubic-bezier(.22,1,.36,1),box-shadow .3s,width .45s cubic-bezier(.22,1,.36,1),aspect-ratio .45s cubic-bezier(.22,1,.36,1)}
.mb[data-tall] .mb__box{width:calc(38% * var(--mb-grow,1))}
.mb__box[data-over]{transform:translate(-50%,-50%) scale(1.04);box-shadow:0 0 0 2px var(--mb-string),var(--mb-shadow)}
.mb__prompt{margin:0;padding:0 1em;font-size:max(11px,.95cqw);line-height:1.7;color:var(--mb-dim);text-align:center}
.mb__shown{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:center/cover no-repeat;animation:mb-in .3s .22s both}
.mb__fly{position:absolute;z-index:5;object-fit:cover;border-radius:max(14px,1.8cqw);pointer-events:none;animation:mb-fly .5s cubic-bezier(.22,1,.36,1) both}
.mb__playing{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:center;gap:.6em;white-space:nowrap;padding:2.4em .9em .8em;background:linear-gradient(transparent,rgb(0 0 0/.6));color:#fff;font-size:max(11px,.9cqw)}
.mb__what{display:flex;flex-direction:column;gap:.15em;min-width:0;flex:1}
.mb__name,.mb__song{overflow:hidden;text-overflow:ellipsis}
.mb__song{opacity:.75;font-size:.9em}
.mb__song a{color:inherit;text-decoration:none}
.mb__song a:hover,.mb__song a:focus-visible{text-decoration:underline;outline:none}
.mb__pause{flex:none;display:flex;align-items:center;justify-content:center;width:1.9em;height:1.9em;margin:-.45em;padding:0;border:0;border-radius:50%;background:none;color:inherit;font:inherit;cursor:pointer;transition:background-color .2s}
.mb__pause:hover:enabled,.mb__pause:focus-visible{background:rgb(255 255 255/.18);outline:none}
.mb__pause:disabled{cursor:default}
.mb__bar{position:absolute;left:0;right:0;bottom:0;height:2px;background:currentColor;opacity:.8;transform:scaleX(0);transform-origin:left;transition:transform .3s linear}
.mb__bars{display:inline-flex;align-items:flex-end;gap:2px;height:1em}
.mb__bars i{width:2px;height:100%;border-radius:1px;background:currentColor;transform-origin:bottom;animation:mb-bar .9s ease-in-out infinite}
.mb__bars i:nth-child(2){animation-delay:-.3s}
.mb__bars i:nth-child(3){animation-delay:-.6s}
.mb__bars i:nth-child(4){animation-delay:-.15s}
.mb__bars[data-quiet] i{animation:none;transform:scaleY(.25)}
.mb__clear{position:absolute;right:.6em;top:.6em;display:flex;align-items:center;justify-content:center;width:1.9em;height:1.9em;padding:0;border:0;border-radius:50%;background:rgb(0 0 0/.45);color:#fff;font-size:max(11px,.9cqw);cursor:pointer;transition:background-color .2s,transform .15s}
.mb__clear:hover{background:rgb(0 0 0/.65)}
.mb__clear:active{transform:scale(.92)}
.mb__clear svg{width:1em;height:1em}

.mb__card{position:absolute;left:0;top:0;margin:0;padding:0;border:0;background:none;font:inherit;color:inherit;text-align:left;cursor:pointer;touch-action:none;will-change:transform;-webkit-tap-highlight-color:transparent}
.mb__card[data-held]{cursor:grabbing;z-index:3}
.mb__card:focus-visible{outline:none}
.mb__card:focus-visible .mb__photo{box-shadow:0 0 0 2px var(--mb-string),var(--mb-shadow)}
.mb__photo{display:block;box-sizing:border-box;padding:max(3px,.32cqw);border-radius:max(8px,.95cqw);background:var(--mb-card);box-shadow:0 0 0 1px var(--mb-edge),var(--mb-shadow);transition:box-shadow .25s}
.mb__photo img{display:block;width:100%;height:100%;object-fit:cover;border-radius:max(5px,.65cqw);pointer-events:none}
.mb__card:hover .mb__photo,.mb__card[data-held] .mb__photo{box-shadow:0 0 0 1px var(--mb-edge),0 2px 4px rgb(0 0 0/.08),0 22px 40px -14px rgb(0 0 0/.38)}
.mb__card[data-active] .mb__photo{box-shadow:0 0 0 2px var(--mb-string),var(--mb-shadow)}
.mb__caption{position:absolute;left:.4em;top:100%;margin-top:.5em;font-size:max(10px,.85cqw);color:var(--mb-dim);white-space:nowrap}

.mb__full{position:absolute;right:max(10px,1.2cqw);top:max(10px,1.2cqw);z-index:4;display:grid;place-items:center;width:2.2em;height:2.2em;padding:0;border:0;border-radius:.7em;background:var(--mb-card);color:var(--mb-dim);box-shadow:0 0 0 1px var(--mb-edge);font-size:max(12px,1cqw);cursor:pointer;transition:color .2s,transform .15s}
.mb__full:hover,.mb__full:focus-visible{color:var(--mb-ink);outline:none}
.mb__full:focus-visible{box-shadow:0 0 0 2px var(--mb-string)}
.mb__full:active{transform:scale(.94)}
.mb__full svg{grid-area:1/1;width:1.1em;height:1.1em;opacity:0;transform:scale(.25);filter:blur(4px);will-change:transform;transition:opacity .2s cubic-bezier(.23,1,.32,1),transform .2s cubic-bezier(.23,1,.32,1),filter .2s cubic-bezier(.23,1,.32,1)}
.mb__full svg[data-on]{opacity:1;transform:none;filter:none}
.mb__you{position:absolute;left:0;top:0;z-index:4;padding:.35em .6em;border-radius:.6em;background:var(--mb-card);box-shadow:0 0 0 1px var(--mb-edge),0 4px 10px -4px rgb(0 0 0/.25);font-size:11px;font-weight:600;letter-spacing:.04em;pointer-events:none;opacity:0!important;transition:transform .18s cubic-bezier(.22,1,.36,1),opacity .2s}
.mb__you[data-on]{opacity:1!important}

@keyframes mb-in{from{opacity:0}}
@keyframes mb-fly{from{transform:translate(var(--mb-dx),var(--mb-dy)) scale(var(--mb-s)) rotate(var(--mb-turn));border-radius:max(8px,.95cqw)}70%{opacity:1}to{opacity:0}}
@keyframes mb-bar{0%,100%{transform:scaleY(.3)}50%{transform:scaleY(1)}}
@media (prefers-reduced-motion:reduce){
  .mb__shown,.mb__bars i{animation:none}
  .mb__fly{display:none}
  .mb__box{transition:none}
  .mb *{transition:none!important}
}
`
