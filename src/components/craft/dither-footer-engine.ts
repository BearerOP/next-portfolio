// dither-footer-engine.ts
// The canvas behind DitherFooter: a picture redrawn as ordered-dither pixels,
// with drifting clouds, swaying trees, a running river, a patch of light under
// the pointer and butterflies that gather around it. No dependencies.

export type DitherPalette = "day" | "dusk" | "night"

/** Two colours for a one-ink print: any CSS colour. */
export type DitherInk = { dark: string; light: string }

export type DitherSceneOptions = {
  /** The picture to dither. */
  image: string
  /** A sprite of one butterfly, wings open, seen from above. Leave out for none. */
  butterfly?: string
  palette?: DitherPalette
  /** Screen pixels per dither cell, 1 to 6. */
  pixelSize?: number
  /** Levels per colour channel. Leave out for the palette's own. */
  tones?: number
  /** Print in two colours instead of full colour. */
  ink?: DitherInk
  /** How many butterflies, 0 to 5. */
  butterflies?: number
  clouds?: boolean
  trees?: boolean
  river?: boolean
  /** A patch of daylight that follows the pointer. */
  light?: boolean
  /**
   * The clouds, trees and river are mapped to the bundled picture.
   * Set false for a picture of your own: it is dithered and lit, but holds still.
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

const GRADES: Record<DitherPalette, Grade> = {
  day: [1.02, 1, 0.97, 4, 3, 4, 10],
  dusk: [1.12, 0.79, 0.91, 17, 0, 15, 9],
  night: [0.42, 0.52, 0.83, 2, 4, 25, 9],
}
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
  palette: "day",
  pixelSize: DEFAULT_PIXEL_SIZE,
  butterflies: DEFAULT_BUTTERFLIES,
  clouds: true,
  trees: true,
  river: true,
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
  let current = options.palette
  let prior = current
  let blend = 1
  let colors: Partial<Record<DitherPalette | "light", HTMLCanvasElement>> = {}
  let raw: Partial<Record<DitherPalette, Uint8ClampedArray>> = {}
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
      const base = layer(width, height)
      const baseContext = base.getContext("2d", { willReadFrequently: true })!
      fit = cover(baseContext, image, width, height, options.focusY)
      let data: Uint8ClampedArray
      try {
        data = baseContext.getImageData(0, 0, width, height).data
      } catch {
        // A picture from another site without CORS headers cannot be read
        return
      }
      const ink = options.ink
        ? { dark: toRgb(options.ink.dark), light: toRgb(options.ink.light) }
        : null
      colors = {}
      raw = {}
      for (const name of Object.keys(GRADES) as DitherPalette[]) {
        const graded = quantise(data, width, height, GRADES[name], options.tones, ink)
        colors[name] = graded
        raw[name] = graded.getContext("2d")!.getImageData(0, 0, width, height).data
      }
      colors.light = quantise(data, width, height, LIGHT, options.tones, ink)
      regions = options.landscape
        ? mapLandscape(width, height, data, fit)
        : [[], [], []]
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

  /** The palette with its clouds, trees and river moved to where they are now. */
  function moving(name: DitherPalette) {
    const original = raw[name]
    if (!original || !warpFrame || !warpContext || !warped) return colors[name]!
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
    if (options.clouds) {
      const drift = (Math.sin(clock * 0.34) * 11 + Math.sin(clock * 0.17) * 6) * scale
      for (const cell of regions[0])
        fill(
          cell,
          drift * (0.6 + 0.4 * Math.sin(cell.v * 4 + 1)),
          Math.sin(clock * 0.27 + cell.u * 4) * 2.8 * cell.a
        )
    }
    if (options.trees) {
      for (const cell of regions[1]) {
        // The tops sway further than the trunks
        const weight = Math.pow(clamp((0.71 - cell.v) / 0.58), 1.2)
        const gust =
          Math.sin(clock * 1.13 + cell.u * 9) + 0.27 * Math.sin(clock * 2 + cell.v * 11)
        fill(cell, -7.3 * gust * weight * scale, weight * 2.4 * Math.sin(clock * 1.15 + cell.u * 8))
      }
    }
    if (options.river) {
      const shine = options.ink ? 0 : name === "night" ? 0.55 : 1
      for (const cell of regions[2]) {
        const a = Math.sin(cell.v * 157 - clock * 5.4 + cell.u * 7)
        const b = Math.sin(cell.v * 94 - clock * 3.9 - cell.u * 19)
        const glint = shine * (Math.max(0, a * 0.66 + b * 0.34 - 0.06) * 59 - (1 - a) * 3)
        fill(cell, a * 3.5 + b * 1.3 + cell.slope * a * 0.72, -2.3 - a * 1.25, glint)
      }
    }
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
    const still = colors[current]
    if (!still) return
    const width = canvas.width
    const height = canvas.height
    screen.globalAlpha = 1
    if (motion.matches) {
      screen.drawImage(still, 0, 0)
      return
    }
    clock += dt
    blend = Math.min(1, blend + dt * 2)
    if (blend < 1) {
      const from = colors[prior]
      if (from) screen.drawImage(from, 0, 0)
      screen.globalAlpha = blend * blend * (3 - 2 * blend)
    }
    screen.drawImage(moving(current), 0, 0)
    screen.globalAlpha = 1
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
    if (options.light && colors.light && cursor.intensity > 0.006)
      reveal(
        colors.light,
        cursor.x * width,
        cursor.y * height,
        Math.max(24, Math.min(width * 0.19, height * 0.36)),
        cursor.intensity * (current === "night" ? 0.2 : 0.26)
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
    if (last && now - last < FRAME_MS && blend === 1) {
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
      blend = 1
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
      if (options.palette !== current) {
        prior = current
        current = options.palette
        blend = motion.matches ? 1 : 0
      }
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
