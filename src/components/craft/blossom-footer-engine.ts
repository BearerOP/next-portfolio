// blossom-footer-engine.ts
// The canvas behind BlossomFooter: cherry trees in dithered pixel art, whose
// canopies sway in a wind that comes in gusts and carries their petals off, to
// settle on the grass. No dependencies, no image files.

export type BlossomLayout = "grove" | "hill" | "bough"
export type BlossomPalette = "day" | "dusk" | "night" | "ink"
/** How the bough enters: off a sliver of trunk, alone from the edge, or hanging from the top corner. */
export type BlossomBough = "trunk" | "limb" | "weeping"
export type BlossomWind = "still" | "calm" | "breezy" | "gusty"

export type BlossomSceneOptions = {
  /** A row of trees, one large tree on a hill, or a bough reaching in from a trunk at the side. */
  layout?: BlossomLayout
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
  /** A different number shades, sizes and places the trees differently. */
  seed?: number
}

export type BlossomSceneInstance = {
  setOptions: (options: Partial<BlossomSceneOptions>) => void
  destroy: () => void
}

type Resolved = Required<Omit<BlossomSceneOptions, "positions">> & Pick<BlossomSceneOptions, "positions">
const resolve = (options: BlossomSceneOptions): Resolved => ({
  layout: "grove",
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
  /** A tree's crown, from its deepest shade to its brightest light, in nine steps. */
  ramp: Tone[]
  /** Small flowers in the grass. */
  speck: Tone[]
  streak: Tone
}

/** The crown as it was drawn, by day. */
const RAMP = ["#a9536a", "#ba687c", "#ce8193", "#dc99a7", "#e9aeb8", "#f1c3c8", "#f6d3d3", "#f9e0dd", "#fff0ea"]
/** The same ramp in another light: every step moved part of the way to one colour. */
const lit = (toward: string, amount: number): Tone[] =>
  RAMP.map((step) => ({ c: hex(step).map((value, i) => Math.round(value + (hex(toward)[i] - value) * amount)) as Rgb, d: 1 }))

const COLOURS: Record<Exclude<BlossomPalette, "ink">, Colours> = {
  day: {
    sky: null,
    stars: null,
    far: solid("#cfe6c4"),
    grass: [solid("#a7dd73"), solid("#6dbb58"), solid("#448f4d")],
    bark: [solid("#94664f"), solid("#5c3a30"), solid("#3a2321")],
    blossom: [solid("#cf5f8b"), solid("#f191b4"), solid("#ffc3d8"), solid("#fff1f6")],
    petal: [solid("#ffd3e2"), solid("#f7a3c1"), solid("#fff1f6")],
    ramp: lit("#000000", 0),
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
    ramp: lit("#ff9a72", 0.16),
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
    ramp: lit("#5a54a8", 0.3),
    speck: [solid("#ffd98a"), solid("#f7a3c1"), solid("#9fd8f5"), solid("#e8ecff")],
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
  ramp: [0.95, 0.84, 0.72, 0.6, 0.48, 0.36, 0.25, 0.15, 0.07].map((d) => ({ c, d })),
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

// The tree was drawn on a tile this wide, standing on the grass at this row, its trunk here
const TILE = 228
const TILE_GROUND = 144
const TILE_FOOT = 90
// Its crown: swept, overlapping boughs (x, y, half-width, half-height, turn, tone), lit from above
const BOUGHS = [
  [60, 63, 24, 9, -0.19, 3], [50, 80, 17, 8, -0.26, 2.6], [64, 79, 22, 12, 0.2, 2.7], [77, 92, 15, 11, 0.3, 2.5],
  [79, 71, 24, 11, 0.3, 4], [87, 86, 18, 9, 0.3, 3.7],
  [82, 42, 26, 12, 0.3, 4], [78, 31, 20, 9, 0.2, 5.4], [75, 26, 12, 7, 0.38, 5.9], [93, 37, 20, 11, 0.5, 5.7],
  [107, 49, 19, 12, 0.35, 5.1], [118, 53, 18, 10, 0.15, 5.6], [130, 53, 14, 7, -0.22, 5.9],
  [122, 68, 28, 11, 0.22, 4.75], [137, 72, 15, 9, -0.21, 5.1], [144, 83, 12, 9, 0.26, 4.9],
  [121, 87, 23, 12, -0.19, 4.2], [135, 94, 16, 8, -0.4, 4.75], [120, 105, 18, 12, -0.35, 3.1],
  [120, 112, 12, 8, 0.28, 2.5], [132, 108, 12, 7, -0.24, 3.7], [103, 89, 13, 9, 0.1, 3.35],
  [63, 57, 19, 6, 0.17, 5.2], [84, 61, 14, 9, 0.4, 5], [96, 78, 17, 9, -0.2, 5],
  [104, 55, 15, 9, 0.17, 6.5], [116, 60, 19, 7, -0.28, 6.6],
  [133, 77, 15, 8, -0.04, 6.65], [145, 86, 11, 5, -0.33, 6.65], [124, 100, 17, 6, -0.17, 6.2],
  [57, 72, 14, 6, 0.28, 4.75], [70, 77, 17, 7, 0.35, 5.85], [87, 86, 13, 6, 0.22, 5.55],
  [107, 75, 10, 6, 0.4, 6.6], [104, 100, 10, 6, -0.3, 4.7],
].map(([x, y, a, b, turn, tone]) => ({ x, y, a, b, turn, tone }))
/** The first of them hang behind the wood, the rest in front of it. */
const BEHIND = 22
// The wood: [shade 0 dark to 2 lit, points], then the thin branches [shade, width, points]
const TRUNK: [number, number[][]][] = [
  [0, [[79, 143], [84, 141], [86, 135], [88, 126], [88, 120], [90, 113], [90, 104], [88, 97], [85, 91], [81, 86], [79, 80], [82, 82], [87, 88], [90, 91], [91, 86], [92, 76], [94, 74], [93, 91], [94, 101], [96, 108], [100, 105], [105, 101], [109, 96], [111, 92], [116, 89], [117, 90], [113, 94], [111, 100], [108, 104], [112, 104], [117, 102], [118, 104], [111, 106], [106, 107], [102, 111], [98, 115], [96, 120], [96, 132], [97, 138], [101, 143], [94, 142], [92, 140], [91, 144], [88, 142], [84, 144]]],
  [1, [[84, 141], [88, 135], [90, 125], [90, 117], [92, 111], [92, 101], [94, 109], [96, 113], [94, 121], [94, 134], [96, 141], [93, 140], [91, 136], [89, 142]]],
  [2, [[89, 139], [91, 125], [93, 116], [92, 129], [92, 137], [94, 141], [91, 139]]],
]
const TWIGS: [number, number, number[][]][] = [
  [0, 1.25, [[88, 93], [81, 88], [74, 86], [68, 82], [60, 80], [57, 77]]],
  [0, 1.25, [[80, 88], [78, 81], [75, 79], [74, 73]]],
  [1, 0.98, [[93, 94], [97, 86], [100, 83], [101, 79], [104, 77]]],
  [0, 1.3, [[104, 106], [108, 97], [108, 92], [113, 87], [114, 84]]],
  [0, 1, [[111, 87], [120, 84], [125, 85], [128, 84], [132, 86]]],
  [0, 1, [[95, 63], [97, 57], [100, 55], [99, 51], [103, 45]]],
  [1, 1.25, [[79, 57], [77, 51], [78, 48], [74, 45], [73, 40]]],
  [1, 0.85, [[74, 39], [75, 35], [73, 33]]],
]

function hash(x: number, y: number, s: number) {
  let n = Math.imul(x + 287, 374761393) ^ Math.imul(y + 471, 668265263) ^ Math.imul(s, 1442695041)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
/** Smooth noise: it gathers the crown's shading into soft masses. */
function noise(x: number, y: number, s: number) {
  const a = Math.floor(x)
  const b = Math.floor(y)
  const u = x - a
  const v = y - b
  const t = u * u * (3 - 2 * u)
  const p = v * v * (3 - 2 * v)
  const top = hash(a, b, s) + (hash(a + 1, b, s) - hash(a, b, s)) * t
  const foot = hash(a, b + 1, s) + (hash(a + 1, b + 1, s) - hash(a, b + 1, s)) * t
  return top + (foot - top) * p
}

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
  /** How far along its bough it is, 0 to 1: the end sways further. */
  lift: number
}
/** A tree: its crown behind the wood, the wood, and its crown in front. */
type Stand = {
  x: number
  y: number
  size: number
  wide: number
  tall: number
  phase: number
  back: HTMLCanvasElement
  wood: HTMLCanvasElement
  front: HTMLCanvasElement
}
/** Somewhere petals come loose from. */
type Source = { x: number; y: number; r: number }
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
  let stands: Stand[] = []
  let sources: Source[] = []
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

    // One tree is large and the rest are their own sizes, as trees are: fewer of them are larger ones
    const few = [1.3, 1.16, 1.04, 0.96, 0.9][places.length - 1] ?? 1
    const sizes = places.map((place, k) => {
      const share = options.layout === "hill" ? (k === 0 ? 1.3 : 0.5 + chance() * 0.3) : (k === Math.floor(places.length / 2) ? 1.12 : 0.62 + chance() * 0.4) * few
      const foot = ground[clamp(Math.round(width * place), 0, width - 1)]
      // Never taller than the sky above where it stands
      return clamp((unit / 96) * 0.7 * share, 0.3, Math.max(0.3, (foot - 3) / 131))
    })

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
    if (colours.stars) {
      for (let k = 0; k < width * 0.5; k++)
        back.put(Math.floor(chance() * width), Math.floor(chance() * height * 0.62), colours.stars)
      // A few stars large enough to be a cross, and the moon
      for (let k = 0; k < width / 40; k++) {
        const x = 2 + Math.floor(chance() * (width - 4))
        const y = 2 + Math.floor(chance() * height * 0.45)
        for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) back.put(x + dx, y + dy, colours.stars)
      }
      const moon = { x: Math.round(width * (options.direction === "left" ? 0.12 : 0.88)), y: Math.round(unit * 0.2) + 4, r: Math.max(5, Math.round(unit * 0.085)) }
      for (let dy = -moon.r; dy <= moon.r; dy++) {
        const half = Math.round(Math.sqrt(moon.r * moon.r - dy * dy) + 0.25)
        for (let dx = -half; dx <= half; dx++) back.put(moon.x + dx, moon.y + dy, solid("#f1e4c6"))
      }
      for (const [dx, dy, w] of [[1, -4, 4], [-5, 2, 3]])
        for (let k = 0; k < w * 2; k++) back.put(moon.x + dx + (k % w), moon.y + dy + Math.floor(k / w), solid("#d3c8ce"))
    }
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
      places.forEach((place, k) => {
        const foot = width * place
        const reach = 46 * sizes[k]
        for (let x = Math.round(foot - reach); x <= foot + reach; x++) {
          if (x < 0 || x >= width) continue
          const near = 1 - Math.abs(x - foot) / reach
          for (let row = 0; row < 3; row++)
            if (chance() < near * (row === 0 ? 0.9 : 0.5 - row * 0.12))
              back.put(x, ground[x] + row, colours.ramp[2 + Math.floor(chance() * 6)], x + row, row)
        }
      })
    }
    backdrop = back.done()

    // Trunks and branches, then a canopy clump at every branch end
    const wood = new Uint8Array(width * height)
    clumps = []
    stands = []
    sources = []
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
    /**
     * A tree: its boughs tested pixel by pixel and shaded through the ramp by
     * noise and the Bayer matrix. `size` grows the tree and not its pixels, so
     * the grain stays the same; all but the first have their boughs moved about.
     */
    const tree = (x: number, size: number, index: number) => {
      const foot = ground[clamp(Math.round(x), 0, width - 1)] + 1
      const grain = options.seed * 13 + index * 31
      const flip = index > 0 && chance() < 0.5
      const wide = Math.ceil(TILE * size)
      const tall = Math.ceil((TILE_GROUND + 1) * size)
      // More in flower is a fuller crown; in bud some boughs are bare
      const full = 0.72 + 0.28 * Math.min(1.5, volume)
      const boughs = BOUGHS.map((bough, i) => {
        const r = (j: number) => hash(i, j, grain + 77)
        const give = index > 0 ? 1 : 0
        return {
          x: bough.x + (r(1) - 0.5) * 11 * give,
          y: bough.y + (r(2) - 0.5) * 8 * give,
          a: bough.a * (1 + (r(3) - 0.5) * 0.36 * give) * full,
          b: bough.b * (1 + (r(4) - 0.5) * 0.36 * give) * full,
          co: Math.cos(bough.turn),
          si: Math.sin(bough.turn),
          tone: bough.tone,
          bare: r(5) > volume * 1.6,
        }
      })
      const left = Math.round(x - (flip ? wide - 1 - TILE_FOOT * size : TILE_FOOT * size))
      const top = foot - Math.round(TILE_GROUND * size)
      const foliage = (isFront: boolean) => {
        const sprite = sheet(wide, tall)
        for (let py = Math.floor(8 * size); py < Math.min(tall, Math.ceil(132 * size)); py++)
          for (let px = Math.floor(14 * size); px < Math.min(wide, Math.ceil(176 * size)); px++) {
            // The bough is tested where this pixel falls on the drawing; the grain is the pixel's own
            const u0 = px / size
            const v0 = py / size
            const n = noise(px / 5.5, py / 5.5, grain)
            const d = noise(px / 2.1, py / 2.1, grain + 14)
            const h = hash(px, py, grain + 4)
            const edge = ((n - 0.5) * 0.53 + (d - 0.5) * 0.28 + (h - 0.5) * 0.22) / Math.sqrt(size)
            let value = -20
            for (let i = isFront ? BEHIND : 0; i < (isFront ? boughs.length : BEHIND); i++) {
              const bough = boughs[i]
              if (bough.bare) continue
              const dx = u0 - bough.x
              const dy = v0 - bough.y
              if (Math.abs(dx) > 44 || Math.abs(dy) > 32) continue
              const u = (dx * bough.co + dy * bough.si) / bough.a
              const v = (-dx * bough.si + dy * bough.co) / bough.b
              const shape = u * u + v * v
              if (shape > 1 + edge * 2.15) continue
              if (isFront && shape > 0.85 && h < 0.24) continue
              value = bough.tone - v * 1.5 + (n - 0.5) * 3.9 + (d - 0.5) * 1.5 + (h - 0.5) * 0.63 - Math.max(0, shape - 0.78) * 1.25
            }
            if (value === -20) continue
            const out = flip ? wide - 1 - px : px
            sprite.put(out, py, colours.ramp[clamp(Math.floor(value + threshold(px, py)), 0, colours.ramp.length - 1)], out + left, py + top)
          }
        return sprite.done()
      }
      const wood = layer(wide, tall)
      const pen = wood.getContext("2d")!
      if (flip) {
        pen.translate(wide, 0)
        pen.scale(-size, size)
      } else pen.scale(size, size)
      // Dark, body and lit: the bark colours, the other way round
      const shade = (k: number) => style(colours.bark[2 - k])
      for (const [k, points] of TRUNK) {
        pen.fillStyle = shade(k)
        pen.beginPath()
        points.forEach(([px, py], i) => (i ? pen.lineTo(px, py) : pen.moveTo(px, py)))
        pen.closePath()
        pen.fill()
      }
      pen.lineJoin = "bevel"
      for (const [k, thick, points] of TWIGS) {
        pen.strokeStyle = shade(k)
        pen.lineWidth = thick
        pen.beginPath()
        points.forEach(([px, py], i) => (i ? pen.lineTo(px, py) : pen.moveTo(px, py)))
        pen.stroke()
      }
      stands.push({ x: left, y: top, size, wide, tall, phase: chance() * TAU, back: foliage(false), wood, front: foliage(true) })
      for (const bough of boughs)
        if (!bough.bare)
          sources.push({ x: left + (flip ? wide - 1 - bough.x * size : bough.x * size), y: top + bough.y * size, r: bough.a * size * 0.7 })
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
    } else {
      places.forEach((place, k) => tree(width * place, sizes[k], k))
      // Small ones first, so they stand behind
      stands.sort((a, b) => a.size - b.size)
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
        bark.put(x, y, colours.bark[tone])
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
    clumps.sort((a, b) => a.y + a.r - (b.y + b.r))
    for (const one of clumps) sources.push({ x: one.x + one.r + 2, y: one.y + one.r + 2, r: one.r })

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
    if (!sources.length || options.petals <= 0) return
    const { shed: rate, speed } = WIND[options.wind]
    const gusting = speed ? Math.abs(wind) / speed : 0.75
    // Larger scenes shed more, so every size looks as full
    const due = rate * options.petals * (0.4 + gusting * 0.8) * (width / 240) * dt
    let count = Math.floor(due) + (chance() < due % 1 ? 1 : 0)
    while (count-- > 0 && petals.length < MAX_PETALS) {
      const from = sources[Math.floor(chance() * sources.length)]
      petals.push({
        x: from.x + (chance() - 0.5) * from.r * 1.7,
        y: from.y + (chance() - 0.2) * from.r,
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
    // A crown is drawn in strips, each pushed further over the higher up the tree it is
    const crown = (image: HTMLCanvasElement, stand: Stand, weight: number) => {
      for (let y = Math.floor(8 * stand.size); y < stand.tall; y += 3) {
        const reach = Math.max(0, 1 - y / (134 * stand.size))
        const over = Math.round((sway * 2.6 + Math.sin(clock * 1.1 + (y / stand.size) * 0.11 + stand.phase) * 0.7 * Math.abs(sway)) * reach * weight)
        screen.drawImage(image, 0, y, stand.wide, 3, stand.x + over, stand.y + y, stand.wide, 3)
      }
    }
    for (const stand of stands) {
      crown(stand.back, stand, 1)
      screen.drawImage(stand.wood, stand.x, stand.y)
      crown(stand.front, stand, 0.75)
    }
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
