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
  type DitherPalette,
  type DitherSceneInstance,
  type DitherSceneOptions,
} from "./dither-footer-engine"

export {
  DEFAULT_BUTTERFLIES,
  DEFAULT_FOCUS_Y,
  DEFAULT_PIXEL_SIZE,
} from "./dither-footer-engine"
export type {
  DitherInk,
  DitherPalette,
  DitherSceneOptions,
} from "./dither-footer-engine"

/** Two inks that suit the bundled picture: night-blue on warm paper. */
export const INK_PAPER = { dark: "#1c2b3a", light: "#f2f1eb" }

// Each icon is one stroked path on a 16px grid: a sun, a sun on the horizon, a moon
const PALETTES: readonly { value: DitherPalette; label: string; icon: string }[] = [
  {
    value: "day",
    label: "Day",
    icon: "M8 5.2a2.8 2.8 0 1 0 0 5.6a2.8 2.8 0 0 0 0-5.6M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1",
  },
  {
    value: "dusk",
    label: "Dusk",
    icon: "M4.6 10.5a3.4 3.4 0 0 1 6.8 0M1.5 10.5h13M4 13h8M8 3v1.8M3.2 5.4l1.2 1.2M12.8 5.4l-1.2 1.2",
  },
  {
    value: "night",
    label: "Night",
    icon: "M13.2 9.6A5.6 5.6 0 0 1 6.4 2.8a5.6 5.6 0 1 0 6.8 6.8",
  },
]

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
  palette,
  pixelSize,
  tones,
  ink,
  butterflies,
  clouds,
  trees,
  river,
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
    palette,
    pixelSize,
    tones,
    ink: inkDark && inkLight ? { dark: inkDark, light: inkLight } : undefined,
    butterflies,
    clouds,
    trees,
    river,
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
    palette,
    pixelSize,
    tones,
    inkDark,
    inkLight,
    butterflies,
    clouds,
    trees,
    river,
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

export type DitherFooterProps = Omit<DitherSceneOptions, "palette"> & {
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
  /** Controlled palette. Leave out to let the footer keep its own. */
  palette?: DitherPalette
  defaultPalette?: DitherPalette
  onPaletteChange?: (palette: DitherPalette) => void
  /** Show the button that steps through day, dusk and night. */
  paletteSwitch?: boolean
  className?: string
  /** For the --df-* variables: radius, switch-radius, ink, accent, edge. */
  style?: CSSProperties & Record<`--df-${string}`, string>
}

/**
 * A footer painted in ordered-dither pixels: a landscape whose clouds drift,
 * trees sway and river runs, with a patch of light under the pointer and
 * butterflies that gather around it. Honors `prefers-reduced-motion`.
 */
export function DitherFooter({
  title,
  figure,
  place,
  label,
  cta,
  copyright,
  links,
  palette,
  defaultPalette = "day",
  onPaletteChange,
  paletteSwitch = true,
  className,
  style,
  ...scene
}: DitherFooterProps) {
  const [own, setOwn] = useState(defaultPalette)
  const active = palette ?? own
  const choose = (value: DitherPalette) => {
    setOwn(value)
    onPaletteChange?.(value)
  }
  const at = PALETTES.findIndex((option) => option.value === active)
  const next = PALETTES[(at + 1) % PALETTES.length]

  return (
    <footer
      className={className ? `dither-footer ${className}` : "dither-footer"}
      style={style}
      data-palette={active}
      data-ink={scene.ink ? "" : undefined}
    >
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div className="dither-footer__frame">
        <DitherScene {...scene} palette={active} />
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
          {(cta || paletteSwitch) && (
            <div className="dither-footer__bar">
              <div>
                {label && <p className="dither-footer__label">{label}</p>}
                {cta && (
                  <a className="dither-footer__cta" href={cta.href}>
                    {cta.label} <span aria-hidden>↗</span>
                  </a>
                )}
              </div>
              {paletteSwitch && (
                // One button that steps through the palettes; its icon is the one in use
                <button
                  type="button"
                  className="dither-footer__switch"
                  aria-label={`Palette: ${PALETTES[at].label}. Switch to ${next.label}`}
                  title={`Switch to ${next.label.toLowerCase()}`}
                  onClick={() => choose(next.value)}
                >
                  {PALETTES.map((option) => (
                    <svg key={option.value} viewBox="0 0 16 16" aria-hidden data-on={option.value === active ? "" : undefined}>
                      <path d={option.icon} />
                    </svg>
                  ))}
                </button>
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
.dither-footer[data-palette=dusk]{--df-night:#442a4d}
.dither-footer[data-palette=night]{--df-night:#15253e}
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
.dither-footer__switch{
  position:relative;flex-shrink:0;width:44px;height:44px;padding:0;cursor:pointer;color:var(--df-ink);
  border:1px solid var(--df-edge);border-radius:var(--df-switch-radius,99px);
  background:#10182899;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);
  transition:transform .16s cubic-bezier(.23,1,.32,1),background-color .15s ease-out;
}
.dither-footer__switch:active{transform:scale(.97)}
/* The three icons share the spot; the one in use turns in as the last turns out */
.dither-footer__switch svg{
  position:absolute;inset:0;margin:auto;width:18px;height:18px;
  fill:none;stroke:currentColor;stroke-width:1.3;stroke-linecap:round;stroke-linejoin:round;
  opacity:0;filter:blur(2px);transform:scale(.6) rotate(-60deg);
  transition:opacity .25s ease-in-out,filter .25s ease-in-out,transform .25s cubic-bezier(.23,1,.32,1);
}
.dither-footer__switch svg[data-on]{opacity:1;filter:none;transform:none}
@media (hover:hover) and (pointer:fine){
  .dither-footer__switch:hover{background:#101828cc;color:var(--df-accent)}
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
  .dither-footer__links{line-height:1.8}
}
@media (prefers-reduced-motion:reduce){
  .dither-footer__frame,.dither-footer__cta span,.dither-footer__switch,.dither-footer__switch svg,.dither-footer__links a{transition:none}
}
`
