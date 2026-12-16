// dither-blossom.tsx
// Still on the workbench (/prototype/tree): not in the catalog yet.
"use client"

import { forwardRef, useEffect, useImperativeHandle, useRef, type CSSProperties } from "react"

export type DitherBlossomPalette = "paper" | "day" | "dusk" | "night"
export type DitherBlossomTree = {
  /** Where the trunk stands, 0 (left) to 1 (right). */
  at: number
  /** Mirrored, so two trees do not look like one stamp. */
  flip?: boolean
  /** Its size against the drawing's own: 0.6 is a sapling, 1.4 an old tree. Smaller trees stand behind. */
  scale?: number
}

export type DitherBlossomOptions = {
  /** A different number shades the crown and scatters the meadow differently. */
  seed?: number
  /** Petals in the air for each tree, 0 to 80. */
  petals?: number
  /** The steady wind, -2 (hard left) to 2 (hard right). */
  wind?: number
  /** Someone sitting under the first tree. */
  character?: boolean
  palette?: DitherBlossomPalette
  trees?: readonly DitherBlossomTree[]
  /** Screen pixels per drawn pixel, at most. It drops on a narrow box. */
  pixelSize?: number
  /** A fixed scene width in drawn pixels (the original is 228). Leave out to fill the box. */
  artWidth?: number
  /** The scene's height in drawn pixels. A tree larger than the drawing needs more sky. */
  height?: number
  /** At night: a moon in the sky. */
  moon?: boolean
}

export type DitherBlossomHandle = { gust: (direction?: number) => void }

type Rgb = [number, number, number]

/** The drawing one tree was made on, and where its grass begins. */
const TILE = 228
const TILE_H = 179
const TILE_GROUND = 144
/** How much of the scene, at the foot, is meadow. */
const MEADOW = 35
/** Where the trunk meets the grass, in a tree's own tile. */
const FOOT = 90
const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
const bayer = (x: number, y: number) => (B[(y & 3) * 4 + (x & 3)] + 0.5) / 16
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

function hash(x: number, y: number, s = 1) {
  let n = Math.imul(x + 287, 374761393) ^ Math.imul(y + 471, 668265263) ^ Math.imul(s, 1442695041)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
function noise(x: number, y: number, s: number) {
  const a = Math.floor(x)
  const b = Math.floor(y)
  const u = x - a
  const v = y - b
  const t = u * u * (3 - 2 * u)
  const p = v * v * (3 - 2 * v)
  return lerp(lerp(hash(a, b, s), hash(a + 1, b, s), t), lerp(hash(a, b + 1, s), hash(a + 1, b + 1, s), t), p)
}

const hex = (h: string): Rgb => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rgb
const css = (c: Rgb) => `rgb(${c[0]},${c[1]},${c[2]})`
/** A colour moved part of the way towards another: how a palette is lit. */
const lit = (toward: string, amount: number) => {
  const to = hex(toward)
  return (h: string): Rgb => hex(h).map((value, i) => Math.round(lerp(value, to[i], amount))) as Rgb
}

const PINK = ["#a9536a", "#ba687c", "#ce8193", "#dc99a7", "#e9aeb8", "#f1c3c8", "#f6d3d3", "#f9e0dd", "#fff0ea"]
const FIELD = ["#a8d44c", "#acd64e", "#b0d850", "#b5db55", "#b9df58", "#c0e45d", "#c7e767"]
const SPECK = ["#a2d048", "#bde25d", "#c5e76d", "#b5dc55", "#c9e775"]
const BLADE = ["#8fbf3d", "#99cb41", "#a8d450", "#aed957"]
const FALLEN = ["#dc9eaa", "#e8b0b9", "#b36a7d", "#f2c4c6", "#d78697"]
const PETAL = ["#d586a0", "#efaeb9", "#f5c8cf", "#f8dbd5"]
const FLOWER = ["#ffe579", "#f8b9ba", "#a5e8f7", "#fff1b0"]
const FLOWER_EYE = ["#f4b534", "#df8c9f", "#64bbdd", "#e0c264"]

type Light = {
  sky: [string, string]
  bloom: (h: string) => Rgb
  field: (h: string) => Rgb
  wood: (h: string) => Rgb
  /** The small flowers in the grass, which keep more of their colour than the grass does. */
  flower: (h: string) => Rgb
  streak: string
  stars?: boolean
}
const same = lit("#000000", 0)
const LIGHTS: Record<DitherBlossomPalette, Light> = {
  // The drawing as it came: flat paper for a sky
  paper: { sky: ["#f8f8f8", "#f8f8f8"], bloom: same, field: same, wood: same, flower: same, streak: "255,255,255" },
  day: { sky: ["#d9eaff", "#fdeef2"], bloom: same, field: same, wood: same, flower: same, streak: "255,255,255" },
  dusk: {
    sky: ["#6f5f9c", "#f7a98d"],
    bloom: lit("#ff9a72", 0.16),
    field: lit("#5a4a7a", 0.4),
    wood: lit("#2a1830", 0.3),
    flower: lit("#5a4a7a", 0.12),
    streak: "255,236,220",
  },
  night: {
    sky: ["#141733", "#2d3157"],
    bloom: lit("#5a54a8", 0.3),
    field: lit("#16303f", 0.66),
    wood: lit("#1b1430", 0.4),
    flower: lit("#16303f", 0.08),
    streak: "200,214,255",
    stars: true,
  },
}

// Swept, overlapping boughs: x, y, half-width, half-height, turn, tone. Light falls from above and to the right.
const BLOOMS = [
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
].map(([x, y, a, b, r, c]) => ({ x, y, a, b, co: Math.cos(r), si: Math.sin(r), c }))
/** The first of these are behind the wood, the rest in front of it. */
const BEHIND = 22

type Point = [number, number]
type Context = CanvasRenderingContext2D

function poly(c: Context, points: Point[], color: Rgb) {
  c.fillStyle = css(color)
  c.beginPath()
  c.moveTo(...points[0])
  for (const point of points.slice(1)) c.lineTo(...point)
  c.closePath()
  c.fill()
}
function line(c: Context, points: Point[], width: number, color: Rgb) {
  c.strokeStyle = css(color)
  c.lineWidth = width
  c.lineJoin = "bevel"
  c.lineCap = "butt"
  c.beginPath()
  c.moveTo(...points[0])
  for (const point of points.slice(1)) c.lineTo(...point)
  c.stroke()
}

type TreeLayers = { back: HTMLCanvasElement; wood: HTMLCanvasElement; front: HTMLCanvasElement; sitter: HTMLCanvasElement | null }

/**
 * One tree on its own tile: blossom behind, wood, blossom in front, and
 * whoever sits under it. `scale` grows the tree, not its pixels: the boughs
 * are larger and the grain stays the same. `vary` moves and resizes the
 * boughs a little, so no two crowns have the same outline.
 */
function makeTree(doc: Document, seed: number, light: Light, sitter: boolean, flip: boolean, scale: number, vary: boolean): TreeLayers {
  const wide = Math.ceil(TILE * scale)
  const tall = Math.ceil(TILE_H * scale)
  const layer = (width = wide, height = tall) => {
    const canvas = doc.createElement("canvas")
    canvas.width = width
    canvas.height = height
    return canvas.getContext("2d") as Context
  }
  const pink = PINK.map(light.bloom)
  const blooms = BLOOMS.map((b, i) => {
    if (!vary) return b
    const r = (j: number) => hash(i, j, seed + 77)
    return { ...b, x: b.x + (r(1) - 0.5) * 11, y: b.y + (r(2) - 0.5) * 8, a: b.a * (0.82 + r(3) * 0.36), b: b.b * (0.82 + r(4) * 0.36) }
  })
  const foliage = (c: Context, isFront: boolean) => {
    const data = c.createImageData(wide, tall)
    for (let Y = Math.floor(8 * scale); Y < Math.min(tall, Math.ceil(132 * scale)); Y++)
      for (let X = Math.floor(18 * scale); X < Math.min(wide, Math.ceil(172 * scale)); X++) {
        // The bough is tested where this pixel falls on the drawing; the grain is the pixel's own
        const x = X / scale
        const y = Y / scale
        const n = noise(X / 5.5, Y / 5.5, seed)
        const d = noise(X / 2.1, Y / 2.1, seed + 14)
        const h = hash(X, Y, seed + 4)
        const edge = ((n - 0.5) * 0.53 + (d - 0.5) * 0.28 + (h - 0.5) * 0.22) / Math.sqrt(scale)
        let value = -20
        for (let i = isFront ? BEHIND : 0; i < (isFront ? blooms.length : BEHIND); i++) {
          const b = blooms[i]
          const dx = x - b.x
          const dy = y - b.y
          if (Math.abs(dx) > 40 || Math.abs(dy) > 30) continue
          const u = (dx * b.co + dy * b.si) / b.a
          const v = (-dx * b.si + dy * b.co) / b.b
          const shape = u * u + v * v
          if (shape > 1 + edge * 2.15) continue
          if (isFront && shape > 0.85 && h < 0.24) continue
          value = b.c - v * 1.5 + (n - 0.5) * 3.9 + (d - 0.5) * 1.5 + (h - 0.5) * 0.63 - Math.max(0, shape - 0.78) * 1.25
        }
        if (value === -20) continue
        const rgb = pink[clamp(Math.floor(value + bayer(X, Y)), 0, pink.length - 1)]
        data.data.set([rgb[0], rgb[1], rgb[2], 255], (Y * wide + X) * 4)
      }
    c.putImageData(data, 0, 0)
  }
  const back = layer()
  const front = layer()
  foliage(back, false)
  foliage(front, true)

  const c = layer()
  c.scale(scale, scale)
  const w = light.wood
  poly(c, [[79, 143], [84, 141], [86, 135], [88, 126], [88, 120], [90, 113], [90, 104], [88, 97], [85, 91], [81, 86], [79, 80], [82, 82], [87, 88], [90, 91], [91, 86], [92, 76], [94, 74], [93, 91], [94, 101], [96, 108], [100, 105], [105, 101], [109, 96], [111, 92], [116, 89], [117, 90], [113, 94], [111, 100], [108, 104], [112, 104], [117, 102], [118, 104], [111, 106], [106, 107], [102, 111], [98, 115], [96, 120], [96, 132], [97, 138], [101, 143], [94, 142], [92, 140], [91, 144], [88, 142], [84, 144]], w("#382320"))
  poly(c, [[84, 141], [88, 135], [90, 125], [90, 117], [92, 111], [92, 101], [94, 109], [96, 113], [94, 121], [94, 134], [96, 141], [93, 140], [91, 136], [89, 142]], w("#69453f"))
  poly(c, [[89, 139], [91, 125], [93, 116], [92, 129], [92, 137], [94, 141], [91, 139]], w("#80534a"))
  line(c, [[88, 93], [81, 88], [74, 86], [68, 82], [60, 80], [57, 77]], 1.25, w("#482827"))
  line(c, [[80, 88], [78, 81], [75, 79], [74, 73]], 1.25, w("#4b2a28"))
  line(c, [[93, 94], [97, 86], [100, 83], [101, 79], [104, 77]], 0.98, w("#55332d"))
  line(c, [[104, 106], [108, 97], [108, 92], [113, 87], [114, 84]], 1.3, w("#3d2424"))
  line(c, [[111, 87], [120, 84], [125, 85], [128, 84], [132, 86]], 1, w("#503131"))
  line(c, [[95, 63], [97, 57], [100, 55], [99, 51], [103, 45]], 1, w("#513331"))
  line(c, [[79, 57], [77, 51], [78, 48], [74, 45], [73, 40]], 1.25, w("#61413a"))
  line(c, [[74, 39], [75, 35], [73, 33]], 0.85, w("#67413b"))

  let seat: Context | null = null
  if (sitter) {
    // Whoever sits there stays their own size, whatever the tree's
    const s = (seat = layer(TILE, TILE_H))
    const rect = (color: string, ...boxes: [number, number, number, number][]) => {
      s.fillStyle = css(w(color))
      for (const box of boxes) s.fillRect(...box)
    }
    poly(s, [[101, 145], [121, 145], [122, 149], [101, 150], [99, 148]], light.field("#7fa842"))
    poly(s, [[103, 140], [105, 138], [115, 137], [118, 139], [120, 144], [118, 148], [102, 148], [101, 146]], w("#23303b"))
    poly(s, [[102, 146], [108, 145], [112, 146], [119, 145], [120, 148], [116, 149], [103, 149], [101, 148]], w("#45698a"))
    poly(s, [[104, 127], [107, 125], [114, 125], [117, 127], [117, 134], [115, 137], [105, 137], [103, 134]], w("#36271e"))
    poly(s, [[105, 129], [107, 127], [113, 128], [115, 130], [115, 135], [113, 137], [107, 137], [105, 135]], w("#b88259"))
    poly(s, [[108, 128], [113, 128], [115, 131], [114, 135], [109, 136], [106, 134], [106, 130]], w("#e1ae79"))
    poly(s, [[103, 132], [103, 127], [105, 125], [108, 125], [108, 124], [112, 125], [114, 124], [117, 125], [118, 127], [117, 130], [115, 129], [115, 128], [113, 129], [111, 128], [110, 129], [108, 128], [107, 130], [105, 129], [105, 132]], w("#26201c"))
    rect("#fcf3e2", [105, 131, 4, 2], [111, 131, 4, 2], [107, 134, 6, 1])
    rect("#425268", [105, 131, 1, 2], [112, 131, 1, 2], [109, 131, 2, 1])
    rect("#4e372a", [107, 135, 6, 1])
    rect("#d8a471", [102, 143, 2, 3], [117, 143, 2, 3])
    poly(s, [[103, 140], [117, 140], [118, 145], [117, 147], [104, 147], [102, 146]], w("#283746"))
    poly(s, [[104, 140], [116, 140], [117, 145], [104, 145]], w("#c3c4c5"))
    rect("#ece6dd", [104, 140, 12, 1], [103, 146, 15, 1])
    rect("#ef6132", [109, 142, 3, 3], [108, 143, 5, 1])
  }

  const turned = (source: Context | null) => {
    if (!source) return null
    if (!flip) return source.canvas
    const out = layer(source.canvas.width, source.canvas.height)
    out.translate(source.canvas.width, 0)
    out.scale(-1, 1)
    out.drawImage(source.canvas, 0, 0)
    return out.canvas
  }
  return {
    back: turned(back) as HTMLCanvasElement,
    wood: turned(c) as HTMLCanvasElement,
    front: turned(front) as HTMLCanvasElement,
    sitter: turned(seat),
  }
}

type Stand = DitherBlossomTree & { x0: number; y0: number; size: number; wide: number; seat: number; layers: TreeLayers }
type Petal = { x: number; y: number; a: number; f: number; v: number; p: number; b: number; d: number; i: number; tree: number }
type Blade = { x: number; y: number; n: number; p: number; flower: boolean; shade: number }

const DEFAULTS = {
  seed: 12,
  petals: 31,
  wind: 0.66,
  character: true,
  palette: "paper" as DitherBlossomPalette,
  trees: [{ at: 0.4 }] as readonly DitherBlossomTree[],
  pixelSize: 3,
  height: TILE_H,
  moon: true,
}

/**
 * Mount the scene on a canvas. It is as wide as the canvas's box allows, 179
 * drawn pixels tall, and returns what the host needs to drive and remove it.
 */
export function mountDitherBlossom(canvas: HTMLCanvasElement, options: DitherBlossomOptions = {}) {
  const found = canvas.getContext("2d", { alpha: false })
  const box = canvas.parentElement
  if (!found || !box) return { update() {}, gust() {}, destroy() {} }
  const c: Context = found
  const doc = canvas.ownerDocument
  const media = window.matchMedia("(prefers-reduced-motion: reduce)")
  let settings = { ...DEFAULTS, ...options }
  let W = TILE
  let H = TILE_H
  let GROUND = TILE_GROUND
  let stands: Stand[] = []
  let ground: HTMLCanvasElement | null = null
  let petals: Petal[] = []
  let grass: Blade[] = []
  let stopped = false
  let visible = true
  let raf = 0
  let last = 0
  let t = 0
  let gustNow = 0
  let wind = 0

  const running = () => !media.matches && visible && !doc.hidden && !stopped
  /** A point in a tree's own tile, on the canvas. */
  const place = (stand: Stand, x: number) => stand.x0 + (stand.flip ? stand.wide - 1 - x * stand.size : x * stand.size)
  const level = (stand: Stand, y: number) => stand.y0 + y * stand.size

  function measure() {
    const wide = box!.clientWidth || TILE
    const least = settings.artWidth ?? 150
    const px = Math.max(1, Math.min(settings.pixelSize, Math.floor(wide / least)))
    W = settings.artWidth ?? Math.ceil(wide / px)
    H = Math.round(clamp(settings.height, 120, 400))
    GROUND = H - MEADOW
    canvas.width = W
    canvas.height = H
    canvas.style.width = `${W * px}px`
    canvas.style.height = `${H * px}px`
    c.imageSmoothingEnabled = false
  }

  function build() {
    const seed = settings.seed | 0
    const light = LIGHTS[settings.palette]
    stands = settings.trees
      .map((tree, index) => {
        const size = clamp(tree.scale ?? 1, 0.4, 2)
        const wide = Math.ceil(TILE * size)
        const foot = Math.round(clamp(tree.at, 0, 1) * W)
        const aside = Math.round(12 * (size - 1))
        return {
          ...tree,
          size,
          wide,
          x0: foot - Math.round(tree.flip ? wide - 1 - FOOT * size : FOOT * size),
          y0: GROUND - Math.round(TILE_GROUND * size),
          seat: tree.flip ? foot - (TILE - 1 - FOOT) - aside : foot - FOOT + aside,
          layers: makeTree(doc, seed + index * 31, light, settings.character && index === 0, Boolean(tree.flip), size, index > 0),
        }
      })
      // Small ones first, so they stand behind
      .sort((a, b) => a.size - b.size)

    // The sky, dithered from one colour down to the other, then the meadow
    const sheet = doc.createElement("canvas")
    sheet.width = W
    sheet.height = H
    const g = sheet.getContext("2d") as Context
    const data = g.createImageData(W, H)
    const top = hex(light.sky[0])
    const foot = hex(light.sky[1])
    // A colour half-way between the two keeps the dither fine where they are far apart
    const mid = top.map((value, i) => Math.round((value + foot[i]) / 2)) as Rgb
    const field = FIELD.map(light.field)
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        let rgb: Rgb
        if (y < GROUND) {
          const depth = (y / GROUND) * 2
          rgb = depth < 1 ? (depth > bayer(x, y) * 0.9 + 0.05 ? mid : top) : depth - 1 > bayer(x, y) * 0.9 + 0.05 ? foot : mid
          if (light.stars && y < GROUND - 26) {
            const star = hash(x, y, seed + 51)
            if (star > 0.9985) rgb = [232, 236, 255]
            else if (star > 0.996) rgb = [112, 122, 170]
          }
        } else {
          const w = Math.floor(x / 4)
          const z = Math.floor((y - GROUND) / 2)
          const raw = 5.3 - (y - GROUND) * 0.161 + (noise(w / 11, z / 4, seed + 3) - 0.5) * 2.5 + (hash(w, z, seed + 2) - 0.5) * 0.45
          rgb = field[clamp(Math.round(raw), 0, 6)]
        }
        data.data.set([rgb[0], rgb[1], rgb[2], 255], (y * W + x) * 4)
      }
    g.putImageData(data, 0, 0)
    if (light.stars) {
      // A few stars large enough to be a cross, and the moon
      for (let i = 0; i < W / 38; i++) {
        const x = 3 + Math.floor(hash(i, 3, seed + 61) * (W - 6))
        const y = 4 + Math.floor(hash(i, 4, seed + 61) * (GROUND * 0.5))
        g.fillStyle = i % 3 === 0 ? "#f6ead0" : "#e6e6fb"
        g.fillRect(x - 1, y, 3, 1)
        g.fillRect(x, y - 1, 1, 3)
      }
      if (settings.moon) {
        const mx = Math.round(W * 0.82)
        const my = Math.round(GROUND * 0.2) + 6
        const r = 9
        g.fillStyle = "#f1e4c6"
        for (let dy = -r; dy <= r; dy++) {
          const half = Math.round(Math.sqrt(r * r - dy * dy) + 0.25)
          g.fillRect(mx - half, my + dy, half * 2 + 1, 1)
        }
        g.fillStyle = "#d3c8ce"
        g.fillRect(mx + 1, my - 4, 4, 2)
        g.fillRect(mx - 5, my + 2, 3, 2)
      }
    }
    const share = W / TILE
    const speck = SPECK.map(light.field)
    for (let i = 0; i < 385 * share; i++) {
      const x = Math.floor(hash(i, 5, seed) * W)
      const y = GROUND + 1 + Math.floor(hash(i, 9, seed) * (H - GROUND - 1))
      g.fillStyle = css(speck[i % 5])
      g.fillRect(x, y, i % 9 === 0 ? 3 : i % 3 === 0 ? 2 : 1, 1)
    }
    // Petals that have already fallen, thickest at the foot of each tree
    const fallen = FALLEN.map(light.bloom)
    stands.forEach((stand, index) => {
      for (let i = 0; i < 82 * stand.size; i++) {
        const x = 47 + hash(i, 2, seed + index) * 65
        const y = GROUND - 2 + Math.floor(hash(i, 7, seed + index) * 8)
        const near = 1 - Math.abs(x - 84) / 43
        if (hash(i, 6, seed + index) > near || (y > GROUND + 3 && i % 3 !== 0)) continue
        const wide = 1 + (i % 4)
        g.fillStyle = css(fallen[i % 5])
        g.fillRect(Math.floor(place(stand, x)) - (stand.flip ? wide - 1 : 0), y, wide, 1 + (i % 2))
      }
    })
    ground = sheet

    petals = stands.flatMap((stand, tree) =>
      Array.from({ length: 80 }, (_, i) => {
        const r = (j: number) => hash(i, j, seed + 16 + tree * 7)
        return { x: place(stand, 43 + r(0) * 108), y: level(stand, 22 + r(1) * 114), a: r(2) * 6.28, f: r(3) * 1.2 + 0.7, v: r(4) * 6 + 5, p: r(5) * 4, b: r(6), d: 0, i, tree }
      })
    )
    grass = Array.from({ length: Math.round(88 * share) }, (_, i) => {
      const r = (j: number) => hash(i, j, seed + 93)
      const deep = i % 3 === 2
      return {
        x: Math.floor(r(1) * W),
        y: deep ? GROUND + 4 + Math.floor(r(2) * 29) : GROUND + Math.floor(r(2) * 2),
        n: 1 + Math.floor(r(3) * (deep ? 3 : 4)),
        p: r(4) * 6.28,
        flower: r(6) < 0.27,
        shade: i % 4,
      }
    }).sort((a, b) => a.y - b.y)
  }

  /** A crown layer drawn in strips, each pushed further over the higher it is. */
  function crown(image: HTMLCanvasElement, stand: Stand, weight: number, phase: number) {
    const s = stand.size
    for (let y = Math.floor(8 * s); y < Math.ceil(132 * s); y += 3) {
      const k = Math.max(0, (134 * s - y) / (110 * s))
      const offset = Math.round((wind * 1.55 + Math.sin(t * 1.1 + (y / s) * 0.11 + phase) * 0.85) * k * weight)
      c.drawImage(image, 0, y, stand.wide, 3, stand.x0 + offset, stand.y0 + y, stand.wide, 3)
    }
  }

  function paint() {
    if (!ground) return
    const light = LIGHTS[settings.palette]
    c.drawImage(ground, 0, 0)
    stands.forEach((stand, index) => {
      crown(stand.layers.back, stand, 1, index * 1.7)
      c.drawImage(stand.layers.wood, stand.x0, stand.y0)
      crown(stand.layers.front, stand, 0.75, index * 1.7)
    })
    const blade = BLADE.map(light.field)
    const flower = FLOWER.map(light.flower)
    const eye = FLOWER_EYE.map(light.flower)
    for (const b of grass) {
      const dx = Math.round((wind * 0.71 + Math.sin(t * 2.1 + b.p) * 0.46) * b.n * 0.75)
      c.fillStyle = css(blade[b.shade])
      for (let i = 0; i < b.n; i++) c.fillRect(b.x + Math.round((dx * i) / b.n), b.y - i, 1, 1)
      if (b.flower) {
        const xx = b.x + dx
        const yy = b.y - b.n
        c.fillStyle = css(flower[b.shade])
        c.fillRect(xx - 1, yy, 3, 1)
        c.fillRect(xx, yy - 1, 1, 3)
        c.fillStyle = css(eye[b.shade])
        c.fillRect(xx, yy, 1, 1)
      }
    }
    for (const stand of stands) if (stand.layers.sitter) c.drawImage(stand.layers.sitter, stand.seat, GROUND - TILE_GROUND)

    const force = Math.abs(wind)
    if (force > 0.47 && !media.matches)
      for (let i = 0; i < Math.ceil((5 * W) / TILE); i++) {
        const x = ((i * 52 + t * (29 + (i % 5) * 2)) % (W + 36)) - 18
        const y = Math.round(GROUND * (0.3 + (i % 5) * 0.16) + Math.sin(t * 0.85 + i) * 3)
        c.fillStyle = `rgba(${light.streak},${Math.min(0.74, (force - 0.47) * 0.35)})`
        c.fillRect(Math.floor(wind >= 0 ? x : W - x), y, 5 + (i % 3) * 3, 1)
      }

    const tones = PETAL.map(light.bloom)
    const count = clamp(Math.round(settings.petals), 0, 80)
    for (const p of petals) {
      if (p.i >= count) continue
      const x = Math.round(p.x)
      const y = Math.round(p.y)
      const turn = Math.sin(p.a)
      c.fillStyle = css(tones[p.b < 0.26 ? 0 : p.b < 0.56 ? 1 : p.b < 0.82 ? 2 : 3])
      if (p.b < 0.28 && Math.abs(turn) > 0.37) {
        c.fillRect(x, y, 2, 1)
        c.fillRect(x + (turn > 0 ? 1 : 0), y + 1, 1, 1)
      } else c.fillRect(x, y, Math.abs(turn) > 0.68 && p.b < 0.8 ? 2 : 1, 1)
    }
  }

  function tick(ms: number) {
    raf = 0
    if (!running()) return
    // About 30 frames a second: the pixels are large, so more is wasted
    if (last && ms - last < 30) {
      raf = requestAnimationFrame(tick)
      return
    }
    const dt = last ? Math.min(0.05, (ms - last) / 1000) : 0
    last = ms
    t += dt
    gustNow *= Math.exp(-1.1 * dt)
    const target = clamp(settings.wind, -2, 2) * (0.81 + Math.sin(t * 0.79) * 0.33 + Math.sin(t * 0.33 + 1) * 0.24) + gustNow
    wind = lerp(wind, target, 1 - Math.exp(-3.4 * dt))
    const count = clamp(Math.round(settings.petals), 0, 80)
    const seed = settings.seed | 0
    for (const p of petals) {
      if (p.i >= count) continue
      p.a += dt * p.f * 3
      p.x += dt * (2.8 + wind * 15 + Math.sin(t * 1.9 + p.p) * 4.1)
      p.y += dt * (p.v + Math.sin(p.a) * 2.25)
      if (p.y > GROUND + 2 + (p.i % 11) || p.x > W + 9 || p.x < -9) {
        // Back into the crown it came from
        const n = ++p.d
        const stand = stands[p.tree]
        const from = 28 + hash(n, p.i, seed + 9) * 74
        p.y = level(stand, from)
        p.x = place(stand, 54 + (from - 28) * 0.32 + hash(p.i, n, seed) * 63)
      }
    }
    paint()
    raf = requestAnimationFrame(tick)
  }

  function sync() {
    if (running() && !raf) {
      last = 0
      raf = requestAnimationFrame(tick)
    } else if (!running() && raf) {
      cancelAnimationFrame(raf)
      raf = 0
      last = 0
    }
  }
  const redraw = () => {
    measure()
    build()
    paint()
    sync()
  }
  const onMotion = () => {
    paint()
    sync()
  }
  // Sweeping the pointer across pushes the air the way it went
  const onPointer = (event: PointerEvent) => {
    if (event.pointerType === "mouse" && running()) gustNow = clamp(gustNow + event.movementX * 0.012, -3.5, 3.5)
  }

  let width = 0
  const resizer = new ResizeObserver(() => {
    if (box.clientWidth === width) return
    width = box.clientWidth
    redraw()
  })
  resizer.observe(box)
  const viewer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  })
  viewer.observe(canvas)
  media.addEventListener("change", onMotion)
  doc.addEventListener("visibilitychange", sync)
  canvas.addEventListener("pointermove", onPointer)
  width = box.clientWidth
  redraw()

  return {
    update(next: DitherBlossomOptions) {
      if (stopped) return
      const before = settings
      settings = { ...DEFAULTS, ...next }
      const rebuilt = (["seed", "palette", "character", "trees", "pixelSize", "artWidth", "height", "moon"] as const).some(
        (key) => JSON.stringify(before[key]) !== JSON.stringify(settings[key])
      )
      if (rebuilt) redraw()
      else {
        paint()
        sync()
      }
    },
    gust(direction = 1) {
      if (running()) gustNow = clamp(gustNow + Math.sign(direction || 1) * 1.72, -3.5, 3.5)
    },
    destroy() {
      stopped = true
      sync()
      resizer.disconnect()
      viewer.disconnect()
      media.removeEventListener("change", onMotion)
      doc.removeEventListener("visibilitychange", sync)
      canvas.removeEventListener("pointermove", onPointer)
    },
  }
}

export type DitherBlossomProps = DitherBlossomOptions & {
  /** What the picture shows, for someone who cannot see it. */
  label?: string
  className?: string
  style?: CSSProperties
}

/**
 * A cherry tree in dithered pixel art, on a meadow, in a breeze: the crown
 * sways in strips, petals fall and are carried off, and the grass bends.
 * Nothing is an image file. Honors `prefers-reduced-motion` with a still frame.
 */
export const DitherBlossom = forwardRef<DitherBlossomHandle, DitherBlossomProps>(function DitherBlossom(
  { label = "A pixel-art cherry tree in blossom on a meadow, petals falling in the wind.", className, style, ...options },
  ref
) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<ReturnType<typeof mountDitherBlossom> | null>(null)
  const latest = useRef(options)
  latest.current = options

  useEffect(() => {
    if (!canvas.current) return
    const mounted = mountDitherBlossom(canvas.current, latest.current)
    scene.current = mounted
    return () => mounted.destroy()
  }, [])

  const key = JSON.stringify(options)
  useEffect(() => {
    scene.current?.update(latest.current)
  }, [key])

  useImperativeHandle(ref, () => ({ gust: (direction) => scene.current?.gust(direction) }), [])

  return (
    <div
      className={className}
      style={{ display: "flex", justifyContent: "center", overflow: "hidden", width: "100%", background: LIGHTS[options.palette ?? "paper"].sky[1], ...style }}
    >
      <canvas ref={canvas} role="img" aria-label={label} style={{ display: "block", flex: "none", imageRendering: "pixelated" }} />
    </div>
  )
})
