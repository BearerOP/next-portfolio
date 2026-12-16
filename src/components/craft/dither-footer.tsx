// dither-footer.tsx
"use client"

import {
  useEffect,
  useId,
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

// The slider: the day as one wave over a horizon, in a 240 by 70 drawing
const PATH_X = (time: number) => 8 + time * 224
const PATH_Y = (time: number) => 40 + 24 * Math.cos(time * Math.PI * 2)
const WAVE = Array.from(
  { length: 49 },
  (_, i) => `${i ? "L" : "M"}${PATH_X(i / 48).toFixed(1)} ${PATH_Y(i / 48).toFixed(1)}`
).join("")

const ramp = (from: number, to: number, value: number) =>
  Math.min(1, Math.max(0, (value - from) / (to - from)))

/** "6:40 pm". */
function clockTime(time: number) {
  const minutes = Math.round(time * 1440) % 1440
  const hour = Math.floor(minutes / 60)
  return `${hour % 12 || 12}:${String(minutes % 60).padStart(2, "0")} ${hour < 12 ? "am" : "pm"}`
}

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
  /** Show the sun path that turns the day, midnight to midnight. */
  timeSlider?: boolean
  className?: string
  /** For the --df-* variables: radius, ink, accent, edge. */
  style?: CSSProperties & Record<`--df-${string}`, string>
}

/**
 * A footer painted in ordered-dither pixels: a landscape whose clouds drift,
 * trees sway and river runs, a sun and moon that rise and set as the
 * day is dragged along its path, a patch of light under the pointer and butterflies that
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
  const id = useId().replace(/:/g, "")
  const x = PATH_X(at)
  const y = PATH_Y(at)
  // How far the sun has given way to the moon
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
                // A real range input does the work; the drawing under it shows where the day is
                <label className="dither-footer__time">
                  <span className="dither-footer__clock">
                    <span>{at < 0.2 || at > 0.82 ? "Night" : at < 0.35 ? "Dawn" : at < 0.68 ? "Day" : "Dusk"}</span>
                    <b>{clockTime(at)}</b>
                  </span>
                  <span className="dither-footer__path">
                    <svg viewBox="0 0 240 70" aria-hidden>
                      <defs>
                        <clipPath id={`${id}u`}>
                          <rect width="240" height="40" />
                        </clipPath>
                        <clipPath id={`${id}d`}>
                          <rect y="40" width="240" height="30" />
                        </clipPath>
                        <pattern id={`${id}h`} width="3" height="3" patternUnits="userSpaceOnUse">
                          <rect width="1.5" height="1.5" fill="#ffe9a3" />
                        </pattern>
                      </defs>
                      <path d={WAVE} data-part="night" clipPath={`url(#${id}d)`} />
                      <path d={WAVE} clipPath={`url(#${id}u)`} />
                      <path d="M0 40.5H240" data-part="horizon" />
                      {[0.25, 0.5, 0.75].map((hour) => (
                        <path key={hour} d={`M${PATH_X(hour)} 38v5`} data-part="horizon" />
                      ))}
                      <text x={PATH_X(0.25)} y="67">6 AM</text>
                      <text x={PATH_X(0.5)} y="67">NOON</text>
                      <text x={PATH_X(0.75)} y="67">6 PM</text>
                      <path d={`M${x} ${y}V40.5`} data-part="drop" />
                      {/* The sun sets behind the horizon; what comes out under it is the moon */}
                      <g clipPath={`url(#${id}u)`}>
                        <circle cx={x} cy={y} r="11" fill={`url(#${id}h)`} />
                        <circle cx={x} cy={y} r="5" fill="#fff3c4" />
                      </g>
                      <g clipPath={`url(#${id}d)`}>
                        <circle cx={x} cy={y} r="5.5" fill="#0b1624" />
                        <path d={MOON} data-part="moon" transform={`translate(${x - 6.4} ${y - 6.4}) scale(.8)`} />
                      </g>
                    </svg>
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
                  </span>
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
.dither-footer__time{flex:0 1 264px;min-width:0;margin-left:auto;display:block}
.dither-footer__clock{
  display:flex;justify-content:space-between;gap:8px;
  font:500 10px/1.2 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.14em;text-transform:uppercase;
  text-shadow:0 1px 0 #0b1624,0 0 10px #0b1624;
}
.dither-footer__clock span{opacity:.7}
.dither-footer__clock b{font-weight:600;font-variant-numeric:tabular-nums}
.dither-footer__path{position:relative;display:block;margin-top:4px}
.dither-footer__path svg{display:block;width:100%;height:auto;overflow:visible;filter:drop-shadow(0 1px 0 #0b1624)}
.dither-footer__path path{fill:none;stroke:var(--df-ink);stroke-width:1.25}
.dither-footer__path path[data-part=night]{stroke-dasharray:1.5 3.5;opacity:.6}
.dither-footer__path path[data-part=horizon]{stroke-width:1;opacity:.75}
.dither-footer__path path[data-part=drop]{stroke-width:1;stroke-dasharray:1.5 2.5;opacity:.6}
.dither-footer__path path[data-part=moon]{stroke:none;fill:#dfe6ff}
.dither-footer__path text{
  font:500 6.5px ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.9px;text-anchor:middle;fill:var(--df-ink);opacity:.7;
}
/* The input lies over the wave from its first point to its last, so the pointer and the sun agree */
.dither-footer__path input{
  position:absolute;top:0;left:3.333%;width:93.334%;height:100%;margin:0;opacity:0;cursor:ew-resize;
  -webkit-appearance:none;appearance:none;touch-action:pan-y;
}
.dither-footer__path input::-webkit-slider-thumb{-webkit-appearance:none;width:1px;height:100%}
.dither-footer__path input::-moz-range-thumb{width:1px;height:100%;border:0}
.dither-footer__time:has(:focus-visible){outline:2px solid #ffe89f;outline-offset:8px}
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
  .dither-footer__time{flex:none;width:100%;max-width:300px;margin-left:0}
  .dither-footer__links{line-height:1.8}
}
@media (prefers-reduced-motion:reduce){
  .dither-footer__frame,.dither-footer__cta span,.dither-footer__links a{transition:none}
}
`
