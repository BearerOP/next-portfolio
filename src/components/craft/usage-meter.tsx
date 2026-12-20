// usage-meter.tsx
"use client"

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react"

export type UsageItem = {
  id: string
  label: string
  /** How much it uses, in the meter's unit. */
  value: number
  /** Any CSS colour: the segment's pixels, outline and legend swatch. */
  color: string
  /** A sentence shown when the item is selected. */
  note?: string
  /** A button label, e.g. "Clear caches". Running it frees the item's space. */
  action?: string
  /** The share that is left after the action, 0 to 1. */
  keep?: number
}

export type UsageMeterProps = {
  /** Where the meter starts. It keeps its own copy, which Rescan replaces. */
  items: readonly UsageItem[]
  /** The whole bar, in the same unit as the items. */
  capacity: number
  unit?: string
  /**
   * Rescan asks this for fresh items; it may take its time. Leave it out and
   * Rescan measures the same items again.
   */
  onRescan?: () => readonly UsageItem[] | Promise<readonly UsageItem[]>
  /** Called when an item's action runs. */
  onAction?: (item: UsageItem) => void
  /** What flickers past in the status line while it scans. */
  scanPaths?: readonly string[]
  /** Screen pixels per dither cell. */
  pixelSize?: number
  className?: string
  /** For the --um-* variables: surface, ink, muted, edge, radius, dot. */
  style?: CSSProperties & Record<`--um-${string}`, string>
}

/** A disk's worth of sample items, for trying the meter out. */
export const STORAGE_SAMPLE: readonly UsageItem[] = [
  { id: "apps", label: "Apps", value: 52.6, color: "#3b9dff", note: "Everything in the Applications folder." },
  { id: "developer", label: "Developer", value: 36.3, color: "#2fd56b", note: "Toolchains, simulators and build products.", action: "Clear builds", keep: 0.35 },
  { id: "photos", label: "Photos", value: 58.6, color: "#ff4d9d", note: "Your library, originals included." },
  { id: "movies", label: "Movies", value: 44.1, color: "#9b6bff", note: "Films, recordings and exports." },
  { id: "documents", label: "Documents", value: 41.7, color: "#19c3e6", note: "Files you made or downloaded." },
  { id: "music", label: "Music", value: 12.1, color: "#ffc93c", note: "Songs kept for offline listening." },
  { id: "system", label: "System data", value: 34.2, color: "#aab1bd", note: "What the system needs to run. It looks after this itself." },
  { id: "caches", label: "Caches", value: 39, color: "#ff9a2e", note: "Apps rebuild them when they need them.", action: "Clear caches", keep: 0.08 },
  { id: "trash", label: "Trash", value: 31.4, color: "#ff5a4f", note: "Deleted files, kept until you empty it.", action: "Empty trash", keep: 0 },
]

const SCAN_PATHS = [
  "~/Library/Caches",
  "~/Library/Developer/Xcode/DerivedData",
  "~/Pictures/Library",
  "~/Movies/Exports",
  "~/Documents/Archive",
  "~/Music/Downloads",
  "/Applications",
  "/private/var/folders",
  "~/.Trash",
]

// 8x8 Bayer matrix
const BAYER = [
  0, 48, 12, 60, 3, 51, 15, 63, 32, 16, 44, 28, 35, 19, 47, 31, 8, 56, 4, 52,
  11, 59, 7, 55, 40, 24, 36, 20, 43, 27, 39, 23, 2, 50, 14, 62, 1, 49, 13, 61,
  34, 18, 46, 30, 33, 17, 45, 29, 10, 58, 6, 54, 9, 57, 5, 53, 42, 26, 38, 22,
  41, 25, 37, 21,
]

const BAR_HEIGHT = 108
/** Room around the bar inside the canvas, for the glow and the flying pixels. */
const PAD = 16
/** How round the two ends of the bar are. */
const END = 8
/** How far apart the segments start to fill. */
const STAGGER_MS = 70
/** The least a rescan takes, so the sweep can be seen. */
const SCAN_MS = 1100

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value))
const noise = (x: number, y: number, seed: number) => {
  const value = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453
  return value - Math.floor(value)
}
const sleep = (ms: number) => new Promise((done) => window.setTimeout(done, ms))

type Particle = { x: number; y: number; vx: number; vy: number; age: number; life: number; color: string }

type Sim = {
  /** What each segment shows now, and what it is heading for. */
  shown: Map<string, number>
  target: Map<string, number>
  /** When each segment may start moving. */
  from: Map<string, number>
  particles: Particle[]
  sweeping: boolean
  clock: number
}

/**
 * How a fixed space is used, as a bar of live dither: each item is a segment
 * of pixels in its own colour, dense at the foot and thinning upwards. Rescan
 * drains the bar, sweeps it and fills it again; an item's action dissolves its
 * pixels and the rest close up. Honors `prefers-reduced-motion`.
 */
export function UsageMeter({
  items: initial,
  capacity,
  unit = "GB",
  onRescan,
  onAction,
  scanPaths = SCAN_PATHS,
  pixelSize = 4,
  className,
  style,
}: UsageMeterProps) {
  const [items, setItems] = useState(initial)
  const [selected, setSelected] = useState<string | null>(
    () => initial.find((item) => item.action)?.id ?? null
  )
  const [hovered, setHovered] = useState<string | null>(null)
  const [busy, setBusy] = useState<"scan" | "action" | null>(null)
  const [done, setDone] = useState<readonly string[]>([])

  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const total = useRef<HTMLSpanElement>(null)
  const status = useRef<HTMLSpanElement>(null)
  const amounts = useRef(new Map<string, HTMLElement>())
  const sim = useRef<Sim>({
    shown: new Map(),
    target: new Map(),
    from: new Map(),
    particles: [],
    sweeping: false,
    clock: 0,
  })
  const live = useRef({ items, capacity, unit, focus: hovered, selected, busy, pixelSize })
  live.current = { items, capacity, unit, focus: hovered, selected, busy, pixelSize }
  const alive = useRef(true)
  const wake = useRef<() => void>(() => {})

  const amount = useCallback((value: number) => `${value.toFixed(1)} ${unit}`, [unit])
  // The figures are written by the drawing loop, so React is given text that never changes
  const first = useRef(new Map<string, string>())
  const firstText = (id: string, value: number) => {
    if (!first.current.has(id)) first.current.set(id, amount(value))
    return first.current.get(id)
  }
  const firstTotal = useRef(amount(initial.reduce((sum, item) => sum + item.value, 0)))

  /** Head every segment for its value, one after another. */
  const fill = useCallback((next: readonly UsageItem[]) => {
    const state = sim.current
    const now = performance.now()
    state.target = new Map(next.map((item) => [item.id, item.value]))
    state.from = new Map(next.map((item, index) => [item.id, now + index * STAGGER_MS]))
    for (const item of next) if (!state.shown.has(item.id)) state.shown.set(item.id, 0)
    wake.current()
  }, [])

  useEffect(() => {
    alive.current = true
    const found = canvas.current?.getContext("2d")
    if (!canvas.current || !root.current || !found) return
    const element: HTMLCanvasElement = canvas.current
    const box: HTMLDivElement = root.current
    const context: CanvasRenderingContext2D = found
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const state = sim.current
    let raf = 0
    let last = 0
    let visible = false
    let started = false
    let width = 0
    let dot = "rgba(255,255,255,.08)"
    let ink = "#fff"
    let texts = ""

    const resize = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1)
      width = element.clientWidth
      element.width = Math.round(width * ratio)
      element.height = Math.round((BAR_HEIGHT + PAD * 2) * ratio)
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      const styles = getComputedStyle(box)
      dot = styles.getPropertyValue("--um-dot").trim() || dot
      ink = styles.color || ink
      draw(0)
    }

    /** Where each segment starts and ends, in whole cells. */
    const layout = (cell: number, columns: number) => {
      const { items: list, capacity: whole } = live.current
      let used = 0
      return list.map((item) => {
        const value = state.shown.get(item.id) ?? 0
        const start = Math.round((used / whole) * columns)
        used += value
        const end = Math.max(Math.round((used / whole) * columns), value > 0.05 ? start + 1 : start)
        return { item, start: Math.min(start, columns), end: Math.min(end, columns), cell }
      })
    }

    const write = () => {
      const { items: list, capacity: whole } = live.current
      let used = 0
      let next = ""
      for (const item of list) {
        const value = state.shown.get(item.id) ?? 0
        used += value
        const text = amount(value)
        next += text
        const target = amounts.current.get(item.id)
        if (target && target.textContent !== text) target.textContent = text
      }
      if (next === texts) return
      texts = next
      if (total.current) total.current.textContent = amount(used)
      if (status.current && !live.current.busy)
        status.current.textContent = `${amount(Math.max(0, whole - used))} free`
    }

    function draw(dt: number) {
      const still = motion.matches
      const now = performance.now()
      if (!still) state.clock += dt
      const t = state.clock

      // Ease each figure towards its target
      let moving = false
      state.target.forEach((target, id) => {
        const value = state.shown.get(id) ?? 0
        if (value === target) return
        moving = true
        if (!still && now < (state.from.get(id) ?? 0)) return
        const next = still ? target : value + (target - value) * (1 - Math.exp(-dt * 7))
        state.shown.set(id, Math.abs(target - next) < 0.02 ? target : next)
      })
      if (started) write()

      const cell = clamp(live.current.pixelSize, 2, 10)
      const columns = Math.max(1, Math.floor((width - PAD * 2) / cell))
      const rows = Math.floor(BAR_HEIGHT / cell)
      const left = PAD + (width - PAD * 2 - columns * cell) / 2
      const top = PAD + (BAR_HEIGHT - rows * cell) / 2
      const size = cell - 1
      context.clearRect(0, 0, width, BAR_HEIGHT + PAD * 2)

      /** A box with its left and right ends rounded by different amounts. */
      const rounded = (x: number, y: number, w: number, h: number, l: number, r: number) => {
        const a = Math.min(l, w / 2, h / 2)
        const b = Math.min(r, w / 2, h / 2)
        context.beginPath()
        context.moveTo(x + a, y)
        context.lineTo(x + w - b, y)
        context.arcTo(x + w, y, x + w, y + b, b)
        context.lineTo(x + w, y + h - b)
        context.arcTo(x + w, y + h, x + w - b, y + h, b)
        context.lineTo(x + a, y + h)
        context.arcTo(x, y + h, x, y + h - a, a)
        context.lineTo(x, y + a)
        context.arcTo(x, y, x + a, y, a)
        context.closePath()
      }

      // The empty track: a faint dot in every cell, the ends rounded off
      context.save()
      rounded(left, top, columns * cell, rows * cell, END, END)
      context.clip()
      context.fillStyle = dot
      for (let row = 0; row < rows; row++)
        for (let column = 0; column < columns; column++)
          if ((row + column) % 2 === 0)
            context.fillRect(left + column * cell + 1, top + row * cell + 1, size - 2, size - 2)
      context.restore()

      const segments = layout(cell, columns)
      const focus = live.current.focus
      const filled = segments.filter((segment) => segment.end > segment.start)
      const first = filled[0]?.item.id
      const last = filled[filled.length - 1]?.item.id
      segments.forEach(({ item, start, end }, index) => {
        if (end <= start) return
        const strength = focus && focus !== item.id ? 0.32 : 1
        const x = left + start * cell
        const w = (end - start) * cell
        // Only the two ends of the whole bar are rounded
        const l = item.id === first ? END : 0
        const r = item.id === last ? END : 0
        context.save()
        rounded(x, top, w, rows * cell, l, r)
        context.clip()
        context.fillStyle = item.color
        context.globalAlpha = 0.13 * strength
        context.fillRect(x, top, w, rows * cell)
        for (let row = 0; row < rows; row++) {
          const v = (row + 0.5) / rows
          for (let column = start; column < end; column++) {
            // Dense at the foot, thinning upwards, with a slow swell passing through
            const swell =
              0.17 * Math.sin(column * 0.31 + t * 1.3 + index * 1.9) * (1 - v) +
              0.09 * Math.sin(t * 0.7 + index * 2.3 + row * 0.4)
            const density = 0.06 + Math.pow(v, 1.5) * 0.96 + swell
            const threshold = (BAYER[(row % 8) * 8 + (column % 8)] + 0.5) / 64
            if (density <= threshold) continue
            const spark = !still && noise(column, row, Math.floor(t * 2.5) + index) > 0.994
            context.fillStyle = spark ? ink : item.color
            context.globalAlpha = (spark ? 0.95 : 0.5 + 0.5 * v) * strength
            context.fillRect(left + column * cell, top + row * cell, size, size)
          }
        }
        context.restore()
        // Its outline, glowing in its own colour
        context.globalAlpha = (live.current.selected === item.id ? 1 : 0.8) * strength
        context.strokeStyle = item.color
        context.lineWidth = live.current.selected === item.id ? 2 : 1.25
        context.shadowColor = item.color
        context.shadowBlur = 12 * strength
        rounded(x + 0.5, top + 0.5, w - 1, rows * cell - 1, l, r)
        context.stroke()
        context.shadowBlur = 0
      })
      context.globalAlpha = 1

      // The scan: a bright column passing over the track, trailing loose pixels
      if (state.sweeping && !still) {
        const at = (0.5 - 0.5 * Math.cos(t * 2.6)) * (columns - 1)
        context.save()
        rounded(left, top, columns * cell, rows * cell, END, END)
        context.clip()
        context.fillStyle = ink
        for (let column = 0; column < columns; column++) {
          const near = 1 - Math.abs(column - at) / 9
          if (near <= 0) continue
          for (let row = 0; row < rows; row++) {
            const threshold = (BAYER[(row % 8) * 8 + (column % 8)] + 0.5) / 64
            if (near * near < threshold * (0.5 + 0.5 * noise(column, row, Math.floor(t * 12)))) continue
            context.globalAlpha = 0.25 + 0.7 * near * near
            context.fillRect(left + column * cell, top + row * cell, size, size)
          }
        }
        context.restore()
      }

      // Pixels set loose by an action drift up and go out
      if (state.particles.length) {
        for (const particle of state.particles) {
          particle.age += dt
          particle.vy -= 190 * dt
          particle.x += particle.vx * dt
          particle.y += particle.vy * dt
          const left01 = 1 - particle.age / particle.life
          if (left01 <= 0) continue
          context.globalAlpha = left01
          context.fillStyle = left01 > 0.7 ? ink : particle.color
          context.fillRect(
            Math.round(particle.x / cell) * cell,
            Math.round(particle.y / cell) * cell,
            size,
            size
          )
        }
        context.globalAlpha = 1
        state.particles = state.particles.filter((particle) => particle.age < particle.life)
      }
      return moving
    }

    const tick = (now: number) => {
      raf = 0
      if (!visible || document.hidden) {
        last = 0
        return
      }
      // About 30 frames a second: the pixels are large, so more is wasted
      if (last && now - last < 32) {
        raf = requestAnimationFrame(tick)
        return
      }
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60
      last = now
      const moving = draw(dt)
      if (!motion.matches || moving) raf = requestAnimationFrame(tick)
    }
    const run = () => {
      if (!raf && visible && !document.hidden) raf = requestAnimationFrame(tick)
    }
    wake.current = run

    const resizer = new ResizeObserver(resize)
    resizer.observe(element)
    // A theme switch on the page changes the colours the canvas paints with
    const theme = new MutationObserver(resize)
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] })
    const viewer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (!visible) return
      // The first time it is seen, the bar fills from empty
      if (!started) {
        started = true
        const state = sim.current
        const list = live.current.items
        const now = performance.now()
        state.target = new Map(list.map((item) => [item.id, item.value]))
        state.from = new Map(list.map((item, index) => [item.id, now + 150 + index * STAGGER_MS]))
        for (const item of list) state.shown.set(item.id, motion.matches ? item.value : 0)
      }
      run()
    })
    viewer.observe(element)
    const onMotion = () => run()
    document.addEventListener("visibilitychange", run)
    motion.addEventListener("change", onMotion)

    return () => {
      alive.current = false
      cancelAnimationFrame(raf)
      resizer.disconnect()
      theme.disconnect()
      viewer.disconnect()
      document.removeEventListener("visibilitychange", run)
      motion.removeEventListener("change", onMotion)
    }
  }, [amount])

  // A change of selection or hover is drawn even when nothing else is moving
  useEffect(() => wake.current(), [hovered, selected, items])

  // While it works, the status line flickers through what it is reading
  useEffect(() => {
    if (!busy || !status.current) return
    const line = status.current
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const verb = busy === "scan" ? "Scanning" : "Clearing"
    let step = 0
    const write = () => {
      const path = scanPaths[step % scanPaths.length]
      // The tail of the path is still resolving
      const tail = Array.from({ length: 5 }, () => "abcdefghkmnprstuvxyz/._"[Math.floor(Math.random() * 23)]).join("")
      line.textContent = still ? `${verb}…` : `${verb} ${path}/${tail}`
      step += Math.random() < 0.3 ? 1 : 0
    }
    write()
    const timer = window.setInterval(write, 70)
    return () => window.clearInterval(timer)
  }, [busy, scanPaths])

  const rescan = async () => {
    if (busy) return
    const state = sim.current
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    setBusy("scan")
    setHovered(null)
    // Drain the bar, then sweep it while the fresh figures are fetched
    state.target.forEach((_, id) => state.target.set(id, 0))
    state.from.clear()
    state.sweeping = true
    wake.current()
    const began = performance.now()
    let next: readonly UsageItem[] = live.current.items
    try {
      if (onRescan) next = await onRescan()
    } catch {
      // Keep what was there
    }
    if (!still) await sleep(Math.max(0, SCAN_MS - (performance.now() - began)))
    if (!alive.current) return
    state.sweeping = false
    for (const id of Array.from(state.shown.keys()))
      if (!next.some((item) => item.id === id)) state.shown.delete(id)
    setItems(next)
    setDone([])
    setSelected((current) => (next.some((item) => item.id === current) ? current : null))
    fill(next)
    setBusy(null)
  }

  const act = (item: UsageItem) => {
    if (busy) return
    const state = sim.current
    const element = canvas.current
    const keep = clamp(item.keep ?? 0)
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    // Set the segment's pixels loose from where it is on the canvas
    if (element && !still) {
      const columns = Math.max(1, Math.floor((element.clientWidth - PAD * 2) / pixelSize))
      let used = 0
      for (const one of items) {
        const value = state.shown.get(one.id) ?? 0
        if (one.id === item.id) {
          const from = PAD + (used / capacity) * columns * pixelSize
          const span = (value / capacity) * columns * pixelSize
          for (let k = 0; k < 150; k++) {
            const depth = Math.pow(Math.random(), 0.6)
            state.particles.push({
              x: from + span * (keep + (1 - keep) * Math.random()),
              y: PAD + BAR_HEIGHT * depth,
              vx: (Math.random() - 0.3) * 70,
              vy: -20 - Math.random() * 90,
              age: -Math.random() * 0.35,
              life: 0.5 + Math.random() * 0.6,
              color: item.color,
            })
          }
        }
        used += value
      }
    }
    const next = items.map((one) => (one.id === item.id ? { ...one, value: one.value * keep } : one))
    state.target.set(item.id, item.value * keep)
    state.from.delete(item.id)
    setItems(next)
    setDone((current) => [...current, item.id])
    setBusy("action")
    onAction?.(item)
    wake.current()
    window.setTimeout(() => alive.current && setBusy(null), still ? 0 : 900)
  }

  /** Which segment is under a point of the canvas. */
  const segmentAt = (clientX: number) => {
    const element = canvas.current
    if (!element) return null
    const box = element.getBoundingClientRect()
    const share = ((clientX - box.left - PAD) / (box.width - PAD * 2)) * capacity
    let used = 0
    for (const item of items) {
      used += sim.current.shown.get(item.id) ?? 0
      if (share >= 0 && share < used) return item.id
    }
    return null
  }

  // The foot describes what is pointed at, or else what is selected
  const acting = items.find((item) => item.id === (hovered ?? selected)) ?? null

  return (
    <div ref={root} className={className ? `usage-meter ${className}` : "usage-meter"} style={style}>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div className="usage-meter__head">
        <p className="usage-meter__total">
          <span ref={total}>{firstTotal.current}</span>
          <small>
            of {capacity} {unit} used
          </small>
        </p>
        <button type="button" className="usage-meter__rescan" onClick={() => void rescan()} disabled={busy !== null}>
          <svg viewBox="0 0 16 16" aria-hidden data-spin={busy === "scan" ? "" : undefined}>
            <path d="M13.5 8a5.5 5.5 0 0 1-9.8 3.400M2.5 8a5.5 5.5 0 0 1 9.8-3.400M12.6 1.800v2.900H9.700M3.4 14.200v-2.900h2.9" />
          </svg>
          Rescan
        </button>
      </div>
      <p className="usage-meter__status" aria-live="polite">
        <span ref={status} />
      </p>
      <canvas
        ref={canvas}
        className="usage-meter__bar"
        role="img"
        aria-label={`${items.reduce((sum, item) => sum + item.value, 0).toFixed(1)} of ${capacity} ${unit} used`}
        onPointerMove={(event) => {
          if (event.pointerType === "mouse" && !busy) setHovered(segmentAt(event.clientX))
        }}
        onPointerLeave={() => setHovered(null)}
        onClick={(event) => {
          const id = segmentAt(event.clientX)
          if (id) setSelected(id)
        }}
      />
      <ul className="usage-meter__legend">
        {items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              aria-pressed={selected === item.id}
              data-dim={hovered && hovered !== item.id ? "" : undefined}
              style={{ "--um-hue": item.color } as CSSProperties}
              onClick={() => setSelected(item.id)}
              onPointerEnter={(event) => event.pointerType === "mouse" && !busy && setHovered(item.id)}
              onPointerLeave={() => setHovered(null)}
            >
              <i aria-hidden />
              <span>{item.label}</span>
              <span
                className="usage-meter__amount"
                ref={(node) => {
                  if (node) amounts.current.set(item.id, node)
                  else amounts.current.delete(item.id)
                }}
              >
                {firstText(item.id, item.value)}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="usage-meter__foot">
        {acting ? (
          <p key={acting.id} style={{ "--um-hue": acting.color } as CSSProperties}>
            <i aria-hidden />
            <span>
              <b>{acting.label}</b> {amount(acting.value)}
              {acting.note ? `. ${acting.note}` : ""}
            </span>
          </p>
        ) : (
          <p>
            <span>Pick a segment to see what it holds.</span>
          </p>
        )}
        {acting?.action && (
          <button
            type="button"
            className="usage-meter__action"
            disabled={busy !== null || done.includes(acting.id)}
            onClick={() => act(acting)}
          >
            {done.includes(acting.id) ? "Done" : acting.action}
          </button>
        )}
      </div>
    </div>
  )
}

// Sizes follow the box it is in. Override the --um-* variables to restyle it.
const css = `
.usage-meter,.usage-meter *{box-sizing:border-box}
.usage-meter{
  --um-surface:#16171b;--um-ink:#f4f5f7;--um-muted:#8b909b;--um-edge:rgba(255,255,255,.09);--um-radius:16px;--um-dot:rgba(255,255,255,.1);
  container-type:inline-size;width:100%;max-width:780px;color:var(--um-ink);background:var(--um-surface);
  border:1px solid var(--um-edge);border-radius:var(--um-radius);overflow:hidden;
  font:400 15px/1.4 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;text-align:left;
}
.usage-meter button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}
.usage-meter button:disabled{cursor:default}
.usage-meter :focus-visible{outline:2px solid var(--um-ink);outline-offset:2px}
.usage-meter__head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:24px 28px 0}
.usage-meter__total{margin:0;display:flex;flex-wrap:wrap;align-items:baseline;gap:0 8px;font-size:26px;font-weight:600;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.usage-meter__total small{font-size:15px;font-weight:400;letter-spacing:0;color:var(--um-muted)}
.usage-meter__rescan{
  display:inline-flex;align-items:center;gap:8px;height:32px;padding:0 10px!important;margin:-2px -10px 0 0;border-radius:8px;color:var(--um-muted)!important;
  transition:color .15s ease-out,background-color .15s ease-out,transform .15s cubic-bezier(.23,1,.32,1);
}
.usage-meter__rescan:active:not(:disabled){transform:scale(.97)}
.usage-meter__rescan svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
.usage-meter__rescan svg[data-spin]{animation:usage-meter-spin .9s linear infinite}
@keyframes usage-meter-spin{to{transform:rotate(360deg)}}
.usage-meter__status{
  margin:6px 28px 0;height:20px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--um-muted);
  font:400 12px/20px ui-monospace,SFMono-Regular,Menlo,monospace;font-variant-numeric:tabular-nums;
}
/* The canvas is wider than the bar it draws, to leave room for the glow */
.usage-meter__bar{display:block;width:calc(100% - 24px);height:140px;margin:-2px 12px 0;cursor:pointer;touch-action:pan-y}
.usage-meter__legend{list-style:none;margin:0;padding:0 18px 14px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0 12px}
.usage-meter__legend button{
  width:100%;display:flex;align-items:center;gap:10px;min-height:36px;padding:0 10px;border-radius:8px;text-align:left;
  transition:opacity .15s ease-out,background-color .15s ease-out;
}
.usage-meter__legend button[data-dim]{opacity:.45}
.usage-meter__legend button[aria-pressed=true]{background:var(--um-edge)}
.usage-meter__legend span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500}
.usage-meter__legend .usage-meter__amount{margin-left:auto;flex-shrink:0;font-weight:400;color:var(--um-muted);font-variant-numeric:tabular-nums}
/* A swatch of the item's own dither */
.usage-meter i{
  flex-shrink:0;width:14px;height:14px;border-radius:3px;border:1px solid var(--um-hue);
  background:
    linear-gradient(color-mix(in srgb,var(--um-hue) 22%,transparent),color-mix(in srgb,var(--um-hue) 22%,transparent)),
    conic-gradient(from 90deg at 2px 2px,transparent 25%,var(--um-hue) 0) 0 0/4px 4px;
}
.usage-meter__foot{
  display:flex;align-items:center;justify-content:space-between;gap:12px 16px;min-height:68px;padding:14px 28px;border-top:1px solid var(--um-edge);
}
.usage-meter__foot p{margin:0;display:flex;align-items:flex-start;gap:10px;min-width:0;color:var(--um-muted);animation:usage-meter-in .2s ease-out both}
.usage-meter__foot p i{margin-top:3px}
.usage-meter__foot b{font-weight:500;color:var(--um-ink)}
.usage-meter__foot span{font-variant-numeric:tabular-nums}
@keyframes usage-meter-in{from{opacity:0;transform:translateY(3px)}}
.usage-meter__action{
  flex-shrink:0;height:36px;padding:0 14px!important;border-radius:9px;background:var(--um-edge)!important;font-weight:500!important;white-space:nowrap;
  transition:background-color .15s ease-out,opacity .15s ease-out,transform .15s cubic-bezier(.23,1,.32,1);
}
.usage-meter__action:active:not(:disabled){transform:scale(.97)}
.usage-meter__action:disabled{opacity:.5}
@media (hover:hover) and (pointer:fine){
  .usage-meter__rescan:hover:not(:disabled){color:var(--um-ink)!important;background:var(--um-edge)}
  .usage-meter__legend button:hover{background:var(--um-edge)}
  .usage-meter__action:hover:not(:disabled){background:color-mix(in srgb,var(--um-ink) 16%,transparent)!important}
}
@container (max-width:560px){
  .usage-meter__head{padding:20px 20px 0}
  .usage-meter__status{margin-left:20px;margin-right:20px}
  .usage-meter__bar{width:calc(100% - 8px);margin-left:4px;margin-right:4px}
  .usage-meter__legend{grid-template-columns:repeat(2,minmax(0,1fr));padding:0 10px 12px}
  .usage-meter__foot{padding:14px 20px;flex-wrap:wrap}
}
/* A phone: still two columns, set tighter, under a shorter bar, so the card is not a tower */
@container (max-width:400px){
  .usage-meter__head{padding:16px 16px 0}
  .usage-meter__total{font-size:22px}
  .usage-meter__status{margin:4px 16px 0}
  .usage-meter__bar{height:112px}
  .usage-meter__legend{gap:0 2px;padding:0 6px 8px;font-size:13px}
  .usage-meter__legend button{gap:6px;min-height:32px;padding:0 4px}
  .usage-meter__legend .usage-meter__amount{font-size:12px}
  .usage-meter__foot{min-height:0;padding:12px 16px;font-size:14px}
}
@container (max-width:270px){
  .usage-meter__legend{grid-template-columns:minmax(0,1fr)}
}
@media (prefers-reduced-motion:reduce){
  .usage-meter__rescan,.usage-meter__legend button,.usage-meter__action{transition:none}
  .usage-meter__rescan svg[data-spin],.usage-meter__foot p{animation:none}
}
`
