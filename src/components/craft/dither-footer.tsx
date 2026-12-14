// dither-footer.tsx
"use client"

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react"

import {
  createDitherScene,
  TIMES,
  type DitherSceneInstance,
  type DitherSceneOptions,
} from "./dither-footer-engine"

export {
  DEFAULT_BUTTERFLIES,
  DEFAULT_FOCUS_Y,
  DEFAULT_PIXEL_SIZE,
  TIMES,
} from "./dither-footer-engine"
export type {
  DitherInk,
  DitherSceneOptions,
} from "./dither-footer-engine"

/** Two inks that suit the bundled picture: night-blue on warm paper. */
export const INK_PAPER = { dark: "#1c2b3a", light: "#f2f1eb" }

// The sky's colour through the day, midnight to noon; the afternoon mirrors it.
// It colours the slider's hour marks and its thumb.
const SKY: readonly (readonly [number, number, number, number])[] = [
  [0, 20, 26, 74],
  [0.17, 43, 36, 112],
  [0.23, 122, 58, 140],
  [0.27, 224, 85, 122],
  [0.31, 245, 138, 74],
  [0.35, 247, 194, 94],
  [0.42, 169, 194, 182],
  [0.5, 111, 176, 220],
]
const DAY_SKY = [...SKY, ...SKY.slice(0, -1).reverse().map(([at, ...rgb]) => [1 - at, ...rgb] as const)]
const RAIL = `linear-gradient(to right,${DAY_SKY.map(
  ([at, r, g, b]) => `rgb(${r} ${g} ${b}) ${at * 100}%`
).join(",")})`

function skyAt(time: number): [number, number, number] {
  const at = time > 0.5 ? 1 - time : time
  for (let i = 1; i < SKY.length; i++)
    if (at <= SKY[i][0]) {
      const from = SKY[i - 1]
      const to = SKY[i]
      const t = (at - from[0]) / (to[0] - from[0])
      return [1, 2, 3].map((k) => Math.round(from[k] + (to[k] - from[k]) * t)) as [number, number, number]
    }
  return [SKY[0][1], SKY[0][2], SKY[0][3]]
}

const ramp = (from: number, to: number, value: number) =>
  Math.min(1, Math.max(0, (value - from) / (to - from)))

/** "6:40 pm", for screen readers. */
function clockTime(time: number) {
  const minutes = Math.round(time * 1440) % 1440
  const hour = Math.floor(minutes / 60)
  return `${hour % 12 || 12}:${String(minutes % 60).padStart(2, "0")} ${hour < 12 ? "am" : "pm"}`
}

const SUN = "M8 5.2a2.8 2.8 0 1 0 0 5.6a2.8 2.8 0 0 0 0-5.6M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1"
const MOON = "M13.2 9.6A5.6 5.6 0 0 1 6.4 2.8a5.6 5.6 0 1 0 6.8 6.8"

export type DitherSceneProps = DitherSceneOptions & {
  className?: string
  style?: CSSProperties
  /**
   * The element whose pointer the scene follows. Defaults to the canvas's
   * parent, so content laid over the canvas still counts.
   */
  pointerTarget?: RefObject<HTMLElement | null>
}

/**
 * The dithered picture by itself: a canvas that fills its positioned parent.
 * Use it to build a layout of your own; `DitherFooter` is one such layout.
 */
export function DitherScene({
  className,
  style,
  pointerTarget,
  image,
  butterfly,
  time,
  pixelSize,
  tones,
  ink,
  butterflies,
  clouds,
  trees,
  river,
  sky,
  light,
  landscape,
  focusY,
}: DitherSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const instanceRef = useRef<DitherSceneInstance | null>(null)
  const inkDark = ink?.dark
  const inkLight = ink?.light
  const options: DitherSceneOptions = {
    image,
    butterfly,
    time,
    pixelSize,
    tones,
    ink: inkDark && inkLight ? { dark: inkDark, light: inkLight } : undefined,
    butterflies,
    clouds,
    trees,
    river,
    sky,
    light,
    landscape,
    focusY,
  }
  // Undefined props fall back to the engine's defaults
  const defined = Object.fromEntries(
    Object.entries(options).filter(([, value]) => value !== undefined)
  ) as DitherSceneOptions
  const latest = useRef(defined)
  latest.current = defined

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const target = pointerTarget?.current ?? canvas.parentElement ?? canvas
    instanceRef.current = createDitherScene(canvas, target, latest.current)
    return () => {
      instanceRef.current?.destroy()
      instanceRef.current = null
    }
  }, [pointerTarget])

  useEffect(() => {
    instanceRef.current?.setOptions({
      // Spread over explicit undefineds, so a prop that is removed resets
      butterfly: undefined,
      tones: undefined,
      ink: undefined,
      ...latest.current,
    })
  }, [
    image,
    butterfly,
    time,
    pixelSize,
    tones,
    inkDark,
    inkLight,
    butterflies,
    clouds,
    trees,
    river,
    sky,
    light,
    landscape,
    focusY,
  ])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={className}
      style={{
        position: "absolute",
        inset: 0,
        display: "block",
        width: "100%",
        height: "100%",
        imageRendering: "pixelated",
        pointerEvents: "none",
        ...style,
      }}
    />
  )
}

export type DitherFooterProps = Omit<DitherSceneOptions, "time"> & {
  /** The wordmark across the sky. */
  title: string
  /** Small caption, top left. */
  figure?: string
  /** Small caption, top right. */
  place?: string
  /** The line above the call to action. */
  label?: string
  cta?: { label: string; href: string }
  copyright?: string
  links?: readonly { label: string; href: string }[]
  /**
   * Controlled time of day, 0 to 1: midnight, through noon at 0.5, to midnight.
   * Leave out to let the footer keep its own. `TIMES` names four of them.
   */
  time?: number
  defaultTime?: number
  onTimeChange?: (time: number) => void
  /** Show the slider that turns the day, midnight to midnight. */
  timeSlider?: boolean
  className?: string
  /** For the --df-* variables: radius, switch-radius, thumb-radius, paper, ink, accent, edge. */
  style?: CSSProperties & Record<`--df-${string}`, string>
}

/**
 * A footer painted in ordered-dither pixels: a landscape whose clouds drift,
 * trees sway and river runs, a sun and moon that rise and set as the
 * time slider turns, a patch of light under the pointer and butterflies that
 * gather around it. Honors `prefers-reduced-motion`.
 */
export function DitherFooter({
  title,
  figure,
  place,
  label,
  cta,
  copyright,
  links,
  time,
  defaultTime = TIMES.day,
  onTimeChange,
  timeSlider = true,
  className,
  style,
  ...scene
}: DitherFooterProps) {
  const [own, setOwn] = useState(defaultTime)
  const at = Math.min(1, Math.max(0, time ?? own))
  const choose = (value: number) => {
    setOwn(value)
    onTimeChange?.(value)
  }
  const [r, g, b] = skyAt(at)
  // How far the thumb's sun has given way to its moon
  const moon = 1 - ramp(0.2, 0.29, at) + ramp(0.73, 0.82, at)
  const phase = moon > 0.6 ? "night" : moon > 0 || Math.abs(at - 0.5) > 0.19 ? "dusk" : "day"

  return (
    <footer
      className={className ? `dither-footer ${className}` : "dither-footer"}
      style={style}
      data-sky={phase}
      data-ink={scene.ink ? "" : undefined}
    >
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div className="dither-footer__frame">
        <DitherScene {...scene} time={at} />
        <div className="dither-footer__wash" aria-hidden />
        <div className="dither-footer__sky">
          {(figure || place) && (
            <div className="dither-footer__index">
              <span>{figure}</span>
              <span>{place}</span>
            </div>
          )}
          <p className="dither-footer__title">{title}</p>
        </div>
        <div className="dither-footer__bottom">
          {(cta || timeSlider) && (
            <div className="dither-footer__bar">
              <div>
                {label && <p className="dither-footer__label">{label}</p>}
                {cta && (
                  <a className="dither-footer__cta" href={cta.href}>
                    {cta.label} <span aria-hidden>↗</span>
                  </a>
                )}
              </div>
              {timeSlider && (
                // A real range input does the work; the rail and thumb over it are drawn
                <label
                  className="dither-footer__time"
                  style={
                    {
                      "--df-at": at,
                      "--df-moon": moon,
                      "--df-field": `rgb(${r} ${g} ${b})`,
                      "--df-glyph": r * 0.3 + g * 0.59 + b * 0.11 > 150 ? "#1b2340" : "#fff6dc",
                    } as CSSProperties
                  }
                >
                  <svg className="dither-footer__end" viewBox="0 0 16 16" aria-hidden>
                    <path d={MOON} />
                  </svg>
                  <span className="dither-footer__track">
                    <span className="dither-footer__rail" style={{ background: RAIL }} aria-hidden />
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={1 / 288}
                      value={at}
                      aria-label="Time of day"
                      aria-valuetext={clockTime(at)}
                      onChange={(event) => choose(Number(event.target.value))}
                    />
                    <span className="dither-footer__thumb" aria-hidden>
                      <svg viewBox="0 0 16 16">
                        <path d={SUN} />
                      </svg>
                      <svg viewBox="0 0 16 16">
                        <path d={MOON} />
                      </svg>
                    </span>
                  </span>
                  <svg className="dither-footer__end" viewBox="0 0 16 16" aria-hidden>
                    <path d={MOON} />
                  </svg>
                </label>
              )}
            </div>
          )}
          {(copyright || links) && (
            <div className="dither-footer__tail">
              <p className="dither-footer__copy">{copyright}</p>
              {links && (
                <nav className="dither-footer__links" aria-label="Social links">
                  {links.map((link) => (
                    <a key={link.href} href={link.href}>
                      {link.label}
                    </a>
                  ))}
                </nav>
              )}
            </div>
          )}
        </div>
      </div>
    </footer>
  )
}

// Ordered 2px tonal pixels inside the glyphs; the text is still selectable
const TITLE_PIXELS = `data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2216%22%20height%3D%2216%22%3E%3Cpath%20fill%3D%22%23fffcef%22%20d%3D%22M0%200h16v16H0z%22%2F%3E%3Cpath%20fill%3D%22%23aeb9c6%22%20d%3D%22M0%200h2v2h-2z%22%2F%3E%3Cpath%20fill%3D%22%23e9e6d7%22%20d%3D%22M2%206h2v2h-2z%22%2F%3E%3Cpath%20fill%3D%22%23e9e6d7%22%20d%3D%22M4%202h2v2h-2z%22%2F%3E%3Cpath%20fill%3D%22%23d4d6cf%22%20d%3D%22M6%206h2v2h-2z%22%2F%3E%3Cpath%20fill%3D%22%23e9e6d7%22%20d%3D%22M8%200h2v2h-2z%22%2F%3E%3Cpath%20fill%3D%22%23e9e6d7%22%20d%3D%22M10%204h2v2h-2z%22%2F%3E%3Cpath%20fill%3D%22%23aeb9c6%22%20d%3D%22M12%200h2v2h-2z%22%2F%3E%3Cpath%20fill%3D%22%23e9e6d7%22%20d%3D%22M14%206h2v2h-2z%22%2F%3E%3Cpath%20fill%3D%22%23e9e6d7%22%20d%3D%22M0%2010h2v2h-2z%22%2F%3E%3Cpath%20fill%3D%22%23d4d6cf%22%20d%3D%22M2%2014h2v2h-2z%22%2F%3E%3Cpath%20fill%3D%22%23e9e6d7%22%20d%3D%22M4%208h2v2h-2z%22%2F%3E%3Cpath%20fill%3D%22%23e9e6d7%22%20d%3D%22M6%2012h2v2h-2z%22%2F%3E%3Cpath%20fill%3D%22%23aeb9c6%22%20d%3D%22M8%2010h2v2h-2z%22%2F%3E%3Cpath%20fill%3D%22%23e9e6d7%22%20d%3D%22M10%2014h2v2h-2z%22%2F%3E%3Cpath%20fill%3D%22%23e9e6d7%22%20d%3D%22M12%208h2v2h-2z%22%2F%3E%3Cpath%20fill%3D%22%23d4d6cf%22%20d%3D%22M14%2012h2v2h-2z%22%2F%3E%3Cpath%20fill%3D%22%23e9e6d7%22%20d%3D%22M2%202h2v2h-2z%22%2F%3E%3Cpath%20fill%3D%22%23e9e6d7%22%20d%3D%22M6%200h2v2h-2z%22%2F%3E%3Cpath%20fill%3D%22%23aeb9c6%22%20d%3D%22M10%200h2v2h-2z%22%2F%3E%3Cpath%20fill%3D%22%23e9e6d7%22%20d%3D%22M14%202h2v2h-2z%22%2F%3E%3Cpath%20fill%3D%22%23e9e6d7%22%20d%3D%22M2%2010h2v2h-2z%22%2F%3E%3Cpath%20fill%3D%22%23d4d6cf%22%20d%3D%22M6%208h2v2h-2z%22%2F%3E%3Cpath%20fill%3D%22%23e9e6d7%22%20d%3D%22M10%2010h2v2h-2z%22%2F%3E%3Cpath%20fill%3D%22%23e9e6d7%22%20d%3D%22M14%208h2v2h-2z%22%2F%3E%3C%2Fsvg%3E`

// Sizes are in container units, so the footer scales with the box it is in,
// not the window. Override the --df-* variables to restyle it.
const css = `
.dither-footer,.dither-footer *{box-sizing:border-box}
.dither-footer{
  --df-ink:#f9f7ed;--df-accent:#e9d39c;--df-edge:rgba(251,248,234,.34);--df-radius:22px;
  --df-night:#25394a;
  container-type:inline-size;width:100%;color:var(--df-ink);
  font-size:16px;line-height:1.4;font-weight:400;text-align:left;
}
.dither-footer[data-sky=dusk]{--df-night:#442a4d}
.dither-footer[data-sky=night]{--df-night:#15253e}
.dither-footer__frame{
  position:relative;isolation:isolate;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;
  min-height:clamp(450px,53cqw,710px);border-radius:var(--df-radius);background:var(--df-night);
  transition:background-color .4s;
}
.dither-footer__frame>canvas{z-index:-3}
.dither-footer__wash{
  position:absolute;inset:0;z-index:-2;pointer-events:none;
  background:linear-gradient(180deg,rgba(22,36,54,.42),transparent 27%,transparent 53%,rgba(10,19,27,.28) 69%,rgba(9,17,26,.88) 100%);
}
/* A one-ink print can be pale where the words sit, so the wash is deeper */
.dither-footer[data-ink] .dither-footer__wash{
  background:linear-gradient(180deg,rgba(12,20,30,.72),rgba(12,20,30,.3) 34%,rgba(12,20,30,.12) 53%,rgba(10,19,27,.4) 69%,rgba(9,17,26,.9) 100%);
}
.dither-footer__sky{padding:clamp(22px,3.6cqw,52px) clamp(22px,4cqw,60px) 0;text-align:center}
.dither-footer__index,.dither-footer__label,.dither-footer__copy{
  font:500 10px/1.2 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.14em;text-transform:uppercase;
}
.dither-footer__index{display:flex;justify-content:space-between;gap:12px;text-align:left;text-shadow:0 1px 8px #1b3450}
.dither-footer__title{
  margin:clamp(20px,4.3cqw,74px) 0 0;font-size:clamp(48px,14cqw,202px);font-weight:650;line-height:.86;
  letter-spacing:-.045em;color:#fffdf1;white-space:nowrap;text-shadow:0 3px 28px #15203436;
}
@supports (background-clip:text) or (-webkit-background-clip:text){
  .dither-footer__title{
    background-image:url("${TITLE_PIXELS}");background-repeat:repeat;
    -webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:none;
  }
}
.dither-footer__bottom{padding:0 clamp(22px,4cqw,60px) clamp(20px,3.2cqw,44px)}
.dither-footer__bar{display:flex;align-items:flex-end;justify-content:space-between;gap:18px;margin-bottom:27px}
.dither-footer__bar:last-child{margin-bottom:0}
.dither-footer__label{margin:0 0 9px;color:var(--df-accent)}
.dither-footer__cta{
  color:inherit;font-size:clamp(25px,3.9cqw,56px);font-weight:520;letter-spacing:-.056em;line-height:1.06;
  display:inline-flex;align-items:baseline;gap:.26em;text-decoration:none;
}
.dither-footer__cta span{color:var(--df-accent);font-size:.67em;transition:transform .2s cubic-bezier(.23,1,.32,1)}
@media (hover:hover) and (pointer:fine){
  .dither-footer__cta:hover span{transform:translate(.16em,-.13em)}
  .dither-footer__links a:hover{text-decoration-color:currentColor}
}
.dither-footer__time{
  --df-thumb:30px;
  flex:0 1 340px;min-width:0;height:44px;margin-left:auto;padding:0 14px;display:flex;align-items:center;gap:10px;
  border-radius:var(--df-switch-radius,99px);background:var(--df-paper,#f6f3e6);
  box-shadow:0 0 0 1px #0f172a1f,0 6px 20px -8px #0f172a80;
}
.dither-footer__end{flex-shrink:0;width:13px;height:13px;fill:#4b5477;stroke:none}
.dither-footer__track{position:relative;flex:1;min-width:0;height:100%}
/* One mark an hour, each the colour of the sky at that hour */
.dither-footer__rail{
  position:absolute;top:50%;height:14px;margin-top:-7px;left:calc(var(--df-thumb)/2 - 1px);right:calc(var(--df-thumb)/2 - 1px);
  -webkit-mask-image:repeating-linear-gradient(to right,#000 0 2px,transparent 2px calc((100% - 2px)/24));
  mask-image:repeating-linear-gradient(to right,#000 0 2px,transparent 2px calc((100% - 2px)/24));
}
.dither-footer__track input{
  position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:grab;
  -webkit-appearance:none;appearance:none;touch-action:pan-y;
}
.dither-footer__track input:active{cursor:grabbing}
.dither-footer__track input::-webkit-slider-thumb{-webkit-appearance:none;width:var(--df-thumb);height:44px}
.dither-footer__track input::-moz-range-thumb{width:var(--df-thumb);height:44px;border:0}
.dither-footer__thumb{
  position:absolute;top:50%;left:calc(var(--df-at)*(100% - var(--df-thumb)));width:var(--df-thumb);height:38px;margin-top:-19px;
  pointer-events:none;color:var(--df-glyph);background:var(--df-field);
  border-radius:var(--df-thumb-radius,15px 15px 6px 6px);
  box-shadow:0 0 0 3px var(--df-paper,#f6f3e6),0 0 0 4px #0f172a24,0 5px 10px -3px #0f172a73;
  transition:transform .16s cubic-bezier(.23,1,.32,1);
}
.dither-footer__track input:active~.dither-footer__thumb{transform:scale(1.06)}
.dither-footer__track input:focus-visible~.dither-footer__thumb{outline:2px solid #ffe89f;outline-offset:5px}
/* The sun turns out as the moon turns in */
.dither-footer__thumb svg{
  position:absolute;inset:0;margin:auto;width:17px;height:17px;
  fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round;
  opacity:calc(1 - var(--df-moon));transform:rotate(calc(var(--df-moon)*90deg)) scale(calc(1 - var(--df-moon)*.4));
}
.dither-footer__thumb svg+svg{
  fill:currentColor;stroke:none;
  opacity:var(--df-moon);transform:rotate(calc((1 - var(--df-moon))*-90deg)) scale(calc(.6 + var(--df-moon)*.4));
}
.dither-footer__tail{
  border-top:1px solid var(--df-edge);padding-top:17px;display:flex;align-items:center;justify-content:space-between;gap:14px;
}
.dither-footer__copy{color:var(--df-ink);margin:0}
.dither-footer__links{display:flex;flex-wrap:wrap;gap:12px 21px;font-size:13px}
.dither-footer__links a{color:inherit;text-decoration:underline;text-decoration-color:transparent;text-underline-offset:.24em;transition:text-decoration-color .2s}
.dither-footer :focus-visible{outline:2px solid #ffe89f;outline-offset:4px}
@container (max-width:620px){
  .dither-footer__frame{min-height:570px;border-radius:calc(var(--df-radius)*.73)}
  .dither-footer__index{font-size:8px;letter-spacing:.1em}
  .dither-footer__title{margin-top:47px;font-size:clamp(40px,16cqw,94px)}
  .dither-footer__bar,.dither-footer__tail{align-items:flex-start;flex-direction:column}
  .dither-footer__bar{margin-bottom:18px}
  .dither-footer__time{flex:none;width:100%;margin-left:0}
  .dither-footer__links{line-height:1.8}
}
@media (prefers-reduced-motion:reduce){
  .dither-footer__frame,.dither-footer__cta span,.dither-footer__thumb,.dither-footer__links a{transition:none}
}
`
