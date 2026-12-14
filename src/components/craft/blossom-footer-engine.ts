// blossom-footer-engine.ts
// The canvas behind BlossomFooter: cherry trees grown from a seed and drawn as
// pixel art, whose canopies sway in a wind that comes in gusts and carries
// their petals off, to settle on the grass. No dependencies, no image files.

export type BlossomLayout = "grove" | "hill" | "bough"
export type BlossomPalette = "day" | "dusk" | "night" | "ink"
/** How the bough enters: off a sliver of trunk, alone from the edge, or hanging from the top corner. */
export type BlossomBough = "trunk" | "limb" | "weeping"
/**
 * How a tree carries its blossom: `spreading` is a wide crown of flat, ragged
 * patches in four pinks on long dark limbs; `round` is a ball of shaded clumps.
 */
export type BlossomCrown = "spreading" | "round"
export type BlossomWind = "still" | "calm" | "breezy" | "gusty"

export type BlossomSceneOptions = {
  /** A row of trees, one large tree on a hill, or a bough reaching in from a trunk at the side. */
  layout?: BlossomLayout
  /** The kind of tree, in a grove or on the hill. */
  crown?: BlossomCrown
  /** The shape of the bough, when the layout is one. */
  bough?: BlossomBough
  /**
   * How much is in flower: 0.25 is a branch in bud, 1 is full bloom, 2 is
   * heavy with it. On a bough it sets how many flowers and how large their
   * clusters; on a tree, how full the canopy is.
   */
  bloom?: number
  /** `ink` draws everything in the canvas's own text colour, dithered. */
  palette?: BlossomPalette
  /** `still` is no wind at all: the petals fall straight down. */
  wind?: BlossomWind
  /** Which way the wind blows; the bough's trunk stands on the side it comes from. */
  direction?: "left" | "right"
  /** How many trees in a grove, 1 to 5. */
  trees?: number
  /**
   * Where each tree stands across the footer, 0 (left) to 1 (right), in
   * order. Leave one out and it keeps its own place (see `blossomPositions`).
   */
  positions?: readonly number[]
  /** How freely the petals fall: 0 for none, 1 as drawn, up to 3. */
  petals?: number
  /** Screen pixels per drawn pixel, 2 to 6. */
  pixelSize?: number
  /** A different number grows different trees. */
  seed?: number
}

export type BlossomSceneInstance = {
  setOptions: (options: Partial<BlossomSceneOptions>) => void
  destroy: () => void
}

type Resolved = Required<Omit<BlossomSceneOptions, "positions">> & Pick<BlossomSceneOptions, "positions">
const resolve = (options: BlossomSceneOptions): Resolved => ({
  layout: "grove",
  crown: "spreading",
  bough: "trunk",
  bloom: 1,
  palette: "day",
  wind: "breezy",
  direction: "right",
  trees: 3,
  petals: 1,
  pixelSize: 3,
  seed: 7,
  ...options,
})

type Rgb = [number, number, number]
/** A colour, and how much of it is laid down: below 1 it is dithered. */
type Tone = { c: Rgb; d: number }

const hex = (value: string): Rgb => [
  parseInt(value.slice(1, 3), 16),
  parseInt(value.slice(3, 5), 16),
  parseInt(value.slice(5, 7), 16),
]
const solid = (value: string): Tone => ({ c: hex(value), d: 1 })

type Colours = {
  /** The sky from top to bottom, or none to let the footer's own background show. */
  sky: Tone[] | null
  stars: Tone | null
  far: Tone
  /** Blade tips, grass, shade. */
  grass: [Tone, Tone, Tone]
  /** Lit edge of the bark, its body, its underside. */
  bark: [Tone, Tone, Tone]
  /** Shade, body, light, highlight. */
  blossom: [Tone, Tone, Tone, Tone]
  petal: Tone[]
  /** A spreading crown's patches, darkest to palest: flat colour, no shading. */
  patch: [Tone, Tone, Tone, Tone]
  /** Small flowers in the grass. */
  speck: Tone[]
  streak: Tone
}

const COLOURS: Record<Exclude<BlossomPalette, "ink">, Colours> = {
  day: {
    sky: null,
    stars: null,
    far: solid("#cfe6c4"),
    grass: [solid("#a7dd73"), solid("#6dbb58"), solid("#448f4d")],
    bark: [solid("#94664f"), solid("#5c3a30"), solid("#3a2321")],
    blossom: [solid("#cf5f8b"), solid("#f191b4"), solid("#ffc3d8"), solid("#fff1f6")],
    petal: [solid("#ffd3e2"), solid("#f7a3c1"), solid("#fff1f6")],
    patch: [solid("#d9849d"), solid("#eba6b8"), solid("#f6c8d2"), solid("#fce4e9")],
    speck: [solid("#ffd84a"), solid("#ff9f43"), solid("#ffffff")],
    streak: solid("#ffffff"),
  },
  dusk: {
    sky: [solid("#4b3470"), solid("#8a4c84"), solid("#d9788a"), solid("#f3a488")],
    stars: null,
    far: solid("#7b4f7c"),
    grass: [solid("#7f9a5a"), solid("#4d6f4c"), solid("#2f4a45")],
    bark: [solid("#7b4a43"), solid("#482a38"), solid("#2c1a2a")],
    blossom: [solid("#b24a7c"), solid("#e77fa6"), solid("#ffb4c6"), solid("#ffe3d6")],
    petal: [solid("#ffc4d2"), solid("#ee8fb0"), solid("#ffe3d6")],
    patch: [solid("#b9577f"), solid("#dc7f9f"), solid("#f4a9b9"), solid("#ffd6cb")],
    speck: [solid("#ffcf6e"), solid("#ff9a6b")],
    streak: solid("#ffe3d6"),
  },
  night: {
    sky: [solid("#10153a"), solid("#191d4c"), solid("#23265e"), solid("#2c2d6b")],
    stars: solid("#e8ecff"),
    far: solid("#232758"),
    grass: [solid("#3f6b63"), solid("#27494f"), solid("#182f40")],
    bark: [solid("#5a4163"), solid("#30244a"), solid("#1c1532")],
    blossom: [solid("#7d4f9c"), solid("#b784cf"), solid("#e3b8ee"), solid("#fbeaff")],
    petal: [solid("#efd0f7"), solid("#c698dc"), solid("#fbeaff")],
    patch: [solid("#6f4a96"), solid("#9d74c2"), solid("#cba6e3"), solid("#f1dcfa")],
    speck: [solid("#d7dcff")],
    streak: solid("#c9cffc"),
  },
}

/** Everything in one colour, told apart by how densely it is dithered. */
const inked = (c: Rgb): Colours => ({
  sky: null,
  stars: null,
  far: { c, d: 0.1 },
  grass: [{ c, d: 0.85 }, { c, d: 0.4 }, { c, d: 0.62 }],
  bark: [{ c, d: 0.45 }, { c, d: 1 }, { c, d: 1 }],
  blossom: [{ c, d: 0.8 }, { c, d: 0.5 }, { c, d: 0.24 }, { c, d: 0.07 }],
  petal: [{ c, d: 1 }],
  patch: [{ c, d: 0.86 }, { c, d: 0.58 }, { c, d: 0.3 }, { c, d: 0.1 }],
  speck: [{ c, d: 1 }],
  streak: { c, d: 1 },
})

const WIND: Record<BlossomWind, { speed: number; shed: number }> = {
  still: { speed: 0, shed: 5 },
  calm: { speed: 4, shed: 3 },
  breezy: { speed: 12, shed: 8 },
  gusty: { speed: 23, shed: 15 },
}

// 4x4 Bayer matrix: the pixels are large, so a finer one would not read
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
const threshold = (x: number, y: number) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16

const TAU = Math.PI * 2
const FRAME_MS = 32
const MAX_PETALS = 420
const MAX_SETTLED = 260

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value))
const layer = (width: number, height: number) =>
  Object.assign(document.createElement("canvas"), { width, height })

/** A small seeded generator, so the same seed grows the same trees. */
function seeded(seed: number) {
  let state = (seed * 2654435761) >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Where the hill stands, and so its tree: to the right, clear of the words. */
const HILL = 0.74

/**
 * Where the trees stand when `positions` does not say, 0 to 1 each: spread
 * across a grove with a little give, or the hill's tree and then the smaller
 * ones. A bough has none.
 */
export function blossomPositions(layout: BlossomLayout = "grove", trees = 3, seed = 7): number[] {
  const count = clamp(Math.round(trees), 1, 5)
  if (layout === "bough") return []
  if (layout === "hill")
    return Array.from({ length: count }, (_, k) => (k === 0 ? HILL : 0.4 - ((k - 1) * 0.3) / Math.max(1, count - 1)))
  const give = seeded(seed + 101)
  return Array.from({ length: count }, (_, k) => (k + 0.5) / count + ((give() - 0.5) * 0.3) / count)
}

/** Any CSS colour to its channels, by letting a canvas resolve it. */
function toRgb(color: string): Rgb {
  const context = layer(1, 1).getContext("2d", { willReadFrequently: true })
  if (!context) return [0, 0, 0]
  context.fillStyle = color
  context.fillRect(0, 0, 1, 1)
  const data = context.getImageData(0, 0, 1, 1).data
  return [data[0], data[1], data[2]]
}

/** A pixel buffer that lays tones down, dithering the thin ones. */
function sheet(width: number, height: number) {
  const canvas = layer(width, height)
  const context = canvas.getContext("2d")!
  const image = context.createImageData(width, height)
  const data = image.data
  return {
    canvas,
    put(x: number, y: number, tone: Tone, ditherX = x, ditherY = y) {
      if (x < 0 || y < 0 || x >= width || y >= height) return
      if (tone.d < 1 && tone.d <= threshold(ditherX, ditherY)) return
      const i = (y * width + x) * 4
      data[i] = tone.c[0]
      data[i + 1] = tone.c[1]
      data[i + 2] = tone.c[2]
      data[i + 3] = 255
    },
    done() {
      context.putImageData(image, 0, 0)
      return canvas
    },
  }
}

type Clump = {
  x: number
  y: number
  r: number
  sprite: HTMLCanvasElement
  phase: number
  /** How far up its tree it is, 0 to 1: the top sways further. */
  lift: number
  /** Drawn behind the wood, so the limbs show through the crown. */
  back?: boolean
  /** Lower numbers are drawn first. */
  order?: number
}
type Petal = { x: number; y: number; vx: number; vy: number; phase: number; tone: number }
type Settled = { x: number; y: number; age: number; life: number; tone: number }
type Streak = { x: number; y: number; length: number; age: number; life: number }
type Tuft = { x: number; height: number; tone: number }

/**
 * Draw the blossom scene on `canvas`. The pointer over `target` (usually the
 * element the canvas fills) pushes the air, and the petals with it.
 */
export function createBlossomScene(
  canvas: HTMLCanvasElement,
  target: HTMLElement,
  initial: BlossomSceneOptions
): BlossomSceneInstance {
  const found = canvas.getContext("2d")
  if (!found) return { setOptions() {}, destroy() {} }
  const screen: CanvasRenderingContext2D = found
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)")

  let options = resolve(initial)
  let closed = false
  let visible = true
  let raf = 0
  let last = 0
  let clock = 0
  let width = 0
  let height = 0
  let colours = COLOURS.day
  let backdrop: HTMLCanvasElement | null = null
  let trunks: HTMLCanvasElement | null = null
  let ground: number[] = []
  let clumps: Clump[] = []
  /** The part of the crown behind the wood. */
  let behind: Clump[] = []
  let tufts: Tuft[] = []
  let petals: Petal[] = []
  let settled: Settled[] = []
  let streaks: Streak[] = []
  let chance = seeded(1)
  /** The text colour the ink palette was last drawn in. */
  let inkSeen = ""
  let frames = 0
  /** What the pointer last did to the air, fading out. */
  const push = { x: 0, y: 0, vx: 0, left: 0, seenX: 0, seenAt: 0 }

  const style = (tone: Tone) => `rgb(${tone.c[0]},${tone.c[1]},${tone.c[2]})`
  const sign = () => (options.direction === "left" ? -1 : 1)

  /** The wind now, in drawn pixels a second: steady, with slow gusts through it. */
  const windAt = (time: number) => {
    const { speed } = WIND[options.wind]
    if (!speed) return 0
    const gust = 0.62 * Math.sin(time * 0.47) + 0.38 * Math.sin(time * 1.31 + 1.7)
    const burst = options.wind === "gusty" ? Math.pow(Math.max(0, Math.sin(time * 0.23 + 0.6)), 6) * 1.4 : 0
    return sign() * speed * (1 + 0.55 * gust + burst)
  }

  function build() {
    if (closed) return
    const box = canvas.getBoundingClientRect()
    if (box.width < 2 || box.height < 2) return
    const pixel = clamp(options.pixelSize, 2, 6)
    width = Math.ceil(box.width / pixel)
    height = Math.ceil(box.height / pixel)
    canvas.width = width
    canvas.height = height
    chance = seeded(options.seed)
    inkSeen = getComputedStyle(canvas).color
    colours = options.palette === "ink" ? inked(toRgb(inkSeen)) : COLOURS[options.palette]
    const bough = options.layout === "bough"
    // The trees keep one size however tall the canvas is
    const unit = Math.min(height, 96)

    ground = Array.from({ length: width }, (_, x) => {
      if (bough) return height + 2
      const u = x / width
      const roll = Math.sin(u * Math.PI * 1.3 + 0.6) * unit * 0.035 + Math.sin(u * 9 + 2) * 1.2
      if (options.layout === "grove") return Math.round(height - unit * 0.17 - roll)
      // One hill, under its tree
      const peak = clamp(options.positions?.[0] ?? HILL)
      const rise = Math.exp(-Math.pow((u - peak) / 0.2, 2)) * unit * 0.3
      return Math.round(height - unit * 0.13 - rise - roll * 0.6)
    })

    const places = blossomPositions(options.layout, options.trees, options.seed).map((own, k) =>
      clamp(options.positions?.[k] ?? own, 0.02, 0.98)
    )
    const spreading = !bough && options.crown === "spreading"

    // Sky, far hills and grass, drawn once
    const back = sheet(width, height)
    if (colours.sky) {
      const stops = colours.sky
      for (let y = 0; y < height; y++) {
        const at = (y / height) * (stops.length - 1)
        const from = Math.min(stops.length - 2, Math.floor(at))
        // Each band gives way to the next through a dither, not a line
        for (let x = 0; x < width; x++)
          back.put(x, y, stops[at - from > threshold(x, y) ? from + 1 : from])
      }
    }
    if (colours.stars)
      for (let k = 0; k < width * 0.5; k++)
        back.put(Math.floor(chance() * width), Math.floor(chance() * height * 0.62), colours.stars)
    if (!bough)
      for (let x = 0; x < width; x++) {
        const ridge = ground[x] - unit * 0.07 - Math.sin(x * 0.045 + 1) * unit * 0.05 - Math.sin(x * 0.11) * 2
        for (let y = Math.round(ridge); y < ground[x]; y++) back.put(x, y, colours.far)
        for (let y = ground[x]; y < height; y++) {
          const depth = y - ground[x]
          const shade = depth / (height - ground[x] + 1) + (threshold(x, y) - 0.5) * 0.7
          back.put(x, y, depth === 0 ? colours.grass[0] : shade > 0.55 ? colours.grass[2] : colours.grass[1])
        }
      }
    if (!bough) {
      // Small flowers in the grass, and under each tree the petals it has already dropped
      for (let k = 0; k < width * 0.22; k++) {
        const x = Math.floor(chance() * width)
        back.put(x, ground[x] + (chance() < 0.6 ? 0 : 1 + Math.floor(chance() * 3)), colours.speck[Math.floor(chance() * colours.speck.length)])
      }
      for (const place of places) {
        const foot = width * place
        const reach = unit * (spreading ? 0.34 : 0.2)
        for (let x = Math.round(foot - reach); x <= foot + reach; x++) {
          if (x < 0 || x >= width) continue
          const near = 1 - Math.abs(x - foot) / reach
          for (let row = 0; row < 3; row++)
            if (chance() < near * (row === 0 ? 0.9 : 0.5 - row * 0.12))
              back.put(x, ground[x] + row, colours.patch[1 + Math.floor(chance() * 3)], x + row, row)
        }
      }
    }
    backdrop = back.done()

    // Trunks and branches, then a canopy clump at every branch end
    const wood = new Uint8Array(width * height)
    clumps = []
    // Wood is marked 1 when thin, 2 when thick with its grain running up, 3 with it running along
    const stroke = (x0: number, y0: number, x1: number, y1: number, thick: number, end = thick) => {
      const mark = thick >= 5 ? (Math.abs(x1 - x0) > Math.abs(y1 - y0) ? 3 : 2) : 1
      const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)))
      for (let s = 0; s <= steps; s++) {
        const cx = x0 + ((x1 - x0) * s) / steps
        const cy = y0 + ((y1 - y0) * s) / steps
        const half = (thick + ((end - thick) * s) / steps) / 2
        for (let y = Math.floor(cy - half); y <= Math.ceil(cy + half); y++)
          for (let x = Math.floor(cx - half); x <= Math.ceil(cx + half); x++)
            if (x >= 0 && y >= 0 && x < width && y < height && Math.hypot(x - cx, y - cy) <= half + 0.3)
              wood[y * width + x] = Math.max(wood[y * width + x], mark)
      }
    }
    const clump = (x: number, y: number, r: number, lift: number) => {
      const size = Math.ceil(r * 2 + 4)
      const sprite = sheet(size, size)
      const centre = size / 2
      const wobble = chance() * TAU
      for (let py = 0; py < size; py++)
        for (let px = 0; px < size; px++) {
          const dx = px + 0.5 - centre
          const dy = py + 0.5 - centre
          const angle = Math.atan2(dy, dx)
          // A lumpy edge, so the canopy reads as blossom and not as discs
          const edge = r * (0.86 + 0.14 * Math.sin(angle * 5 + wobble) + 0.08 * Math.sin(angle * 9 - wobble))
          const distance = Math.hypot(dx, dy)
          if (distance > edge) continue
          if (distance > edge - 1.2 && chance() < 0.3) continue
          // Lit from the upper left
          const lit = (-dx * 0.6 - dy * 0.8) / r + (threshold(px, py) - 0.5) * 0.55 + (chance() - 0.5) * 0.2
          const tone = lit > 0.62 ? 3 : lit > 0.2 ? 2 : lit > -0.32 ? 1 : 0
          // Here and there the dark heart of a single flower
          sprite.put(px, py, colours.blossom[distance < edge - 2 && chance() < 0.035 ? 0 : tone])
        }
      clumps.push({
        x: Math.round(x - centre),
        y: Math.round(y - centre),
        r,
        sprite: sprite.done(),
        phase: chance() * TAU,
        lift: clamp(lift),
      })
    }
    // Single flowers, five petals round a dark heart, in two sizes; and buds
    const blooms = [
      ["  l  ", " lhl ", "lhdhl", " lhl ", "  l  "],
      [" l ", "ldl", " l "],
      ["m", "d"],
    ].map((rows) => {
      const sprite = sheet(rows[0].length, rows.length)
      const tones: Record<string, Tone> = { d: colours.blossom[0], m: colours.blossom[1], l: colours.blossom[2], h: colours.blossom[3] }
      rows.forEach((row, py) => row.split("").forEach((mark, px) => mark !== " " && sprite.put(px, py, tones[mark])))
      return sprite.done()
    })
    const volume = clamp(options.bloom, 0.1, 2)
    const flower = (x: number, y: number, lift: number) => {
      // A branch only coming into flower is mostly buds; a heavy one mostly open
      const pick = chance() * (0.45 + 0.55 * Math.min(1.4, volume))
      const sprite = blooms[pick > 0.72 ? 0 : pick > 0.26 ? 1 : 2]
      clumps.push({
        x: Math.round(x - sprite.width / 2),
        y: Math.round(y - sprite.height / 2),
        r: 0.5,
        sprite,
        phase: chance() * TAU,
        lift: clamp(lift),
      })
    }
    const grow = (
      x: number,
      y: number,
      angle: number,
      length: number,
      thick: number,
      depth: number,
      bloom: number,
      top: number,
      bottom: number
    ) => {
      const x1 = x + Math.cos(angle) * length
      const y1 = y + Math.sin(angle) * length
      stroke(x, y, x1, y1, thick)
      const lift = (at: number) => (bottom - at) / Math.max(1, bottom - top)
      if (depth <= 2) clump(x1, y1, bloom * (0.75 + chance() * 0.5), lift(y1))
      if (depth <= 1) clump((x + x1) / 2, (y + y1) / 2, bloom * (0.55 + chance() * 0.3), lift((y + y1) / 2))
      if (depth === 0) return
      const count = depth >= 3 ? 2 : 2 + (chance() > 0.45 ? 1 : 0)
      const spread = 0.62 + chance() * 0.22
      for (let k = 0; k < count; k++)
        grow(
          x1,
          y1,
          angle + spread * (k - (count - 1) / 2) + (chance() - 0.5) * 0.34,
          length * (0.66 + chance() * 0.14),
          Math.max(1, thick * 0.66),
          depth - 1,
          bloom,
          top,
          bottom
        )
    }
    /** One flat, ragged patch of blossom: rows two pixels deep, each a little off the last. */
    const patch = (x: number, y: number, rx: number, ry: number, tone: number, lift: number, back: boolean) => {
      const w = Math.ceil(rx * 2 + 8)
      const h = Math.max(2, Math.ceil(ry * 2))
      const sprite = sheet(w, h)
      for (let row = 0; row < h; row += 2) {
        const v = ry > 1 ? (row + 1 - h / 2) / (h / 2) : 0
        const half = rx * Math.sqrt(Math.max(0.08, 1 - v * v)) * (0.7 + chance() * 0.5)
        const shift = (chance() - 0.5) * rx * 0.5
        const from = Math.round(w / 2 + shift - half)
        const to = Math.round(w / 2 + shift + half)
        for (let px = from; px < to; px++) {
          sprite.put(px, row, colours.patch[tone], px + Math.round(x), row + Math.round(y))
          sprite.put(px, row + 1, colours.patch[tone], px + Math.round(x), row + 1 + Math.round(y))
        }
        // A chip or two come away from the edge
        if (chance() < 0.35) {
          const loose = chance() < 0.5 ? from - 3 : to + 1
          sprite.put(loose, row, colours.patch[tone])
          sprite.put(loose + 1, row, colours.patch[tone])
        }
      }
      const one: Clump = {
        x: Math.round(x - w / 2),
        y: Math.round(y - h / 2),
        r: rx,
        sprite: sprite.done(),
        phase: chance() * TAU,
        lift: clamp(lift),
        back,
        order: tone,
      }
      clumps.push(one)
    }
    /** A tree with a wide crown: a dark trunk that forks into long limbs, each hung with patches. */
    const spread = (x: number, scale: number) => {
      const foot = ground[clamp(Math.round(x), 0, width - 1)] + 1
      const tall = unit * 0.8 * scale
      const lift = (y: number) => (foot - y) / tall
      const size = () => tall * 0.074 * (0.8 + chance() * 0.5) * (0.7 + 0.3 * volume)
      // Dark behind and below, paler above and to the left, where the light is
      const cluster = (px: number, py: number) => {
        const s = size()
        if (volume < 0.45 && chance() < 0.5) return
        patch(px + s * 0.3, py + s * 0.34, s * 1.05, s * 0.6, 0, lift(py), true)
        patch(px, py, s * 1.1, s * 0.62, 1, lift(py), chance() < 0.8)
        if (chance() < 0.78) patch(px - s * 0.34, py - s * 0.32, s * 0.8, s * 0.42, 2, lift(py), false)
        if (chance() < 0.5) patch(px - s * 0.55, py - s * 0.58, s * 0.5, s * 0.26, 3, lift(py), false)
      }
      // The trunk leans a little, flares at the foot and forks low
      const lean = (chance() - 0.5) * tall * 0.1
      const fork: [number, number] = [x + lean, foot - tall * 0.36]
      stroke(x - tall * 0.055, foot + 1, x - tall * 0.01, foot - tall * 0.09, tall * 0.035, tall * 0.05)
      stroke(x + tall * 0.06, foot + 1, x + tall * 0.01, foot - tall * 0.08, tall * 0.03, tall * 0.05)
      stroke(x, foot, x + lean * 0.3, foot - tall * 0.18, tall * 0.085, tall * 0.07)
      stroke(x + lean * 0.3, foot - tall * 0.18, fork[0], fork[1], tall * 0.07, tall * 0.06)
      // Five limbs fan from the fork: the outer ones run out level, the inner ones climb
      const limbs = [-1.28, -0.72, -0.16, 0.42, 1.02]
      limbs.forEach((turn, index) => {
        let angle = -Math.PI / 2 + turn + (chance() - 0.5) * 0.2
        let px = fork[0]
        let py = fork[1]
        let thick = tall * (index === 2 ? 0.05 : 0.042)
        const length = tall * (0.42 + Math.abs(turn) * 0.16 + chance() * 0.06)
        const parts = 4
        for (let part = 0; part < parts; part++) {
          // Each limb bends back towards the sky as it goes, with a kink at every joint
          angle += -Math.sign(turn) * 0.1 + (chance() - 0.5) * 0.42
          const nx = px + (Math.cos(angle) * length) / parts
          const ny = py + (Math.sin(angle) * length) / parts
          const next = Math.max(1, thick * 0.66)
          stroke(px, py, nx, ny, thick, next)
          if (part >= 1) {
            cluster(nx, ny)
            // A side shoot, with its own patches at the end
            const off = angle + (chance() < 0.5 ? -1 : 1) * (0.7 + chance() * 0.5)
            const reach = tall * (0.12 + chance() * 0.08)
            const tx = nx + Math.cos(off) * reach
            const ty = ny + Math.sin(off) * reach * 0.8
            stroke(nx, ny, tx, ty, 1)
            cluster(tx, ty)
          }
          px = nx
          py = ny
          thick = next
        }
      })
      // The heart of the crown, and loose chips around its edge
      const heart: [number, number] = [fork[0], fork[1] - tall * 0.3]
      for (let k = 0; k < Math.round(6 * volume); k++)
        cluster(heart[0] + (chance() - 0.5) * tall * 0.9, heart[1] + (chance() - 0.5) * tall * 0.36)
      for (let k = 0; k < 16; k++) {
        const around = chance() * TAU
        const far = 0.5 + chance() * 0.14
        const cx = heart[0] + Math.cos(around) * tall * far * 1.05
        const cy = heart[1] + Math.sin(around) * tall * far * 0.6
        if (cy > foot - tall * 0.12) continue
        patch(cx, cy, 1 + chance() * 1.6, 1, 1 + Math.floor(chance() * 3), lift(cy), false)
      }
    }
    const tree = (x: number, scale: number) => {
      if (spreading) return spread(x, scale)
      const foot = ground[clamp(Math.round(x), 0, width - 1)] + 1
      const tall = unit * 0.3 * scale
      grow(x, foot, -Math.PI / 2 + (chance() - 0.5) * 0.24, tall, 1.6 + 2 * scale, 3, unit * 0.082 * scale * (0.7 + 0.3 * volume), foot - tall * 2.6, foot)
    }
    const knots: [number, number][] = []
    if (bough) {
      // The bough comes in from the side the wind comes from
      const fromRight = options.direction === "left"
      const out = fromRight ? -1 : 1
      const edge = fromRight ? width - 1 : 0
      const outward = fromRight ? Math.PI : 0
      const reach = Math.min(width * 0.46, unit * 2.2)
      const lift = (x: number) => Math.abs(x - edge) / reach
      /** A thin shoot in flower: single blooms along it, a small cluster at its tip, smaller shoots off it. */
      const spray = (x: number, y: number, angle: number, length: number, thick: number, depth: number) => {
        const bend = angle + (chance() - 0.5) * 0.5
        const mx = x + Math.cos(angle) * length * 0.5
        const my = y + Math.sin(angle) * length * 0.5
        const x1 = mx + Math.cos(bend) * length * 0.5
        const y1 = my + Math.sin(bend) * length * 0.5
        stroke(x, y, mx, my, thick, Math.max(1, thick * 0.8))
        stroke(mx, my, x1, y1, Math.max(1, thick * 0.8), Math.max(1, thick * 0.55))
        for (let along = 0.15; along < 1; along += 2.6 / Math.sqrt(volume) / Math.max(6, length)) {
          if (chance() > Math.min(0.95, 0.6 * volume)) continue
          const px = along < 0.5 ? x + (mx - x) * along * 2 : mx + (x1 - mx) * (along - 0.5) * 2
          const py = along < 0.5 ? y + (my - y) * along * 2 : my + (y1 - my) * (along - 0.5) * 2
          flower(px + (chance() - 0.5) * 5, py + (chance() - 0.5) * 5, lift(px))
        }
        // In heavy bloom the shoots carry clusters along their length too
        if (volume > 1 && chance() < (volume - 1) * 0.8) clump(mx, my, unit * (0.03 + chance() * 0.03) * volume * 0.8, lift(mx))
        if (depth === 0) {
          // In bud the tip has no cluster yet, only a flower or two
          if (volume >= 0.45) clump(x1, y1, unit * (0.038 + chance() * 0.028) * (0.55 + 0.45 * volume), lift(x1))
          for (let k = 0; k < Math.max(1, Math.round(3 * volume)); k++)
            flower(x1 + (chance() - 0.5) * unit * 0.13, y1 + (chance() - 0.5) * unit * 0.13, lift(x1))
          return
        }
        const count = 2 + (chance() > 0.5 ? 1 : 0)
        for (let k = 0; k < count; k++)
          spray(x1, y1, bend + 0.62 * (k - (count - 1) / 2) + (chance() - 0.5) * 0.4, length * (0.6 + chance() * 0.18), thick * 0.6, depth - 1)
        // And one leaves it part way along
        spray(mx, my, angle + (chance() > 0.5 ? 1 : -1) * (0.7 + chance() * 0.4), length * 0.5, Math.max(1, thick * 0.5), depth - 1)
      }
      const at = (along: number, down: number): [number, number] => [edge + out * reach * along, unit * down]

      if (options.bough === "weeping") {
        // From the top corner, a limb leans out and its shoots hang, strung with flowers
        const points = [at(-0.02, -0.02), at(0.22, 0.1), at(0.5, 0.15), at(0.78, 0.13)]
        const girths = [0.13, 0.085, 0.05, 0.022].map((share) => unit * share)
        for (let k = 1; k < points.length; k++)
          stroke(points[k - 1][0], points[k - 1][1], points[k][0], points[k][1], girths[k - 1], girths[k])
        knots.push(at(0.14, 0.055))
        for (let along = 0.16; along <= 1; along += 0.075) {
          const k = Math.min(points.length - 2, Math.floor(along * (points.length - 1)))
          const t = along * (points.length - 1) - k
          const x = points[k][0] + (points[k + 1][0] - points[k][0]) * t
          const y = points[k][1] + (points[k + 1][1] - points[k][1]) * t
          // Each hangs a little outward, and the outer ones are longer
          const length = unit * (0.22 + chance() * 0.42) * (0.6 + along * 0.5)
          const steps = Math.ceil(length / 5)
          let hx = x
          let hy = y
          for (let step = 0; step < steps; step++) {
            const nx = hx + out * (0.5 + chance() * 1.1)
            const ny = hy + 5
            stroke(hx, hy, nx, ny, 1)
            if (chance() < 0.85 * Math.min(1.1, volume)) flower(nx + (chance() - 0.5) * 4, ny + (chance() - 0.5) * 3, 0.35 + (0.65 * (step + 1)) / steps)
            if (chance() < 0.3 * volume) clump(nx, ny, unit * (0.026 + chance() * 0.02), 0.35 + (0.65 * (step + 1)) / steps)
            hx = nx
            hy = ny
          }
          clump(hx, hy, unit * (0.03 + chance() * 0.02), 1)
        }
        for (let k = 0; k < 3; k++) spray(points[1 + (k % 2)][0], points[1 + (k % 2)][1], outward - out * (0.5 + k * 0.3), unit * 0.2, 2, 1)
      } else {
        const trunk = options.bough === "trunk"
        // Only a sliver of the trunk is in frame: enough to say where the bough comes from
        const girth = trunk ? unit * 0.11 : 0
        if (trunk)
          for (let y = 0; y < height; y++) {
            const thick = girth * (1 + 0.14 * Math.sin(y * 0.11 + 1) + 0.07 * Math.sin(y * 0.31))
            for (let k = 0; k < thick; k++) wood[y * width + edge + out * k] = 2
          }
        const start: [number, number] = [edge + out * (girth * 0.5 - (trunk ? 0 : 3)), unit * (trunk ? 0.6 : 0.5)]
        const elbow = at(0.3, trunk ? 0.5 : 0.44)
        const fork = at(0.56, trunk ? 0.46 : 0.41)
        // The collar swells where the limb meets the trunk
        if (trunk) stroke(edge, unit * 0.68, start[0], start[1], unit * 0.2, unit * 0.17)
        stroke(start[0], start[1], elbow[0], elbow[1], unit * 0.16, unit * 0.115)
        stroke(elbow[0], elbow[1], fork[0], fork[1], unit * 0.115, unit * 0.07)
        // A limb broken off long ago, cut flat, and the knots of two more
        stroke(elbow[0] - out * 2, elbow[1], elbow[0] + out * unit * 0.02, elbow[1] - unit * 0.16, unit * 0.085, unit * 0.07)
        knots.push([(start[0] + elbow[0]) / 2, (start[1] + elbow[1]) / 2 + 1], [(elbow[0] + fork[0]) / 2, (elbow[1] + fork[1]) / 2])
        // Past the fork it thins into shoots, and the shoots are in flower
        spray(fork[0], fork[1], outward - out * 0.2, reach * 0.26, unit * 0.055, 2)
        spray(fork[0], fork[1], outward + out * 0.42, reach * 0.22, unit * 0.045, 2)
        // Young shoots straight off the old wood
        spray(elbow[0] + out * unit * 0.12, elbow[1] - 2, -Math.PI / 2 + out * 0.45, unit * 0.24, 1.6, 1)
        spray((elbow[0] + fork[0]) / 2, (elbow[1] + fork[1]) / 2 + 3, Math.PI / 2 + out * 0.9, unit * 0.2, 1.4, 1)
        spray((start[0] + elbow[0]) / 2, (start[1] + elbow[1]) / 2 - 4, -Math.PI / 2 + out * 0.8, unit * 0.16, 1.2, 0)
        if (trunk) spray(edge + out * girth, unit * 0.22, outward - out * 0.5, unit * 0.3, 2, 1)
      }
    } else if (options.layout === "hill") {
      places.forEach((place, k) => tree(width * place, k === 0 ? (spreading ? 1.05 : 1.3) : 0.55 + chance() * 0.2))
    } else {
      // Fewer trees are larger ones
      const few = spreading ? [1.18, 1.02, 0.9, 0.8, 0.72][places.length - 1] : 1
      places.forEach((place) => tree(width * place, (0.74 + chance() * 0.42) * (spreading ? 0.92 : 1) * few))
    }
    const bark = sheet(width, height)
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        if (!wood[y * width + x]) continue
        const kind = wood[y * width + x]
        // Lit from the upper left: the top and left edges catch it, the underside does not
        const open = (dx: number, dy: number) => {
          const nx = x + dx
          const ny = y + dy
          return nx >= 0 && ny >= 0 && nx < width && ny < height && !wood[ny * width + nx]
        }
        // Thick wood carries the grain of its bark, in short runs along it
        const run = kind === 2 ? x * 12.9898 + Math.floor((y + x * 3) / 7) * 78.233 : y * 12.9898 + Math.floor((x + y * 3) / 9) * 78.233
        const grain = kind > 1 ? Math.abs((Math.sin(run) * 43758.5453) % 1) : 0.5
        const tone =
          open(0, -1) || open(-1, 0)
            ? 0
            : open(0, 1) || open(1, 0)
              ? 2
              : grain > 0.8
                ? 0
                : grain < 0.16
                  ? 2
                  : chance() < 0.05
                    ? 0
                    : 1
        // A spreading tree's wood is dark all over, with only a little light on its edge
        bark.put(x, y, colours.bark[spreading ? (tone === 0 && kind > 1 ? 1 : 2) : tone])
      }
    // Knots: a dark eye in a lit ring, where a branch once was
    for (const [kx, ky] of knots)
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const x = Math.round(kx) + dx
          const y = Math.round(ky) + dy
          const far = Math.hypot(dx, dy)
          if (far > 2.3 || x < 0 || y < 0 || x >= width || y >= height || !wood[y * width + x]) continue
          bark.put(x, y, colours.bark[far < 1 ? 2 : far < 2 ? 0 : 2])
        }
    trunks = bark.done()
    // Nearer clumps are drawn over farther ones
    clumps.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.y + a.r - (b.y + b.r))
    behind = clumps.filter((one) => one.back)
    clumps = clumps.filter((one) => !one.back)

    tufts = []
    if (!bough)
      for (let x = 1; x < width - 1; x++)
        if (chance() < 0.16) tufts.push({ x, height: 2 + Math.floor(chance() * 3), tone: chance() < 0.5 ? 0 : 1 })

    // Let the scene run a while unseen, so it opens with petals already in the air
    petals = []
    settled = []
    streaks = []
    clock = 0
    for (let step = 0; step < 220; step++) advance(0.05)
    draw()
  }

  function shed(dt: number, wind: number) {
    if (!clumps.length || options.petals <= 0) return
    const { shed: rate, speed } = WIND[options.wind]
    const gusting = speed ? Math.abs(wind) / speed : 0.75
    // Larger scenes shed more, so every size looks as full
    const due = rate * options.petals * (0.4 + gusting * 0.8) * (width / 240) * dt
    let count = Math.floor(due) + (chance() < due % 1 ? 1 : 0)
    while (count-- > 0 && petals.length < MAX_PETALS) {
      const from = clumps[Math.floor(chance() * clumps.length)]
      petals.push({
        x: from.x + from.r + 2 + (chance() - 0.5) * from.r * 1.7,
        y: from.y + from.r + 2 + (chance() - 0.2) * from.r,
        vx: wind * 0.3,
        vy: 2 + chance() * 4,
        phase: chance() * TAU,
        tone: Math.floor(chance() * colours.petal.length),
      })
    }
  }

  function advance(dt: number) {
    clock += dt
    const wind = windAt(clock)
    // In still air a petal has nothing to flutter on: it drops straight
    const flutter = options.wind === "still" ? 0 : 3.2
    shed(dt, wind)
    if (push.left > 0) push.left -= dt
    const next: Petal[] = []
    for (const petal of petals) {
      let air = wind
      // The pointer's wake carries what is near it
      if (push.left > 0) {
        const near = 1 - Math.hypot(petal.x - push.x, petal.y - push.y) / 26
        if (near > 0) air += push.vx * near * clamp(push.left / 0.5)
      }
      petal.vx += (air - petal.vx) * Math.min(1, dt * 1.7)
      const fall = 9 + 5 * Math.sin(clock * 3.1 + petal.phase) - Math.min(7, Math.abs(air) * 0.16)
      petal.vy += (fall - petal.vy) * Math.min(1, dt * 2.2)
      petal.x += (petal.vx + Math.sin(clock * 4.3 + petal.phase) * flutter) * dt
      petal.y += petal.vy * dt
      if (petal.x < -4 || petal.x > width + 4 || petal.y > height + 4) continue
      const floor = ground[clamp(Math.round(petal.x), 0, width - 1)]
      if (petal.y >= floor - 1) {
        if (settled.length >= MAX_SETTLED) settled.shift()
        settled.push({ x: Math.round(petal.x), y: floor - 1, age: 0, life: 6 + chance() * 9, tone: petal.tone })
        continue
      }
      next.push(petal)
    }
    petals = next
    const strong = Math.abs(wind) > 19
    settled = settled.filter((one) => {
      one.age += dt
      // A hard gust lifts some of what has landed
      if (strong && chance() < dt * 0.25 && petals.length < MAX_PETALS) {
        petals.push({ x: one.x, y: one.y - 1, vx: wind * 0.5, vy: -7, phase: chance() * TAU, tone: one.tone })
        return false
      }
      return one.age < one.life
    })
    // The wind itself, as short streaks that outrun the petals
    if (Math.abs(wind) > 9 && chance() < dt * (Math.abs(wind) / 9) * (height / 90))
      streaks.push({
        x: wind > 0 ? -12 : width + 12,
        y: 2 + chance() * (height * 0.78),
        length: 5 + Math.floor(chance() * 9),
        age: 0,
        life: 1.6 + chance(),
      })
    streaks = streaks.filter((streak) => {
      streak.age += dt
      streak.x += wind * 3.4 * dt
      return streak.age < streak.life && streak.x > -30 && streak.x < width + 30
    })
  }

  function draw() {
    if (!backdrop || !trunks) return
    const wind = windAt(clock)
    const sway = wind / 22
    screen.globalAlpha = 1
    screen.clearRect(0, 0, width, height)
    screen.drawImage(backdrop, 0, 0)

    for (const tuft of tufts) {
      const base = ground[tuft.x] - 1
      screen.fillStyle = style(colours.grass[tuft.tone])
      for (let k = 0; k < tuft.height; k++)
        screen.fillRect(tuft.x + Math.round(sway * k * 0.75 + Math.sin(clock * 2.3 + tuft.x) * 0.3 * k), base - k, 1, 1)
    }
    const blossom = (one: Clump) =>
      screen.drawImage(
        one.sprite,
        one.x + Math.round(sway * (0.8 + 2.4 * one.lift) + Math.sin(clock * 1.9 + one.phase) * 0.7 * Math.abs(sway)),
        one.y + Math.round(Math.sin(clock * 1.3 + one.phase) * 0.6 * Math.abs(sway))
      )
    behind.forEach(blossom)
    screen.drawImage(trunks, 0, 0)
    clumps.forEach(blossom)

    for (const one of settled) {
      screen.globalAlpha = clamp((one.life - one.age) / 1.5)
      screen.fillStyle = style(colours.petal[one.tone])
      screen.fillRect(one.x, one.y, 1, 1)
    }
    screen.globalAlpha = 1
    for (const petal of petals) {
      // It tumbles: seen flat, on edge, or end on
      const turn = Math.floor(clock * 3 + petal.phase) % 3
      screen.fillStyle = style(colours.petal[petal.tone])
      screen.fillRect(Math.round(petal.x), Math.round(petal.y), turn === 0 ? 2 : 1, turn === 1 ? 2 : 1)
    }
    screen.fillStyle = style(colours.streak)
    for (const streak of streaks) {
      screen.globalAlpha = 0.5 * Math.sin((streak.age / streak.life) * Math.PI)
      for (let k = 0; k < streak.length; k += 2)
        screen.fillRect(Math.round(streak.x - Math.sign(wind) * k), Math.round(streak.y + Math.sin(streak.x * 0.08) * 1.5), 1, 1)
    }
    screen.globalAlpha = 1
  }

  function tick(now: number) {
    raf = 0
    if (closed || !visible || document.hidden || motion.matches) {
      last = 0
      return
    }
    if (last && now - last < FRAME_MS) {
      run()
      return
    }
    const dt = last ? Math.min(0.06, (now - last) / 1000) : 1 / 30
    last = now
    // A theme switch changes the text colour, and the ink with it
    if (options.palette === "ink" && ++frames % 20 === 0 && getComputedStyle(canvas).color !== inkSeen) build()
    advance(dt)
    draw()
    run()
  }
  function run() {
    if (!raf && !closed && visible && !document.hidden && !motion.matches) raf = requestAnimationFrame(tick)
  }

  function move(event: PointerEvent) {
    if (motion.matches || !width) return
    const box = canvas.getBoundingClientRect()
    const x = ((event.clientX - box.left) / box.width) * width
    const now = performance.now()
    const elapsed = (now - push.seenAt) / 1000
    if (elapsed > 0 && elapsed < 0.2) {
      const speed = clamp((x - push.seenX) / elapsed, -90, 90)
      push.vx += (speed - push.vx) * 0.4
      push.x = x
      push.y = ((event.clientY - box.top) / box.height) * height
      push.left = 0.7
    }
    push.seenX = x
    push.seenAt = now
  }

  const resizer = new ResizeObserver(build)
  resizer.observe(canvas)
  const viewer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) run()
    else last = 0
  })
  viewer.observe(canvas)
  const onMotion = () => (motion.matches ? draw() : run())
  target.addEventListener("pointermove", move, { passive: true })
  document.addEventListener("visibilitychange", run)
  motion.addEventListener("change", onMotion)

  return {
    setOptions(next) {
      if (closed) return
      const before = options
      options = resolve({ ...options, ...next })
      // Wind and petals change in flight; anything else regrows the scene
      if (
        options.layout !== before.layout ||
        options.bough !== before.bough ||
        options.crown !== before.crown ||
        options.bloom !== before.bloom ||
        options.palette !== before.palette ||
        options.direction !== before.direction ||
        options.trees !== before.trees ||
        (options.positions ?? []).join() !== (before.positions ?? []).join() ||
        options.pixelSize !== before.pixelSize ||
        options.seed !== before.seed
      )
        build()
      if (motion.matches) draw()
      else run()
    },
    destroy() {
      closed = true
      cancelAnimationFrame(raf)
      resizer.disconnect()
      viewer.disconnect()
      target.removeEventListener("pointermove", move)
      document.removeEventListener("visibilitychange", run)
      motion.removeEventListener("change", onMotion)
    },
  }
}
