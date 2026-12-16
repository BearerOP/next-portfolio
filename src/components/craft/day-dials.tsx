// day-dials.tsx
// Six ways to turn the day on the Dither Footer, still being decided
// (/prototype/day-slider). Each takes the time of day as 0 to 1, midnight
// through noon at 0.5 to midnight, and draws straight on the picture: no plate.
"use client"

import { useEffect, useId, useRef, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react"

export type DayDialProps = {
  value: number
  onChange: (value: number) => void
  className?: string
}

// The sky's colour through the day, midnight to noon; the afternoon mirrors it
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

const rgb = ([r, g, b]: readonly number[], by = 1) =>
  `rgb(${Math.round(r * by)} ${Math.round(g * by)} ${Math.round(b * by)})`
const ramp = (from: number, to: number, value: number) => Math.min(1, Math.max(0, (value - from) / (to - from)))
const wrap = (value: number) => ((value % 1) + 1) % 1
/** 1 in the dark, 0 in daylight, easing between at dawn and dusk. */
const night = (time: number) => 1 - ramp(0.2, 0.29, time) + ramp(0.73, 0.82, time)

function clock(time: number) {
  const minutes = Math.round(time * 1440) % 1440
  const hour = Math.floor(minutes / 60)
  return `${hour % 12 || 12}:${String(minutes % 60).padStart(2, "0")} ${hour < 12 ? "am" : "pm"}`
}

const part = (time: number) => (time < 0.2 || time > 0.82 ? "Night" : time < 0.35 ? "Dawn" : time < 0.68 ? "Day" : "Dusk")

const SUN =
  "M8 5.2a2.8 2.8 0 1 0 0 5.6a2.8 2.8 0 0 0 0-5.6M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1"
const MOON = "M13.2 9.6A5.6 5.6 0 0 1 6.4 2.8a5.6 5.6 0 1 0 6.8 6.8"

/** The sun by day and the moon by night, one turning into the other. */
function Glyph({ time }: { time: number }) {
  return (
    <span className="dd-glyph" style={{ "--dd-moon": night(time) } as CSSProperties} aria-hidden>
      <svg viewBox="0 0 16 16">
        <path d={SUN} />
      </svg>
      <svg viewBox="0 0 16 16">
        <path d={MOON} />
      </svg>
    </span>
  )
}

/** The real control under every drawing: a range input, unseen. With `keys`
    it only takes the keyboard, and the drawing takes the pointer itself. */
function Range({ value, onChange, keys }: DayDialProps & { keys?: boolean }) {
  return (
    <input
      className="dd-range"
      data-keys={keys ? "" : undefined}
      type="range"
      min={0}
      max={1}
      step={1 / 288}
      value={value}
      aria-label="Time of day"
      aria-valuetext={clock(value)}
      onChange={(event) => onChange(Number(event.target.value))}
    />
  )
}

function Root({ name, className, children, ...rest }: { name: string; className?: string; children: React.ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`dd dd-${name}${className ? ` ${className}` : ""}`} {...rest}>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      {children}
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* 1. Sun path: the day as one wave over a horizon                           */
/* ------------------------------------------------------------------------ */

const PATH_X = (time: number) => 8 + time * 224
const PATH_Y = (time: number) => 40 + 24 * Math.cos(time * Math.PI * 2)
const WAVE = Array.from({ length: 49 }, (_, i) => `${i ? "L" : "M"}${PATH_X(i / 48).toFixed(1)} ${PATH_Y(i / 48).toFixed(1)}`).join("")

export function SunPath({ value, onChange, className }: DayDialProps) {
  const id = useId().replace(/:/g, "")
  const x = PATH_X(value)
  const y = PATH_Y(value)
  return (
    <Root name="path" className={className}>
      <p className="dd-read">
        <span>{part(value)}</span>
        <b>{clock(value)}</b>
      </p>
      <div className="dd-path__stage">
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
          <path d={WAVE} className="dd-path__under" clipPath={`url(#${id}d)`} />
          <path d={WAVE} className="dd-path__over" clipPath={`url(#${id}u)`} />
          <path d="M0 40.5H240" className="dd-path__horizon" />
          {[0.25, 0.5, 0.75].map((at) => (
            <path key={at} d={`M${PATH_X(at)} 38v5`} className="dd-path__horizon" />
          ))}
          <text x={PATH_X(0.25)} y="67">6 AM</text>
          <text x={PATH_X(0.5)} y="67">NOON</text>
          <text x={PATH_X(0.75)} y="67">6 PM</text>
          <path d={`M${x} ${y}V40.5`} className="dd-path__drop" />
          {/* The sun sets behind the horizon; what comes out under it is the moon */}
          <g clipPath={`url(#${id}u)`}>
            <circle cx={x} cy={y} r="11" fill={`url(#${id}h)`} />
            <circle cx={x} cy={y} r="5" fill="#fff3c4" />
          </g>
          <g clipPath={`url(#${id}d)`}>
            <circle cx={x} cy={y} r="5.5" fill="#0b1624" />
            <path d={MOON} fill="#dfe6ff" transform={`translate(${x - 6.4} ${y - 6.4}) scale(.8)`} />
          </g>
        </svg>
        <Range value={value} onChange={onChange} />
      </div>
    </Root>
  )
}

/* ------------------------------------------------------------------------ */
/* 2. Tuner: the needle stays, the day slides under it                       */
/* ------------------------------------------------------------------------ */

const HOUR = 22

export function Tuner({ value, onChange, className }: DayDialProps) {
  const from = useRef<{ x: number; value: number } | null>(null)
  const down = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    from.current = { x: event.clientX, value }
  }
  const move = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (from.current) onChange(wrap(from.current.value - (event.clientX - from.current.x) / (HOUR * 24)))
  }
  const up = () => {
    from.current = null
  }
  return (
    <Root name="tuner" className={className}>
      <p className="dd-read dd-read--mid">
        <Glyph time={value} />
        <b>{clock(value)}</b>
      </p>
      <div className="dd-tuner__window" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <div className="dd-tuner__strip" style={{ width: HOUR * 72, transform: `translateX(${-(24 + value * 24) * HOUR}px)` }} aria-hidden>
          {Array.from({ length: 73 }, (_, hour) => (
            <i key={hour} data-major={hour % 3 === 0 ? "" : undefined} style={{ left: hour * HOUR }}>
              {hour % 3 === 0 && <b>{String(hour % 24).padStart(2, "0")}</b>}
            </i>
          ))}
        </div>
        <span className="dd-tuner__needle" aria-hidden />
        <Range value={value} onChange={onChange} keys />
      </div>
    </Root>
  )
}

/* ------------------------------------------------------------------------ */
/* 3. Strip: the day's twenty-four skies, dithered one into the next         */
/* ------------------------------------------------------------------------ */

export function Strip({ value, onChange, className }: DayDialProps) {
  return (
    <Root name="strip" className={className} style={{ "--dd-at": value } as CSSProperties}>
      <div className="dd-strip__stage">
        <span className="dd-strip__rider" aria-hidden>
          <Glyph time={value} />
        </span>
        <div className="dd-strip__cells" aria-hidden>
          {Array.from({ length: 24 }, (_, hour) => (
            <i key={hour} style={{ background: rgb(skyAt(hour / 24)) }}>
              <i style={{ "--dd-next": rgb(skyAt((hour + 1) / 24)) } as CSSProperties} />
            </i>
          ))}
        </div>
        <span className="dd-strip__frame" aria-hidden />
        <Range value={value} onChange={onChange} />
      </div>
      <p className="dd-strip__hours" aria-hidden>
        <span>12a</span>
        <span>6a</span>
        <span>12p</span>
        <span>6p</span>
        <span>12a</span>
      </p>
    </Root>
  )
}

/* ------------------------------------------------------------------------ */
/* 4. Dial: sun and moon on one arm, turned like a knob                      */
/* ------------------------------------------------------------------------ */

export function Dial({ value, onChange, className }: DayDialProps) {
  const id = useId().replace(/:/g, "")
  const from = useRef<{ angle: number; value: number } | null>(null)
  const angle = (event: ReactPointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    return Math.atan2(event.clientX - box.left - box.width / 2, -(event.clientY - box.top - box.height / 2)) / (Math.PI * 2)
  }
  const down = (event: ReactPointerEvent<SVGSVGElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    from.current = { angle: angle(event), value }
  }
  const move = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (!from.current) return
    const next = wrap(from.current.value + angle(event) - from.current.angle)
    // Carry on from here, so a full turn never jumps
    from.current = { angle: angle(event), value: next }
    onChange(next)
  }
  const up = () => {
    from.current = null
  }
  return (
    <Root name="dial" className={className}>
      <p className="dd-dial__read">
        <b>{clock(value).split(" ")[0]}</b>
        <span>
          {clock(value).split(" ")[1]} · {part(value)}
        </span>
      </p>
      <span className="dd-dial__knob">
        <svg viewBox="-42 -42 84 84" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} aria-hidden>
          <defs>
            <clipPath id={`${id}s`}>
              <path d="M-30 0A30 30 0 0 1 30 0Z" />
            </clipPath>
            <pattern id={`${id}h`} width="3" height="3" patternUnits="userSpaceOnUse">
              <rect width="1.5" height="1.5" fill="#ffe9a3" />
            </pattern>
            <pattern id={`${id}g`} width="4" height="4" patternUnits="userSpaceOnUse">
              <rect width="2" height="2" fill="#f6f3e6" opacity=".16" />
              <rect x="2" y="2" width="2" height="2" fill="#f6f3e6" opacity=".16" />
            </pattern>
          </defs>
          {Array.from({ length: 24 }, (_, hour) => (
            <path key={hour} d={hour % 6 === 0 ? "M0 -34V-40" : "M0 -34V-37"} transform={`rotate(${hour * 15})`} className="dd-dial__tick" />
          ))}
          <path d="M-30 0A30 30 0 0 1 30 0Z" fill={rgb(skyAt(value))} />
          <path d="M-30 0A30 30 0 0 0 30 0Z" fill="#0b1624" />
          <path d="M-30 0A30 30 0 0 0 30 0Z" fill={`url(#${id}g)`} />
          <g clipPath={`url(#${id}s)`}>
            <g transform={`rotate(${(value - 0.5) * 360})`}>
              <circle cy="-18" r="10" fill={`url(#${id}h)`} />
              <circle cy="-18" r="4.5" fill="#fff3c4" />
              <path d={MOON} fill="#eef1ff" transform="translate(-6.4 11.6) scale(.8)" />
            </g>
          </g>
          <circle r="30" className="dd-dial__rim" />
          <path d="M-30 0H30" className="dd-dial__rim" />
        </svg>
        <Range value={value} onChange={onChange} keys />
      </span>
    </Root>
  )
}

/* ------------------------------------------------------------------------ */
/* 5. Window: a small sky of its own; drag it to turn the large one          */
/* ------------------------------------------------------------------------ */

const steps = (heights: number[]) =>
  `M0 20${heights.map((height, i) => `V${20 - height}H${(i + 1) * 10}`).join("")}V20Z`
const FAR = steps([7, 9, 11, 13, 15, 13, 11, 9, 8, 10, 12, 15, 17, 15, 12, 10, 8, 7, 9, 10, 8])
const NEAR = steps([5, 5, 6, 8, 9, 8, 6, 5, 4, 4, 5, 7, 8, 9, 11, 10, 8, 6, 5, 6, 7])

export function SkyWindow({ value, onChange, className }: DayDialProps) {
  const sky = skyAt(value)
  const sun = (value - 0.25) / 0.5
  const moon = wrap(value + 0.25) / 0.5
  const place = (along: number): CSSProperties => ({
    left: `${along * 100}%`,
    bottom: `${10 + Math.sin(along * Math.PI) * 44}px`,
  })
  return (
    <Root name="window" className={className} style={{ "--dd-at": value } as CSSProperties}>
      <div className="dd-window__pane" style={{ background: `linear-gradient(${rgb(sky, 0.55)},${rgb(sky)} 80%)` }}>
        <span className="dd-window__stars" style={{ opacity: night(value) }} aria-hidden />
        <span className="dd-window__sun" style={place(sun)} aria-hidden />
        <svg className="dd-window__moon" style={place(moon)} viewBox="0 0 16 16" aria-hidden>
          <path d={MOON} />
        </svg>
        <svg className="dd-window__hills" viewBox="0 0 210 20" preserveAspectRatio="none" aria-hidden>
          <path d={FAR} fill={rgb(sky, 0.34)} />
          <path d={NEAR} fill="#0b1624" />
        </svg>
        <p className="dd-read">
          <b>{clock(value)}</b>
        </p>
        <Range value={value} onChange={onChange} />
      </div>
      <span className="dd-window__notch" aria-hidden />
    </Root>
  )
}

/* ------------------------------------------------------------------------ */
/* 6. Stops: four named times, and a rail between them                       */
/* ------------------------------------------------------------------------ */

const STOPS = [
  { name: "Night", at: 0 },
  { name: "Dawn", at: 0.27 },
  { name: "Day", at: 0.5 },
  { name: "Dusk", at: 0.77 },
] as const

export function Stops({ value, onChange, className }: DayDialProps) {
  const frame = useRef(0)
  const now = useRef(value)
  now.current = value
  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  const go = (to: number) => {
    cancelAnimationFrame(frame.current)
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return onChange(to)
    const start = now.current
    // The short way round, through midnight if that is nearer
    const by = wrap(to - start + 0.5) - 0.5
    const began = performance.now()
    const tick = (time: number) => {
      const t = Math.min(1, (time - began) / 900)
      onChange(t === 1 ? to : wrap(start + by * (1 - Math.pow(1 - t, 3))))
      if (t < 1) frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }
  const near = STOPS.reduce((best, stop) =>
    Math.abs(wrap(value - stop.at + 0.5) - 0.5) < Math.abs(wrap(value - best.at + 0.5) - 0.5) ? stop : best
  )

  return (
    <Root name="stops" className={className} style={{ "--dd-at": value } as CSSProperties}>
      <div className="dd-stops__names">
        {STOPS.map((stop) => (
          <button key={stop.name} type="button" aria-pressed={stop === near} style={{ left: `${stop.at * 100}%` }} onClick={() => go(stop.at)}>
            <i style={{ background: rgb(skyAt(stop.at)) }} aria-hidden />
            {stop.name}
          </button>
        ))}
      </div>
      <div className="dd-stops__rail">
        {STOPS.map((stop) => (
          <i key={stop.name} style={{ left: `${stop.at * 100}%` }} aria-hidden />
        ))}
        <i style={{ left: "100%" }} aria-hidden />
        <span className="dd-stops__mark" aria-hidden />
        <Range value={value} onChange={onChange} />
      </div>
    </Root>
  )
}

/* ------------------------------------------------------------------------ */
/* Styles                                                                    */
/* ------------------------------------------------------------------------ */

const css = `
.dd{
  --dd-paper:#f6f3e6;--dd-ink:#0b1624;--dd-lamp:#ffe89f;
  position:relative;box-sizing:border-box;width:264px;max-width:100%;color:var(--dd-paper);
  font:500 10px/1.2 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.14em;text-transform:uppercase;
  -webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;
}
.dd *{box-sizing:border-box}
.dd p{margin:0}
.dd i{font-style:normal}
.dd:has(.dd-range:focus-visible){outline:2px solid var(--dd-lamp);outline-offset:8px}
.dd-range{
  position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:ew-resize;
  -webkit-appearance:none;appearance:none;touch-action:pan-y;
}
.dd-range[data-keys]{pointer-events:none}
.dd-range::-webkit-slider-thumb{-webkit-appearance:none;width:1px;height:100%}
.dd-range::-moz-range-thumb{width:1px;height:100%;border:0}
.dd-read{display:flex;align-items:center;justify-content:space-between;gap:8px;text-shadow:0 1px 0 var(--dd-ink),0 0 10px var(--dd-ink)}
.dd-read span{opacity:.7}
.dd-read b{font-weight:600;font-variant-numeric:tabular-nums}
.dd-read--mid{justify-content:center}
.dd-glyph{position:relative;display:block;flex:none;width:14px;height:14px;filter:drop-shadow(0 1px 0 var(--dd-ink))}
.dd-glyph svg{
  position:absolute;inset:0;width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:square;
  opacity:calc(1 - var(--dd-moon));transform:rotate(calc(var(--dd-moon)*90deg)) scale(calc(1 - var(--dd-moon)*.4));
}
.dd-glyph svg+svg{
  fill:currentColor;stroke:none;
  opacity:var(--dd-moon);transform:rotate(calc((1 - var(--dd-moon))*-90deg)) scale(calc(.6 + var(--dd-moon)*.4));
}

.dd-path__stage{position:relative;margin-top:4px}
.dd-path__stage svg{display:block;width:100%;height:auto;overflow:visible;filter:drop-shadow(0 1px 0 var(--dd-ink))}
.dd-path__stage path{fill:none;stroke:var(--dd-paper);stroke-width:1.25}
.dd-path__stage g path{stroke:none;fill:#dfe6ff}
.dd-path__stage .dd-path__under{stroke-dasharray:1.5 3.5;opacity:.6}
.dd-path__stage .dd-path__horizon{stroke-width:1;opacity:.75}
.dd-path__stage .dd-path__drop{stroke-width:1;stroke-dasharray:1.5 2.5;opacity:.6}
.dd-path__stage text{font-size:6.5px;letter-spacing:.9px;text-anchor:middle;fill:var(--dd-paper);opacity:.7}
.dd-path .dd-range{left:3.333%;right:3.333%;width:93.334%}

.dd-tuner__window{
  position:relative;height:44px;margin-top:6px;overflow:hidden;cursor:grab;touch-action:pan-y;
  -webkit-mask-image:linear-gradient(to right,transparent,#000 22%,#000 78%,transparent);
  mask-image:linear-gradient(to right,transparent,#000 22%,#000 78%,transparent);
}
.dd-tuner__window:active{cursor:grabbing}
.dd-tuner__strip{
  position:absolute;left:50%;top:0;height:100%;will-change:transform;
  background:repeating-linear-gradient(to right,var(--dd-paper) 0 1px,transparent 1px 5.5px) 0 100%/100% 5px no-repeat;
  filter:drop-shadow(0 1px 0 var(--dd-ink));
}
.dd-tuner__strip i{position:absolute;bottom:0;width:1px;height:10px;background:var(--dd-paper)}
.dd-tuner__strip i[data-major]{height:15px}
.dd-tuner__strip b{position:absolute;bottom:21px;left:0;transform:translateX(-50%);font-weight:500;letter-spacing:.08em;opacity:.8}
.dd-tuner__needle{position:absolute;left:50%;top:25px;bottom:0;width:2px;margin-left:-.5px;background:var(--dd-lamp);box-shadow:0 0 0 1px var(--dd-ink)}

.dd-strip__stage{position:relative;padding-top:20px}
.dd-strip__cells{display:flex;height:16px;box-shadow:0 0 0 1px var(--dd-ink),0 0 0 2px #f6f3e680}
.dd-strip__cells>i{position:relative;flex:1}
.dd-strip__cells>i>i{position:absolute;inset:0 0 0 50%;background:repeating-conic-gradient(var(--dd-next) 0 25%,transparent 0 50%) 0 0/4px 4px}
.dd-strip__rider{position:absolute;top:0;left:calc(var(--dd-at)*100%);width:14px;height:14px;margin-left:-7px}
.dd-strip__frame{
  position:absolute;left:calc(var(--dd-at)*100%);bottom:-5px;width:12px;height:26px;margin-left:-6px;pointer-events:none;
  border:2px solid var(--dd-paper);box-shadow:0 0 0 1px var(--dd-ink),inset 0 0 0 1px var(--dd-ink);
}
.dd-strip .dd-range{inset:0 0 -12px;height:auto}
.dd-strip__hours{display:flex;justify-content:space-between;margin-top:13px;font-size:8px;opacity:.75;text-shadow:0 1px 0 var(--dd-ink)}

.dd-dial{display:flex;align-items:center;justify-content:flex-end;gap:14px;width:auto}
.dd-dial__read{display:flex;flex-direction:column;align-items:flex-end;gap:4px;text-shadow:0 1px 0 var(--dd-ink),0 0 10px var(--dd-ink)}
.dd-dial__read b{font-size:22px;font-weight:500;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.dd-dial__read span{opacity:.75}
.dd-dial__knob{position:relative;flex:none;width:92px;height:92px}
.dd-dial__knob svg{display:block;width:100%;height:100%;cursor:grab;touch-action:none;filter:drop-shadow(0 2px 0 var(--dd-ink))}
.dd-dial__knob svg:active{cursor:grabbing}
.dd-dial__tick{stroke:var(--dd-paper);stroke-width:1.25}
.dd-dial__rim{fill:none;stroke:var(--dd-paper);stroke-width:1.5}

.dd-window{width:214px}
.dd-window__pane{
  position:relative;height:76px;overflow:hidden;border:2px solid var(--dd-paper);
  box-shadow:0 0 0 1px var(--dd-ink),4px 4px 0 #0b162499;
}
.dd-window__stars{
  position:absolute;inset:0;
  background:radial-gradient(#fff 0 .6px,transparent 1px) 3px 5px/23px 19px,radial-gradient(#fff 0 .5px,transparent .9px) 11px 2px/31px 13px;
}
.dd-window__sun{
  position:absolute;width:12px;height:12px;margin:0 0 -6px -6px;background:#fff3c4;border-radius:50%;
  box-shadow:0 0 0 1px #ffe9a366,0 0 0 4px #ffe9a340,0 0 0 8px #ffe9a31f;
}
.dd-window__moon{position:absolute;width:13px;height:13px;margin:0 0 -6px -6px;fill:#eef1ff}
.dd-window__hills{position:absolute;left:0;bottom:0;width:100%;height:20px;shape-rendering:crispEdges}
.dd-window .dd-read{position:absolute;left:7px;top:6px}
.dd-window__notch{position:absolute;bottom:-7px;left:calc(2px + var(--dd-at)*(100% - 4px));width:2px;height:5px;margin-left:-1px;background:var(--dd-paper);box-shadow:0 0 0 1px var(--dd-ink)}

.dd-stops{padding-right:34px}
.dd-stops__names{position:relative;height:16px}
.dd-stops__names button{
  position:absolute;top:0;display:inline-flex;align-items:center;gap:5px;margin:0;padding:0;border:0;background:none;
  font:inherit;letter-spacing:inherit;text-transform:inherit;color:inherit;opacity:.6;cursor:pointer;
  text-shadow:0 1px 0 var(--dd-ink),0 0 10px var(--dd-ink);transition:opacity .2s;
}
.dd-stops__names button::after{content:"";position:absolute;inset:-10px -6px}
.dd-stops__names button[aria-pressed="true"]{opacity:1}
.dd-stops__names button:focus-visible{outline:2px solid var(--dd-lamp);outline-offset:4px}
.dd-stops__names i{width:7px;height:7px;box-shadow:0 0 0 1px var(--dd-paper)}
@media (hover:hover){.dd-stops__names button:hover{opacity:1}}
.dd-stops__rail{position:relative;height:22px;margin-top:2px}
.dd-stops__rail::before{content:"";position:absolute;left:0;right:0;top:11px;height:1px;background:var(--dd-paper);opacity:.55;box-shadow:0 1px 0 var(--dd-ink)}
.dd-stops__rail>i{position:absolute;top:7px;width:1px;height:9px;background:var(--dd-paper);opacity:.8}
.dd-stops__mark{
  position:absolute;top:7px;left:calc(var(--dd-at)*100%);width:9px;height:9px;margin-left:-4px;pointer-events:none;
  background:var(--dd-lamp);box-shadow:0 0 0 1px var(--dd-ink);transform:rotate(45deg);
}
@media (prefers-reduced-motion:reduce){.dd-stops__names button{transition:none}}
`
