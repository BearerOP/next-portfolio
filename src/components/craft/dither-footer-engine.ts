// dither-footer-engine.ts
// The canvas behind DitherFooter: a picture redrawn as ordered-dither pixels,
// with drifting clouds, swaying trees, a running river, a sun and moon that
// cross the sky with the time of day, a patch of light under the pointer and
// butterflies that gather around it. No dependencies.

type Grading = "night" | "dawn" | "day" | "dusk"

/** Named times of day, for the `time` option. */
export const TIMES = { night: 0, dawn: 0.27, day: 0.5, dusk: 0.77 } as const

/** Two colours for a one-ink print: any CSS colour. */
export type DitherInk = { dark: string; light: string }

export type DitherSceneOptions = {
  /** The picture to dither. */
  image: string
  /** A sprite of one butterfly, wings open, seen from above. Leave out for none. */
  butterfly?: string
  /**
   * Time of day, 0 to 1: midnight, through noon at 0.5, to midnight again.
   * It grades the picture and places the sun and moon.
   */
  time?: number
  /** Screen pixels per dither cell, 1 to 6. */
  pixelSize?: number
  /** Levels per colour channel. Leave out for the time of day's own. */
  tones?: number
  /** Print in two colours instead of full colour. */
  ink?: DitherInk
  /** How many butterflies, 0 to 5. */
  butterflies?: number
  clouds?: boolean
  trees?: boolean
  river?: boolean
  /** The sun, the moon and the stars, which rise and set with the time. */
  sky?: boolean
  /** A patch of daylight that follows the pointer. */
  light?: boolean
  /**
   * The clouds, trees, river and sky are mapped to the bundled picture.
   * Set false for a picture of your own: it is dithered, graded by the time
   * and lit, but holds still.
   */
  landscape?: boolean
  /** Which part of a taller picture stays in view, 0 (top) to 1 (bottom). */
  focusY?: number
}

export type DitherSceneInstance = {
  setOptions: (options: Partial<DitherSceneOptions>) => void
  destroy: () => void
}

export const DEFAULT_PIXEL_SIZE = 2
export const DEFAULT_BUTTERFLIES = 5
export const DEFAULT_FOCUS_Y = 0.56

/** Red, green and blue gain, then their offsets, then levels per channel. */
type Grade = readonly [number, number, number, number, number, number, number]

const GRADES: Record<Grading, Grade> = {
  night: [0.42, 0.52, 0.83, 2, 4, 25, 9],
  dawn: [1.1, 0.88, 0.84, 16, 6, 6, 9],
  day: [1.02, 1, 0.97, 4, 3, 4, 10],
  dusk: [1.12, 0.79, 0.91, 17, 0, 15, 9],
}
/** Which grade the picture wears at each time; between two it is a mix of both. */
const HOURS: readonly (readonly [number, Grading])[] = [
  [0, "night"],
  [0.19, "night"],
  [0.27, "dawn"],
  [0.36, "day"],
  [0.64, "day"],
  [0.755, "dusk"],
  [0.85, "night"],
  [1, "night"],
]
/** What the pointer reveals: the same picture, a stop brighter. */
const LIGHT: Grade = [1.13, 1.14, 1.06, 21, 15, 4, 11]

// 8x8 Bayer matrix
const BAYER = [
  0, 48, 12, 60, 3, 51, 15, 63, 32, 16, 44, 28, 35, 19, 47, 31, 8, 56, 4, 52,
  11, 59, 7, 55, 40, 24, 36, 20, 43, 27, 39, 23, 2, 50, 14, 62, 1, 49, 13, 61,
  34, 18, 46, 30, 33, 17, 45, 29, 10, 58, 6, 54, 9, 57, 5, 53, 42, 26, 38, 22,
  41, 25, 37, 21,
]

const TAU = Math.PI * 2
const MAX_COLUMNS = 940
const MAX_ROWS = 600
/** About 35 frames a second: the pixels are large, so more is wasted. */
const FRAME_MS = 28

const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value))
const smooth = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from))
  return t * t * (3 - 2 * t)
}
const layer = (width: number, height: number) =>
  Object.assign(document.createElement("canvas"), { width, height })

type Rgb = [number, number, number]
const blendRgb = (from: Rgb, to: Rgb, t: number): Rgb => [
  from[0] + (to[0] - from[0]) * t,
  from[1] + (to[1] - from[1]) * t,
  from[2] + (to[2] - from[2]) * t,
]

/** The two grades a time sits between, and how far it is into the second. */
function gradeAt(time: number): [Grading, Grading, number] {
  for (let i = 1; i < HOURS.length; i++)
    if (time <= HOURS[i][0])
      return [
        HOURS[i - 1][1],
        HOURS[i][1],
        smooth(HOURS[i - 1][0], HOURS[i][0], time),
      ]
  return ["night", "night", 0]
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

/** The picture in a reduced palette, dithered on the Bayer matrix. */
function quantise(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  grade: Grade,
  tones: number | undefined,
  ink: { dark: Rgb; light: Rgb } | null
) {
  const canvas = layer(width, height)
  const context = canvas.getContext("2d", { willReadFrequently: true })!
  const image = context.createImageData(width, height)
  const out = image.data
  const steps = Math.max(1, Math.round(tones ?? grade[6]))
  const size = 255 / steps
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      const threshold = (BAYER[(y % 8) * 8 + (x % 8)] + 0.5) / 64
      if (ink) {
        const lum =
          (0.31 * (data[i] * grade[0] + grade[3]) +
            0.56 * (data[i + 1] * grade[1] + grade[4]) +
            0.13 * (data[i + 2] * grade[2] + grade[5])) /
          255
        const level = Math.floor(clamp(lum * steps, 0, steps) + threshold) / steps
        for (let k = 0; k < 3; k++)
          out[i + k] = ink.dark[k] + (ink.light[k] - ink.dark[k]) * level
      } else {
        for (let k = 0; k < 3; k++)
          out[i + k] =
            Math.floor(
              clamp((data[i + k] * grade[k] + grade[k + 3]) / size, 0, steps) +
                threshold
            ) * size
      }
      out[i + 3] = 255
    }
  }
  context.putImageData(image, 0, 0)
  return canvas
}

type Fit = { x: number; y: number; w: number; h: number }

/** Draw the picture to cover the canvas, and say where it landed. */
function cover(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  width: number,
  height: number,
  focusY: number
): Fit {
  const ratio = Math.max(width / image.naturalWidth, height / image.naturalHeight)
  const w = ratio * image.naturalWidth
  const h = ratio * image.naturalHeight
  const x = (width - w) * 0.5
  const y = (height - h) * focusY
  context.drawImage(image, x, y, w, h)
  return { x, y, w, h }
}

// The river's centre line in the bundled picture: [down, across, half-width], each 0 to 1
const RIVER = [
  [0.667, 0.532, 0.01],
  [0.704, 0.455, 0.018],
  [0.743, 0.437, 0.023],
  [0.775, 0.402, 0.036],
  [0.81, 0.324, 0.049],
  [0.858, 0.288, 0.068],
  [0.906, 0.202, 0.08],
  [0.957, 0.155, 0.105],
  [1.04, 0.114, 0.123],
]

function riverAt(v: number): [number, number, number] {
  for (let i = 1; i < RIVER.length; i++) {
    if (v <= RIVER[i][0]) {
      const [v0, x0, r0] = RIVER[i - 1]
      const [v1, x1, r1] = RIVER[i]
      const t = clamp((v - v0) / (v1 - v0))
      return [x0 + (x1 - x0) * t, r0 + (r1 - r0) * t, (x1 - x0) / (v1 - v0)]
    }
  }
  const last = RIVER[RIVER.length - 1]
  return [last[1], last[2], 0]
}

type Cell = {
  p: number
  x: number
  y: number
  u: number
  v: number
  /** How strongly this cell moves, 0 to 1. */
  a: number
  slope: number
}

/** Which cells are cloud, tree and river, each with how strongly it moves. */
function mapLandscape(
  width: number,
  height: number,
  source: Uint8ClampedArray,
  fit: Fit
): [Cell[], Cell[], Cell[]] {
  const clouds: Cell[] = []
  const trees: Cell[] = []
  const river: Cell[] = []
  for (let y = 0; y < height; y++) {
    const v = (y - fit.y) / fit.h
    const [centre, halfWidth, slope] = riverAt(v)
    for (let x = 0; x < width; x++) {
      const u = (x - fit.x) / fit.w
      const p = y * width + x
      const i = p * 4
      const r = source[i]
      const g = source[i + 1]
      const b = source[i + 2]
      const canopy =
        smooth(58, 120, (g + b) * 0.5 - r + 85) *
        (1 - smooth(83, 151, (r + g + b) / 3))
      const left =
        (1 - smooth(0.17, 0.29, u)) *
        smooth(0.035, 0.085, v) *
        (1 - smooth(0.57, 0.69, v))
      const right =
        smooth(0.8, 0.91, u) * smooth(0.1, 0.2, v) * (1 - smooth(0.58, 0.71, v))
      const tree = Math.max(left, right)
      const sky =
        smooth(0.04, 0.14, u) *
        (1 - smooth(0.78, 0.94, u)) *
        smooth(0.005, 0.06, v) *
        (1 - smooth(0.29, 0.44, v))
      const clear = 1 - smooth(0.14, 0.62, canopy * tree)
      const water =
        v > 0.668 ? smooth(0.02, 0.42, 1 - Math.abs(u - centre) / halfWidth) : 0
      if (sky * clear > 0.045)
        clouds.push({ p, x, y, u, v, slope: 0, a: sky * clear })
      if (tree * canopy > 0.045)
        trees.push({ p, x, y, u, v, slope: 0, a: tree * (0.25 + canopy * 0.75) })
      if (water > 0.045 && g - r < 23 && r + g + b > 170)
        river.push({ p, x, y, u, v, slope, a: water })
    }
  }
  return [clouds, trees, river]
}

// The sun and moon ride one circle, half a turn apart: [across, down] of its
// centre and its reach, each as a share of the picture
const ORBIT = { u: 0.58, v: 0.43, across: 0.22, up: 0.33 }
const SUN_LOW: [Rgb, Rgb] = [[255, 196, 128], [255, 138, 92]]
const SUN_HIGH: [Rgb, Rgb] = [[255, 246, 196], [255, 219, 120]]
const MOON: [Rgb, Rgb] = [[238, 241, 250], [142, 162, 224]]
const MOON_SEA: Rgb = [200, 208, 232]
const STAR: Rgb = [255, 250, 236]

/** How strongly the cloud drift carries a point of the sky, as mapLandscape has it. */
const carried = (u: number, v: number) =>
  smooth(0.04, 0.14, u) *
  (1 - smooth(0.78, 0.94, u)) *
  smooth(0.005, 0.06, v) *
  (1 - smooth(0.29, 0.44, v))

type Star = { x: number; y: number; phase: number; rate: number; big: boolean }
const scatter = (seed: number) => {
  const value = Math.sin(seed * 12.9898) * 43758.5453
  return value - Math.floor(value)
}

/**
 * Where the bundled picture is open sky (255) and where cloud, peak or tree
 * stands in front of it (0), plus the stars that sky holds.
 */
function mapSky(
  width: number,
  height: number,
  source: Uint8ClampedArray,
  fit: Fit
): [Uint8Array, Star[]] {
  const open = new Uint8Array(width * height)
  for (let y = 0; y < height; y++) {
    const v = (y - fit.y) / fit.h
    if (v < 0 || v > 0.44) continue
    const low = 1 - smooth(0.36, 0.43, v)
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      const r = source[i]
      const g = source[i + 1]
      const b = source[i + 2]
      // Sky is the only thing up here that is both blue and bright
      open[y * width + x] =
        255 * smooth(18, 46, b - r) * smooth(140, 165, (r + g + b) / 3) * low
    }
  }
  const stars: Star[] = []
  for (let k = 1; k <= 170; k++) {
    const x = Math.round(fit.x + scatter(k) * fit.w)
    const y = Math.round(fit.y + scatter(k + 0.37) * 0.37 * fit.h)
    if (x < 1 || x >= width - 1 || y < 1 || y >= height - 1) continue
    if (open[y * width + x] < 230) continue
    stars.push({
      x,
      y,
      phase: scatter(k + 0.71) * TAU,
      rate: 0.7 + scatter(k + 0.13) * 1.9,
      big: k % 6 === 0,
    })
  }
  return [open, stars]
}

const WING_HUES: Rgb[] = [
  [238, 96, 171],
  [115, 187, 254],
  [165, 126, 247],
  [101, 225, 189],
  [251, 188, 70],
]

/** Recolour the orange of the sprite's wings, keeping its shading and markings. */
function tintWings(sprite: HTMLImageElement, hue: Rgb) {
  const width = sprite.naturalWidth
  const height = sprite.naturalHeight
  const canvas = layer(width, height)
  const context = canvas.getContext("2d", { willReadFrequently: true })!
  context.drawImage(sprite, 0, 0)
  const image = context.getImageData(0, 0, width, height)
  const data = image.data
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    const orange = clamp((r - b - 10) / 80) * clamp((r - 35) / 100)
    if (orange < 0.01) continue
    const lum = clamp((r * 0.31 + g * 0.56 + b * 0.13) / 155, 0.22, 1.55)
    for (let k = 0; k < 3; k++) {
      const rich = clamp(hue[k] * lum, 0, 245)
      data[i + k] = Math.round(data[i + k] + (rich - data[i + k]) * orange * 0.92)
    }
  }
  context.putImageData(image, 0, 0)
  return canvas
}

/** The sprite cut to two inks, so a one-ink print stays one ink. */
function inkWings(sprite: HTMLImageElement, dark: Rgb, light: Rgb) {
  const width = sprite.naturalWidth
  const height = sprite.naturalHeight
  const canvas = layer(width, height)
  const context = canvas.getContext("2d", { willReadFrequently: true })!
  context.drawImage(sprite, 0, 0)
  const image = context.getImageData(0, 0, width, height)
  const data = image.data
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue
    const lum = data[i] * 0.31 + data[i + 1] * 0.56 + data[i + 2] * 0.13
    const tone = lum > 96 ? light : dark
    for (let k = 0; k < 3; k++) data[i + k] = tone[k]
  }
  context.putImageData(image, 0, 0)
  return canvas
}

type Resolved = Required<Omit<DitherSceneOptions, "butterfly" | "tones" | "ink">> &
  Pick<DitherSceneOptions, "butterfly" | "tones" | "ink">

const resolve = (options: DitherSceneOptions): Resolved => ({
  time: TIMES.day,
  pixelSize: DEFAULT_PIXEL_SIZE,
  butterflies: DEFAULT_BUTTERFLIES,
  clouds: true,
  trees: true,
  river: true,
  sky: true,
  light: true,
  landscape: true,
  focusY: DEFAULT_FOCUS_Y,
  ...options,
})

/**
 * Draw the dithered scene on `canvas`, following the pointer over `target`
 * (usually the element the canvas fills, so content laid over it still counts).
 */
export function createDitherScene(
  canvas: HTMLCanvasElement,
  target: HTMLElement,
  initial: DitherSceneOptions
): DitherSceneInstance {
  const context = canvas.getContext("2d")
  if (!context) return { setOptions() {}, destroy() {} }
  const screen = context

  let options = resolve(initial)
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
  let image = new Image()
  let sprite = new Image()
  let closed = false
  let visible = true
  let ready = false
  /** Set when the cached palettes no longer match the options. */
  let stale = true

  const cursor = { x: 0.55, y: 0.45, tx: 0.55, ty: 0.45, intensity: 0, inside: false }
  /** The time on screen, which eases towards the time asked for. */
  let shown = clamp(options.time)
  /** How much of the night grade is in the mix, 0 to 1. */
  let night = 0
  let lit: HTMLCanvasElement | null = null
  let raw: Partial<Record<Grading, Uint8ClampedArray>> = {}
  /** The picture at the time on screen, before anything in it moves. */
  let base: Uint8ClampedArray | null = null
  let mixed = false
  let inks: { dark: Rgb; light: Rgb } | null = null
  let open: Uint8Array | null = null
  let stars: Star[] = []
  let regions: [Cell[], Cell[], Cell[]] = [[], [], []]
  let fit: Fit = { x: 0, y: 0, w: 1, h: 1 }
  let warped: HTMLCanvasElement | null = null
  let warpContext: CanvasRenderingContext2D | null = null
  let warpFrame: ImageData | null = null
  let patch: HTMLCanvasElement | null = null
  let raf = 0
  let last = 0
  let lightAge = 0
  let clock = 0
  let sprites: HTMLCanvasElement[] = []

  const flock = [
    [0.2, 0.7],
    [0.36, 0.48],
    [0.52, 0.69],
    [0.64, 0.55],
    [0.79, 0.71],
  ].map(([x, y], id) => ({ x, y, dx: 0, dy: 0, homeX: x, homeY: y, id, heading: 0 }))

  function build() {
    if (!ready || closed) return
    const box = canvas.getBoundingClientRect()
    if (box.width < 1 || box.height < 1) return
    const block = clamp(options.pixelSize, 1, 6)
    const width = Math.min(MAX_COLUMNS, Math.ceil(box.width / block))
    const height = Math.min(MAX_ROWS, Math.ceil(box.height / block))
    if (width < 2 || height < 2) return
    if (stale || canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
      const baseContext = layer(width, height).getContext("2d", { willReadFrequently: true })!
      fit = cover(baseContext, image, width, height, options.focusY)
      let data: Uint8ClampedArray
      try {
        data = baseContext.getImageData(0, 0, width, height).data
      } catch {
        // A picture from another site without CORS headers cannot be read
        return
      }
      inks = options.ink
        ? { dark: toRgb(options.ink.dark), light: toRgb(options.ink.light) }
        : null
      raw = {}
      for (const name of Object.keys(GRADES) as Grading[])
        raw[name] = quantise(data, width, height, GRADES[name], options.tones, inks)
          .getContext("2d")!
          .getImageData(0, 0, width, height).data
      lit = quantise(data, width, height, LIGHT, options.tones, inks)
      base = new Uint8ClampedArray(width * height * 4)
      mixed = false
      regions = options.landscape
        ? mapLandscape(width, height, data, fit)
        : [[], [], []]
      ;[open, stars] = options.landscape
        ? mapSky(width, height, data, fit)
        : [null, []]
      warped = layer(width, height)
      warpContext = warped.getContext("2d")
      warpFrame = warpContext!.createImageData(width, height)
      patch = layer(width, height)
      stale = false
    }
    draw(0)
  }

  function move(event: PointerEvent) {
    if (motion.matches) return
    const box = canvas.getBoundingClientRect()
    if (!box.width || !box.height) return
    cursor.tx = clamp((event.clientX - box.left) / box.width)
    cursor.ty = clamp((event.clientY - box.top) / box.height)
    if (event.type === "pointerdown") {
      cursor.x = cursor.tx
      cursor.y = cursor.ty
      cursor.intensity = 0.85
    }
    cursor.inside = true
    // A finger leaves at once, so its light lingers a little
    lightAge = event.pointerType === "touch" ? 2.8 : 0
    run()
  }

  function leave(event: PointerEvent) {
    if (event.type === "pointerleave" && event.pointerType === "touch" && lightAge > 0)
      return
    cursor.inside = false
    lightAge = 0
    run()
  }

  /** Lay a soft-edged patch of another palette over what is drawn. */
  function reveal(source: HTMLCanvasElement, x: number, y: number, radius: number, alpha: number) {
    if (!patch) return
    const patchContext = patch.getContext("2d")!
    patchContext.globalCompositeOperation = "source-over"
    patchContext.clearRect(0, 0, patch.width, patch.height)
    patchContext.drawImage(source, 0, 0)
    patchContext.globalCompositeOperation = "destination-in"
    const gradient = patchContext.createRadialGradient(x, y, radius * 0.04, x, y, radius)
    gradient.addColorStop(0, "rgba(255,255,255,.97)")
    gradient.addColorStop(0.5, "rgba(255,255,255,.52)")
    gradient.addColorStop(1, "transparent")
    patchContext.fillStyle = gradient
    patchContext.fillRect(0, 0, patch.width, patch.height)
    screen.globalAlpha = alpha
    screen.drawImage(patch, 0, 0)
    screen.globalAlpha = 1
  }

  function drawButterfly(
    wings: HTMLCanvasElement | undefined,
    x: number,
    y: number,
    size: number,
    phase: number,
    heading: number
  ) {
    if (!wings) return
    const split = Math.round(wings.width / 2)
    const height = (size * wings.height) / wings.width
    // Each half is squeezed towards the body to beat the wing
    const beat = Math.max(0.16, Math.pow(Math.abs(Math.cos(phase)), 0.83))
    const bias = 0.1 * Math.sin(phase)
    const leftWing = size * 0.5 * Math.max(0.14, beat + bias)
    const rightWing = size * 0.5 * Math.max(0.14, beat - bias)
    screen.save()
    screen.translate(x, y)
    screen.rotate(heading)
    screen.globalAlpha = 0.98
    screen.drawImage(wings, 0, 0, split, wings.height, -leftWing, -height * 0.51, leftWing, height)
    screen.drawImage(wings, split, 0, wings.width - split, wings.height, 0, -height * 0.51, rightWing, height)
    screen.drawImage(wings, split - 2, 0, 4, wings.height, -0.65, -height * 0.51, 1.3, height)
    screen.restore()
  }

  /** Mix the two grades either side of the time on screen into `base`. */
  function mix() {
    const [from, to, share] = gradeAt(shown)
    const a = raw[from]
    const b = raw[to]
    if (!base || !a || !b) return
    night = (from === "night" ? 1 - share : 0) + (to === "night" ? share : 0)
    if (from === to || share === 0) base.set(a)
    else if (share === 1) base.set(b)
    else for (let i = 0; i < base.length; i++) base[i] = a[i] + (b[i] - a[i]) * share
    mixed = true
  }

  /** The sun, the moon and the stars, dithered into the open sky of `out`. */
  function paintSky(out: Uint8ClampedArray, width: number, height: number, drifting: boolean) {
    const mask = open
    if (!options.sky || !mask) return
    const drift = drifting
      ? (Math.sin(clock * 0.34) * 11 + Math.sin(clock * 0.17) * 6) * (fit.w / 650)
      : 0
    // How open the sky is at a cell, with the clouds where they have drifted to
    const clear = (x: number, y: number) => {
      const here = mask[y * width + x]
      if (!drift) return here / 255
      const u = (x - fit.x) / fit.w
      const v = (y - fit.y) / fit.h
      const a = carried(u, v)
      const fromX = Math.round(x + drift * (0.6 + 0.4 * Math.sin(v * 4 + 1)))
      const fromY = Math.round(y + Math.sin(clock * 0.27 + u * 4) * 2.8 * a)
      if (fromX < 0 || fromX >= width || fromY < 0 || fromY >= height) return here / 255
      return (here + (mask[fromY * width + fromX] - here) * a) / 255
    }
    const put = (x: number, y: number, color: Rgb, amount: number) => {
      const i = (y * width + x) * 4
      for (let k = 0; k < 3; k++) out[i + k] += (color[k] - out[i + k]) * amount
    }
    const paper = inks?.light

    if (night > 0.02)
      for (const star of stars) {
        const glow = night * (0.56 + 0.44 * Math.sin(clock * star.rate + star.phase))
        if (glow < 0.2 || clear(star.x, star.y) < 0.6) continue
        put(star.x, star.y, paper ?? STAR, glow)
        if (!star.big) continue
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
          if (clear(star.x + dx, star.y + dy) > 0.6)
            put(star.x + dx, star.y + dy, paper ?? STAR, glow * 0.45)
      }

    const radius = Math.max(3.5, fit.w * 0.021)
    const reach = radius * 2.7
    const body = (angle: number, core: Rgb, halo: Rgb, strength: number, seas: boolean) => {
      // Raised a little, so each is still in the sky through its own twilight
      const lift = (Math.sin(angle) + 0.25) / 1.25
      if (lift < -0.25) return
      const cx = fit.x + (ORBIT.u - ORBIT.across * Math.cos(angle)) * fit.w
      const cy = fit.y + (ORBIT.v - ORBIT.up * lift) * fit.h
      const top = Math.max(0, Math.floor(cy - reach))
      const bottom = Math.min(height - 1, Math.ceil(cy + reach))
      const left = Math.max(0, Math.floor(cx - reach))
      const right = Math.min(width - 1, Math.ceil(cx + reach))
      for (let y = top; y <= bottom; y++)
        for (let x = left; x <= right; x++) {
          const dx = x + 0.5 - cx
          const dy = y + 0.5 - cy
          const distance = Math.hypot(dx, dy)
          if (distance > reach) continue
          const sky = clear(x, y)
          if (sky < 0.02) continue
          const threshold = (BAYER[(y % 8) * 8 + (x % 8)] + 0.5) / 64
          if (distance <= radius) {
            if (sky < threshold * 0.9) continue
            const sea =
              seas &&
              !paper &&
              (Math.hypot(dx + radius * 0.3, dy + radius * 0.22) < radius * 0.3 ||
                Math.hypot(dx - radius * 0.3, dy - radius * 0.34) < radius * 0.22)
            put(x, y, sea ? MOON_SEA : core, 1)
          } else {
            const fall = 1 - (distance - radius) / (reach - radius)
            if (fall * fall * strength * sky > threshold) put(x, y, halo, 0.82)
          }
        }
    }
    const sun = (shown - 0.25) * TAU
    const height01 = clamp(Math.sin(sun) * 1.5 + 0.1)
    body(
      sun,
      paper ?? blendRgb(SUN_LOW[0], SUN_HIGH[0], height01),
      paper ?? blendRgb(SUN_LOW[1], SUN_HIGH[1], height01),
      1,
      false
    )
    body(sun + Math.PI, paper ?? MOON[0], paper ?? MOON[1], 0.6, true)
  }

  /** The picture as it is now: graded, its clouds, trees and river moved, its sky lit. */
  function compose(still: boolean) {
    if (!base || !warpFrame || !warpContext || !warped) return null
    const original = base
    const width = canvas.width
    const height = canvas.height
    const out = warpFrame.data
    out.set(original)
    const scale = fit.w / 650
    const fill = (cell: Cell, dx: number, dy: number, glint = 0) => {
      const fromX = Math.round(cell.x + dx)
      const fromY = Math.round(cell.y + dy)
      // Past the edge there is nothing to borrow: the cell holds still, not smeared
      if (fromX < 0 || fromX >= width || fromY < 0 || fromY >= height) return
      const i = cell.p * 4
      const j = (fromY * width + fromX) * 4
      for (let k = 0; k < 3; k++)
        out[i + k] +=
          (original[j + k] - out[i + k] + glint * (k === 2 ? 1.27 : 1)) * cell.a
    }
    if (!still && options.clouds) {
      const drift = (Math.sin(clock * 0.34) * 11 + Math.sin(clock * 0.17) * 6) * scale
      for (const cell of regions[0])
        fill(
          cell,
          drift * (0.6 + 0.4 * Math.sin(cell.v * 4 + 1)),
          Math.sin(clock * 0.27 + cell.u * 4) * 2.8 * cell.a
        )
    }
    if (!still && options.trees) {
      for (const cell of regions[1]) {
        // The tops sway further than the trunks
        const weight = Math.pow(clamp((0.71 - cell.v) / 0.58), 1.2)
        const gust =
          Math.sin(clock * 1.13 + cell.u * 9) + 0.27 * Math.sin(clock * 2 + cell.v * 11)
        fill(cell, -7.3 * gust * weight * scale, weight * 2.4 * Math.sin(clock * 1.15 + cell.u * 8))
      }
    }
    if (!still && options.river) {
      const shine = options.ink ? 0 : 1 - 0.45 * night
      for (const cell of regions[2]) {
        const a = Math.sin(cell.v * 157 - clock * 5.4 + cell.u * 7)
        const b = Math.sin(cell.v * 94 - clock * 3.9 - cell.u * 19)
        const glint = shine * (Math.max(0, a * 0.66 + b * 0.34 - 0.06) * 59 - (1 - a) * 3)
        fill(cell, a * 3.5 + b * 1.3 + cell.slope * a * 0.72, -2.3 - a * 1.25, glint)
      }
    }
    paintSky(out, width, height, !still && options.clouds)
    warpContext.putImageData(warpFrame, 0, 0)
    return warped
  }

  /** Each butterfly wanders near its home, and circles the pointer when there is one. */
  function steer(dt: number, width: number, height: number) {
    const count = Math.round(clamp(options.butterflies, 0, flock.length))
    if (!count || !sprites.length) return
    const scale = Math.min(width, height)
    const size = clamp(scale * 0.091, 15, 33)
    const response = 1 - Math.exp(-dt * 2.4)
    const attraction = smooth(0.07, 0.94, cursor.intensity)
    for (const one of flock.slice(0, count)) {
      const t = clock * (0.22 + one.id * 0.018) + one.id * 1.73
      const angle = clock * (0.45 + one.id * 0.021) + (one.id * TAU) / flock.length
      const radius = ((31 + one.id * 8) * scale) / 350
      const orbitX = cursor.x + (Math.cos(angle) * radius) / width
      const orbitY = cursor.y + (Math.sin(angle) * radius * 0.62) / height
      const wanderX = one.homeX + 0.18 * Math.sin(t)
      const wanderY = one.homeY + 0.105 * Math.sin(t * 1.32 + one.id)
      const x = clamp(wanderX + (orbitX - wanderX) * attraction, 0.045, 0.955)
      const y = clamp(wanderY + (orbitY - wanderY) * attraction, 0.12, 0.89)
      const vx = (x - one.x) * width * 0.94
      const vy = (y - one.y) * height * 0.94
      const speed = Math.hypot(vx, vy) || 1
      const cap = clamp(scale * 0.1, 17, 38) * (0.87 + one.id * 0.045)
      const limit = Math.min(1, cap / speed)
      one.dx += (vx * limit - one.dx) * response
      one.dy += (vy * limit - one.dy) * response
      one.x = clamp(one.x + (one.dx / width) * dt, 0.045, 0.955)
      one.y = clamp(one.y + (one.dy / height) * dt, 0.12, 0.89)
      if (Math.abs(one.dx) + Math.abs(one.dy) > 0.35) {
        const towards = Math.atan2(one.dx, -one.dy)
        const delta = Math.atan2(Math.sin(towards - one.heading), Math.cos(towards - one.heading))
        one.heading += delta * (1 - Math.exp(-dt * 3.2))
      }
      drawButterfly(
        sprites[one.id],
        one.x * width,
        one.y * height + Math.sin(clock * 2.7 + one.id) * 2,
        size * (0.77 + 0.07 * one.id),
        clock * (9.1 + one.id * 0.66) + one.id * 2,
        one.heading
      )
    }
  }

  function draw(dt: number) {
    const width = canvas.width
    const height = canvas.height
    const still = motion.matches
    const asked = clamp(options.time)
    if (still || Math.abs(asked - shown) < 0.0005) {
      if (shown !== asked) mixed = false
      shown = asked
    } else {
      shown += (asked - shown) * (1 - Math.exp(-dt * 7))
      mixed = false
    }
    if (!mixed) mix()
    if (!still) clock += dt
    const picture = compose(still)
    if (!picture) return
    screen.globalAlpha = 1
    screen.drawImage(picture, 0, 0)
    if (still) return
    if (lightAge > 0) {
      lightAge -= dt
      if (lightAge <= 0) cursor.inside = false
    }
    const follow = 1 - Math.exp(-dt * 8)
    cursor.x += (cursor.tx - cursor.x) * follow
    cursor.y += (cursor.ty - cursor.y) * follow
    cursor.intensity +=
      ((cursor.inside ? 1 : 0) - cursor.intensity) *
      (1 - Math.exp(-dt * (cursor.inside ? 3 : 2)))
    if (options.light && lit && cursor.intensity > 0.006)
      reveal(
        lit,
        cursor.x * width,
        cursor.y * height,
        Math.max(24, Math.min(width * 0.19, height * 0.36)),
        cursor.intensity * (0.26 - 0.06 * night)
      )
    steer(dt, width, height)
  }

  function run() {
    if (!raf && !closed && ready && visible && !document.hidden && !motion.matches)
      raf = requestAnimationFrame(tick)
  }

  function tick(now: number) {
    raf = 0
    if (closed || !visible || document.hidden || motion.matches) {
      last = 0
      return
    }
    if (last && now - last < FRAME_MS && shown === clamp(options.time)) {
      run()
      return
    }
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60
    last = now
    draw(dt)
    run()
  }

  function loadImage(src: string) {
    ready = false
    image.onload = null
    image = new Image()
    image.crossOrigin = "anonymous"
    image.onload = () => {
      if (closed) return
      ready = true
      stale = true
      build()
      run()
    }
    image.src = src
  }

  function paintSprites() {
    if (!sprite.complete || !sprite.naturalWidth) return
    try {
      if (options.ink) {
        const wings = inkWings(sprite, toRgb(options.ink.dark), toRgb(options.ink.light))
        sprites = WING_HUES.map(() => wings)
      } else sprites = WING_HUES.map((hue) => tintWings(sprite, hue))
    } catch {
      // A sprite from another site without CORS headers cannot be recoloured
      sprites = []
    }
  }

  function loadSprite(src: string | undefined) {
    sprite.onload = null
    sprites = []
    if (!src) return
    sprite = new Image()
    sprite.crossOrigin = "anonymous"
    sprite.onload = () => {
      if (closed) return
      paintSprites()
      run()
    }
    sprite.src = src
  }

  const resizeObserver = new ResizeObserver(build)
  resizeObserver.observe(canvas)
  const viewObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) run()
    else last = 0
  })
  viewObserver.observe(canvas)

  const onMotion = () => {
    if (motion.matches) {
      cancelAnimationFrame(raf)
      raf = 0
      last = 0
      cursor.inside = false
      cursor.intensity = 0
      draw(0)
    } else run()
  }

  target.addEventListener("pointermove", move, { passive: true })
  target.addEventListener("pointerdown", move, { passive: true })
  target.addEventListener("pointerleave", leave)
  target.addEventListener("pointercancel", leave)
  document.addEventListener("visibilitychange", run)
  motion.addEventListener("change", onMotion)

  loadImage(options.image)
  loadSprite(options.butterfly)

  return {
    setOptions(next) {
      if (closed) return
      const before = options
      options = resolve({ ...options, ...next })
      if (options.butterfly !== before.butterfly) loadSprite(options.butterfly)
      if (options.image !== before.image) {
        loadImage(options.image)
        return
      }
      if (
        options.pixelSize !== before.pixelSize ||
        options.tones !== before.tones ||
        options.ink?.dark !== before.ink?.dark ||
        options.ink?.light !== before.ink?.light ||
        options.landscape !== before.landscape ||
        options.focusY !== before.focusY
      ) {
        stale = true
        paintSprites()
        build()
      }
      if (motion.matches) draw(0)
      else run()
    },
    destroy() {
      closed = true
      cancelAnimationFrame(raf)
      resizeObserver.disconnect()
      viewObserver.disconnect()
      target.removeEventListener("pointermove", move)
      target.removeEventListener("pointerdown", move)
      target.removeEventListener("pointerleave", leave)
      target.removeEventListener("pointercancel", leave)
      document.removeEventListener("visibilitychange", run)
      motion.removeEventListener("change", onMotion)
      image.onload = null
      sprite.onload = null
    },
  }
}
