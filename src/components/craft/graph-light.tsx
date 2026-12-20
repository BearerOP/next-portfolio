// graph-light.tsx
"use client"

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react"

/*
 * Graph Light: a line chart lit from inside. As the line draws in, a light
 * runs along it (a bright front with a fading trail); afterwards a pool of
 * light follows the point being read under the pointer.
 *
 * The chart itself is SVG. Over it sits one WebGL canvas that only adds
 * light: it is fed a mask of the chart (the line's core, a blurred glow round
 * it, and the fill under it, one per colour channel) and lights the mask
 * where the front or the pointer is. On a dark sheet the light is added to
 * what is under it (`plus-lighter`); on a light one it is laid over it.
 */

export type GraphLightPalette = readonly [string, string, string, string]

export const GRAPH_LIGHT_PALETTES = {
  /** Warm: orange, rose, yellow, pink. */
  ember: ["#ff7a1a", "#ff3d7f", "#ffc23c", "#ff6fb0"],
  /** Blue, violet, pink, orange. */
  siri: ["#3b82f6", "#8b5cf6", "#ec4899", "#f97316"],
  /** Cyan, green, violet, blue. */
  aurora: ["#22d3ee", "#34d399", "#a78bfa", "#60a5fa"],
} as const satisfies Record<string, GraphLightPalette>

export type GraphLightSeries = {
  name: string
  values: readonly number[]
  /** The line's colour: any CSS colour, or "palette" for the palette run along the line. */
  stroke?: string
  /** Drawn dashed, so two series read apart without colour. */
  dashed?: boolean
}

export type GraphLightProps = {
  /** One label per point, shown in the readout and the pill under the crosshair. */
  labels: readonly string[]
  series: readonly GraphLightSeries[]
  height?: number
  palette?: keyof typeof GRAPH_LIGHT_PALETTES | GraphLightPalette
  /** Overall strength of the light. */
  intensity?: number
  /** Width of the bright front, in px. */
  band?: number
  /** Length of the afterglow behind the front, in px. */
  trail?: number
  /** How much of the fill under the line is lit, 0 to 1. */
  wash?: number
  /** Draw the light through a dot screen of this cell size in px; 0 for smooth light. */
  halftone?: number
  /** Radius of the pool of light under the pointer, in px. */
  hoverRadius?: number
  /** How long the line takes to draw in, in ms. */
  duration?: number
  /** How long the trail takes to fade once the line is in, in ms. */
  linger?: number
  /** Formats a value in the readout. */
  format?: (value: number) => string
  /** The card beside the crosshair with the point's figures; off when the page shows them itself. */
  readout?: boolean
  /** The date pill under the crosshair. */
  pill?: boolean
  /** A table of the figures for screen readers; off when the page has its own. */
  table?: boolean
  /** Called with the index of the point being read, and null when the pointer leaves. */
  onActive?: (index: number | null) => void
  /** Change it to play the reveal again. */
  replay?: number
  className?: string
  style?: CSSProperties
}

/** Room above the plot for the light, and below it for the pill. */
const PAD_TOP = 14
const PAD_BOTTOM = 36
const PAD_TIGHT = 6
/** The card sits this far from the crosshair, and flips to its left when it would run out of room. */
const CARD_GAP = 14
const CARD_ROOM = 190
/** The canvas reaches past the plot by this much, so the glow is not cut at the edges. */
const BLEED = 28
const GLOW = 10

/** Points through a smooth curve that never overshoots (monotone in x). */
function curve(xs: readonly number[], ys: readonly number[]) {
  const n = xs.length
  // Not measured yet, or every point in one place: nothing to draw
  if (n === 0 || xs[n - 1] - xs[0] <= 0) return ""
  if (n === 1) return `M${xs[0]},${ys[0]}`
  const slopes: number[] = []
  for (let i = 0; i < n - 1; i++) slopes.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]))
  const tangents = xs.map((_, i) =>
    i === 0 ? slopes[0] : i === n - 1 ? slopes[n - 2] : slopes[i - 1] * slopes[i] <= 0 ? 0 : (slopes[i - 1] + slopes[i]) / 2
  )
  for (let i = 0; i < n - 1; i++) {
    if (slopes[i] === 0) {
      tangents[i] = tangents[i + 1] = 0
      continue
    }
    const a = tangents[i] / slopes[i]
    const b = tangents[i + 1] / slopes[i]
    const s = a * a + b * b
    if (s > 9) {
      const t = 3 / Math.sqrt(s)
      tangents[i] = t * a * slopes[i]
      tangents[i + 1] = t * b * slopes[i]
    }
  }
  let d = `M${xs[0]},${ys[0]}`
  for (let i = 0; i < n - 1; i++) {
    const dx = (xs[i + 1] - xs[i]) / 3
    d += `C${xs[i] + dx},${ys[i] + tangents[i] * dx},${xs[i + 1] - dx},${ys[i + 1] - tangents[i + 1] * dx},${xs[i + 1]},${ys[i + 1]}`
  }
  return d
}

const VERTEX = `
attribute vec2 a;
varying vec2 v;
void main(){ v = a * 0.5 + 0.5; gl_Position = vec4(a, 0.0, 1.0); }`

const FRAGMENT = `
precision highp float;
varying vec2 v;
uniform sampler2D uMask;
uniform vec2 uSize;
uniform float uFront, uBand, uTrail, uSettle, uTime, uIntensity, uWash, uHalftone, uHoverR, uCore;
uniform vec3 uHover;
uniform vec3 uC0, uC1, uC2, uC3;

vec3 palette(float t){
  t = fract(t) * 4.0;
  if (t < 1.0) return mix(uC0, uC1, t);
  if (t < 2.0) return mix(uC1, uC2, t - 1.0);
  if (t < 3.0) return mix(uC2, uC3, t - 2.0);
  return mix(uC3, uC0, t - 3.0);
}

void main(){
  vec2 uv = vec2(v.x, 1.0 - v.y);
  vec2 p = uv * uSize;
  float d = uFront - p.x;

  // The front wavers a little as it passes, so it reads as light rather than a wipe
  float near = exp(-(d * d) / (uBand * uBand * 9.0));
  float wobble = (sin(p.y * 0.09 + uTime * 7.0) + 0.6 * sin(p.y * 0.21 - uTime * 11.0)) * 3.0 * near;
  vec4 m = texture2D(uMask, vec2(uv.x + wobble / uSize.x, uv.y));

  float front = exp(-(d * d) / (uBand * uBand));
  float trail = d > 0.0 ? exp(-d / uTrail) : 0.0;
  float reveal = (front * 1.7 + trail * 0.75) * (1.0 - uSettle);

  vec2 h = p - uHover.xy;
  float pool = uHover.z * exp(-dot(h, h) / (uHoverR * uHoverR));

  float energy = reveal + pool * 1.25;
  float shape = m.r + m.g * 0.8 + m.b * uWash * 0.55;
  float light = shape * energy * uIntensity;

  vec3 colour = palette(p.x / uSize.x * 0.85 + p.y / uSize.y * 0.15 - uTime * 0.09);
  // The line's core runs hot towards white where the light is strongest
  colour = mix(colour, vec3(1.0), clamp(m.r * energy * uCore, 0.0, 0.85));

  if (uHalftone > 0.0) {
    vec2 cell = mod(p, uHalftone) - uHalftone * 0.5;
    float r = length(cell) / (uHalftone * 0.5);
    light = step(r, sqrt(clamp(light, 0.0, 1.0)) * 1.15) * min(light * 1.6 + 0.25, 1.0) * step(0.02, light);
  }

  float a = clamp(light, 0.0, 1.0);
  gl_FragColor = vec4(colour * a, a);
}`

/**
 * A CSS colour as 0..1 RGB. It is resolved where the chart is first (so
 * `hsl(var(--token))` works), then read through a 1px canvas.
 */
function rgb(colour: string, probe: CanvasRenderingContext2D, host: Element): [number, number, number] {
  const swatch = document.createElement("span")
  swatch.style.color = colour
  host.appendChild(swatch)
  const resolved = getComputedStyle(swatch).color
  swatch.remove()
  probe.clearRect(0, 0, 1, 1)
  probe.fillStyle = "#000"
  probe.fillStyle = resolved
  probe.fillRect(0, 0, 1, 1)
  const data = probe.getImageData(0, 0, 1, 1).data
  return [data[0] / 255, data[1] / 255, data[2] / 255]
}

type Renderer = {
  draw: (u: { front: number; settle: number; time: number; hover: [number, number, number] }) => void
  mask: (paint: (ctx: CanvasRenderingContext2D) => void) => void
  dispose: () => void
}

function createRenderer(
  canvas: HTMLCanvasElement,
  size: { w: number; h: number; dpr: number },
  settings: { palette: GraphLightPalette; band: number; trail: number; intensity: number; wash: number; halftone: number; hoverRadius: number; core: number }
): Renderer | null {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false })
  if (!gl) return null
  const shader = (type: number, source: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, source)
    gl.compileShader(s)
    return s
  }
  const program = gl.createProgram()!
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX))
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT))
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)

  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const at = gl.getAttribLocation(program, "a")
  gl.enableVertexAttribArray(at)
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)

  const u = (name: string) => gl.getUniformLocation(program, name)
  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!
  settings.palette.forEach((colour, i) => gl.uniform3fv(u(`uC${i}`), rgb(colour, probe, canvas.parentElement ?? document.body)))
  gl.uniform2f(u("uSize"), size.w, size.h)
  gl.uniform1f(u("uBand"), settings.band)
  gl.uniform1f(u("uTrail"), settings.trail)
  gl.uniform1f(u("uIntensity"), settings.intensity)
  gl.uniform1f(u("uWash"), settings.wash)
  gl.uniform1f(u("uHalftone"), settings.halftone)
  gl.uniform1f(u("uHoverR"), settings.hoverRadius)
  gl.uniform1f(u("uCore"), settings.core)

  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)

  const surface = document.createElement("canvas")
  surface.width = Math.round(size.w * size.dpr)
  surface.height = Math.round(size.h * size.dpr)
  const ctx = surface.getContext("2d")!

  return {
    mask(paint) {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.globalCompositeOperation = "source-over"
      ctx.filter = "none"
      ctx.fillStyle = "#000"
      ctx.fillRect(0, 0, surface.width, surface.height)
      ctx.setTransform(size.dpr, 0, 0, size.dpr, 0, 0)
      ctx.globalCompositeOperation = "lighter"
      paint(ctx)
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, surface)
    },
    draw({ front, settle, time, hover }) {
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform1f(u("uFront"), front)
      gl.uniform1f(u("uSettle"), settle)
      gl.uniform1f(u("uTime"), time)
      gl.uniform3f(u("uHover"), hover[0], hover[1], hover[2])
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose() {
      gl.deleteTexture(texture)
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    },
  }
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)

export function GraphLight({
  labels,
  series,
  height = 260,
  palette = "ember",
  intensity = 1,
  band = 28,
  trail = 160,
  wash = 0.5,
  halftone = 0,
  hoverRadius = 90,
  duration = 1800,
  linger = 900,
  format = (value) => value.toLocaleString("en-US"),
  readout = true,
  pill = true,
  table = true,
  onActive,
  replay = 0,
  className,
  style,
}: GraphLightProps) {
  const id = useId().replace(/:/g, "")
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [width, setWidth] = useState(0)
  const [active, setActive] = useState<number | null>(null)
  const [front, setFront] = useState(-BLEED)
  const colours = typeof palette === "string" ? GRAPH_LIGHT_PALETTES[palette] : palette
  const top = PAD_TOP
  const bottom = pill ? PAD_BOTTOM : PAD_TIGHT

  // Everything the light reads each frame, kept out of React so the loop does not re-render
  const live = useRef({ start: 0, done: 0, front: -BLEED, hover: { x: 0, y: 0, tx: 0, ty: 0, on: 0, want: 0 } })
  // What was last drawn in: only new data or a replay plays the reveal again, not a new setting or size
  const played = useRef<{ labels: readonly string[]; series: readonly GraphLightSeries[]; replay: number } | null>(null)

  useLayoutEffect(() => {
    const element = root.current
    if (!element) return
    const measure = () => setWidth(element.clientWidth)
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(element)
    return () => watch.disconnect()
  }, [])

  const geometry = useMemo(() => {
    const count = labels.length
    const max = Math.max(1, ...series.flatMap((one) => one.values)) * 1.15
    const plot = height - top - bottom
    const xs = labels.map((_, i) => (count < 2 ? width / 2 : (i / (count - 1)) * width))
    const lines = series.map((one) => {
      const ys = one.values.map((value) => top + plot - (value / max) * plot)
      const line = curve(xs, ys)
      return { ...one, ys, line, area: line && `${line}L${xs[count - 1]},${height - bottom}L${xs[0]},${height - bottom}Z` }
    })
    const grid = [0.25, 0.5, 0.75, 1].map((share) => top + plot - share * plot)
    return { xs, lines, grid, top, base: height - bottom }
  }, [labels, series, width, height, top, bottom])

  // The light: built for the chart's size and settings, with its mask painted from the chart's own paths
  useEffect(() => {
    const element = canvas.current
    if (!element || width === 0) return
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const size = { w: width + BLEED * 2, h: height + BLEED * 2, dpr }
    element.width = Math.round(size.w * dpr)
    element.height = Math.round(size.h * dpr)

    const readCore = () => Number(getComputedStyle(element).getPropertyValue("--gl-core")) || 0
    let renderer = createRenderer(element, size, { palette: colours, band, trail, intensity, wash, halftone, hoverRadius, core: readCore() })
    if (!renderer) return

    const paint = (r: Renderer) =>
      r.mask((ctx) => {
        ctx.translate(BLEED, BLEED)
        for (const one of geometry.lines) {
          const line = new Path2D(one.line)
          const area = new Path2D(one.area)
          const fill = ctx.createLinearGradient(0, geometry.top, 0, geometry.base)
          fill.addColorStop(0, "rgba(0,0,255,0.9)")
          fill.addColorStop(1, "rgba(0,0,255,0)")
          ctx.fillStyle = fill
          ctx.fill(area)
          ctx.filter = `blur(${GLOW * 0.6}px)`
          ctx.strokeStyle = "rgb(0,255,0)"
          ctx.lineWidth = GLOW * 0.9
          ctx.stroke(line)
          ctx.filter = "none"
          ctx.strokeStyle = "rgb(255,0,0)"
          ctx.lineWidth = 2
          ctx.stroke(line)
        }
      })
    paint(renderer)

    const state = live.current
    const born = performance.now()
    let frame = 0
    const tick = (now: number) => {
      frame = 0
      const r = renderer
      if (!r) return
      let moving = false
      // The front: from just before the plot to just past it
      let settle = 1
      if (!still && state.start) {
        const t = Math.min(1, (now - state.start) / duration)
        state.front = -BLEED + easeInOut(t) * (width + BLEED * 2)
        if (t < 1) moving = true
        else {
          if (!state.done) state.done = now
          settle = easeOut(Math.min(1, (now - state.done) / linger))
          if (settle < 1) moving = true
        }
        if (t < 1) settle = 0
      } else state.front = width + BLEED
      // The pool under the pointer glides to its point and fades in and out
      const h = state.hover
      const glide = still ? 1 : 0.22
      h.x += (h.tx - h.x) * glide
      h.y += (h.ty - h.y) * glide
      h.on += (h.want - h.on) * (still ? 1 : 0.14)
      if (Math.abs(h.tx - h.x) + Math.abs(h.ty - h.y) > 0.3 || Math.abs(h.want - h.on) > 0.01) moving = true
      if (h.on > 0.01 && !still) moving = true // the light keeps shifting hue while it is there
      setFront(state.front)
      r.draw({ front: state.front + BLEED, settle, time: (now - born) / 1000, hover: [h.x + BLEED, h.y + BLEED, h.on] })
      if (moving) frame = requestAnimationFrame(tick)
    }
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick)
    }
    ;(element as HTMLCanvasElement & { __wake?: () => void }).__wake = wake

    // Play the reveal once the chart is on screen
    const last = played.current
    const again = !last || last.labels !== labels || last.series !== series || last.replay !== replay
    played.current = { labels, series, replay }
    if (again) {
      state.start = 0
      state.done = 0
    }
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || state.start) return
        state.start = performance.now()
        wake()
      },
      { threshold: 0.4 }
    )
    seen.observe(element)
    wake()

    // A theme change flips the blend and the white core
    const theme = new MutationObserver(() => {
      renderer?.dispose()
      renderer = createRenderer(element, size, { palette: colours, band, trail, intensity, wash, halftone, hoverRadius, core: readCore() })
      if (renderer) paint(renderer)
      wake()
    })
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] })

    return () => {
      cancelAnimationFrame(frame)
      seen.disconnect()
      theme.disconnect()
      renderer?.dispose()
    }
  }, [geometry, width, height, colours, band, trail, intensity, wash, halftone, hoverRadius, duration, linger, replay, labels, series])

  const point = (index: number | null) => {
    const h = live.current.hover
    if (index === null) {
      h.want = 0
    } else {
      const first = geometry.lines[0]
      h.tx = geometry.xs[index]
      h.ty = first?.ys[index] ?? 0
      if (h.on < 0.02) {
        h.x = h.tx
        h.y = h.ty
      }
      h.want = 1
    }
    ;(canvas.current as (HTMLCanvasElement & { __wake?: () => void }) | null)?.__wake?.()
  }

  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - box.left
    const count = labels.length
    const index = Math.max(0, Math.min(count - 1, Math.round((x / Math.max(1, width)) * (count - 1))))
    if (index !== active) onActive?.(index)
    setActive(index)
    point(index)
  }

  const revealed = Math.max(0, front)
  const at =
    active === null
      ? null
      : { x: geometry.xs[active], y: Math.min(...geometry.lines.map((one) => one.ys[active])), label: labels[active] }
  const flip = at ? at.x + CARD_GAP + CARD_ROOM > width : false

  return (
    <div
      ref={root}
      className={className ? `gl ${className}` : "gl"}
      style={{ height, ...style }}
      onPointerMove={onMove}
      onPointerDown={onMove}
      onPointerLeave={() => {
        setActive(null)
        onActive?.(null)
        point(null)
      }}
    >
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <svg className="gl__svg" width={width} height={height} aria-hidden="true">
        <defs>
          <linearGradient id={`${id}-run`} x1="0" x2="1" y1="0" y2="0">
            {colours.map((colour, i) => (
              <stop key={i} offset={i / (colours.length - 1)} style={{ stopColor: colour }} />
            ))}
          </linearGradient>
          <linearGradient id={`${id}-fade`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="white" stopOpacity="0.5" />
            <stop offset="1" stopColor="white" stopOpacity="0" />
          </linearGradient>
          <mask id={`${id}-mask`}>
            <rect x="0" y={geometry.top} width={width} height={geometry.base - geometry.top} fill={`url(#${id}-fade)`} />
          </mask>
          <clipPath id={`${id}-clip`}>
            <rect x="-4" y="0" width={revealed + 4} height={height} />
          </clipPath>
        </defs>
        {geometry.grid.map((y) => (
          <line key={y} className="gl__grid" x1="0" x2={width} y1={y} y2={y} />
        ))}
        <line className="gl__axis" x1="0" x2={width} y1={geometry.base} y2={geometry.base} />
        <g clipPath={`url(#${id}-clip)`}>
          {geometry.lines.map((one, i) => {
            const stroke = !one.stroke || one.stroke === "palette" ? `url(#${id}-run)` : one.stroke
            return (
              <g key={one.name}>
                <path d={one.area} style={{ fill: stroke }} mask={`url(#${id}-mask)`} opacity={i === 0 ? 0.55 : 0.35} />
                <path d={one.line} className="gl__line" style={{ stroke }} strokeDasharray={one.dashed ? "5 4" : undefined} />
              </g>
            )
          })}
        </g>
        {at && (
          <g>
            <line className="gl__cross" x1={at.x} x2={at.x} y1={Math.max(0, geometry.top - 8)} y2={geometry.base} />
            {geometry.lines.map((one) => {
              const colour = !one.stroke || one.stroke === "palette" ? colours[0] : one.stroke
              return (
                <g key={one.name}>
                  <circle className="gl__halo" cx={at.x} cy={one.ys[active!]} r="9" style={{ fill: colour }} />
                  <circle className="gl__dot" cx={at.x} cy={one.ys[active!]} r="4" style={{ fill: colour }} />
                </g>
              )
            })}
          </g>
        )}
      </svg>
      <canvas ref={canvas} className="gl__light" style={{ left: -BLEED, top: -BLEED, width: width + BLEED * 2, height: height + BLEED * 2 }} />
      {at && readout && (
        // Beside the crosshair, near the top, gliding with it as the pointer moves
        <div className="gl__card" style={{ transform: `translate(${at.x}px, ${geometry.top}px)` }}>
          <div className={flip ? "gl__readout gl__readout--left" : "gl__readout"}>
            <span className="gl__when">{at.label}</span>
            <span className="gl__rows">
              {geometry.lines.map((one) => (
                <span key={one.name} className="gl__row">
                  <span className="gl__swatch" style={{ background: !one.stroke || one.stroke === "palette" ? colours[0] : one.stroke }} />
                  <span className="gl__name">{one.name}</span>
                  <span className="gl__value">{format(one.values[active!])}</span>
                </span>
              ))}
            </span>
          </div>
        </div>
      )}
      {at && pill && (
        <div className="gl__pill" style={{ left: Math.min(Math.max(at.x, 40), Math.max(40, width - 40)), top: geometry.base + 8 }}>
          {at.label}
        </div>
      )}
      {/* For a screen reader: the figures as a table, since the chart is a picture */}
      {table && (
      <table className="gl__sr">
        <thead>
          <tr>
            <th>Date</th>
            {series.map((one) => (
              <th key={one.name}>{one.name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {labels.map((label, i) => (
            <tr key={i}>
              <td>{label}</td>
              {series.map((one) => (
                <td key={one.name}>{format(one.values[i])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      )}
    </div>
  )
}

const css = `
.gl{--gl-ink:#0a0a0a;--gl-muted:#737373;--gl-grid:rgb(0 0 0 / .07);--gl-cross:rgb(0 0 0 / .35);--gl-card:#fff;--gl-edge:rgb(0 0 0 / .1);
  --gl-blend:normal;--gl-core:0;position:relative;width:100%;touch-action:pan-y;user-select:none;-webkit-user-select:none;cursor:crosshair}
.dark .gl,.gl[data-theme="dark"]{--gl-ink:#ededed;--gl-muted:#8f8f8f;--gl-grid:rgb(255 255 255 / .07);--gl-cross:rgb(255 255 255 / .35);--gl-card:#161616;--gl-edge:rgb(255 255 255 / .1);
  --gl-blend:plus-lighter;--gl-core:1}
.gl__svg{position:absolute;inset:0;overflow:visible}
.gl__grid{stroke:var(--gl-grid);stroke-dasharray:2 4}
.gl__axis{stroke:var(--gl-grid)}
.gl__line{fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.gl__cross{stroke:var(--gl-cross);stroke-dasharray:3 3}
.gl__dot{stroke:var(--gl-card);stroke-width:2}
.gl__halo{opacity:.25}
.gl__light{position:absolute;pointer-events:none;mix-blend-mode:var(--gl-blend)}
.gl__card{position:absolute;left:0;top:0;pointer-events:none;transition:transform .2s cubic-bezier(.23,1,.32,1)}
.gl__readout{position:absolute;left:0;top:0;transform:translateX(14px);display:flex;flex-direction:column;min-width:160px;
  border-radius:12px;background:var(--gl-card);box-shadow:0 0 0 1px var(--gl-edge),0 10px 30px rgb(0 0 0 / .16);color:var(--gl-ink);
  font-size:13px;line-height:1.2;white-space:nowrap;transition:transform .2s cubic-bezier(.23,1,.32,1);animation:gl-in .15s cubic-bezier(.23,1,.32,1)}
.gl__readout--left{transform:translateX(calc(-100% - 14px))}
.gl__when{padding:10px 12px;font-weight:500;border-bottom:1px solid var(--gl-edge)}
.gl__rows{display:flex;flex-direction:column;gap:8px;padding:10px 12px}
.gl__row{display:flex;align-items:center;gap:8px}
.gl__swatch{width:8px;height:8px;border-radius:999px;flex:none}
.gl__name{flex:1;color:var(--gl-muted);padding-right:16px}
.gl__value{font-weight:600;font-variant-numeric:tabular-nums}
.gl__pill{position:absolute;transform:translateX(-50%);padding:5px 12px;border-radius:999px;background:var(--gl-ink);color:var(--gl-card);font-size:12px;font-weight:600;line-height:1.2;white-space:nowrap;pointer-events:none;animation:gl-in .15s cubic-bezier(.23,1,.32,1)}
@keyframes gl-in{from{opacity:0}}
.gl__sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@media (prefers-reduced-motion:reduce){.gl__light{display:none}.gl__card,.gl__readout{transition:none}}
`
