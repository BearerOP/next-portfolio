// blossom-footer.tsx
"use client"

import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from "react"

export { blossomPositions } from "./blossom-footer-engine"

import {
  createBlossomScene,
  type BlossomSceneInstance,
  type BlossomSceneOptions,
} from "./blossom-footer-engine"

export type {
  BlossomBough,
  BlossomCrown,
  BlossomLayout,
  BlossomPalette,
  BlossomSceneOptions,
  BlossomWind,
} from "./blossom-footer-engine"

export type BlossomSceneProps = BlossomSceneOptions & {
  className?: string
  style?: CSSProperties
  /**
   * The element whose pointer stirs the air. Defaults to the canvas's parent,
   * so content laid over the canvas still counts.
   */
  pointerTarget?: RefObject<HTMLElement | null>
}

/**
 * The trees, the wind and the petals by themselves: a canvas that fills its
 * positioned parent. `BlossomFooter` is one layout built on it.
 */
export function BlossomScene({
  className,
  style,
  pointerTarget,
  layout,
  crown,
  bough,
  bloom,
  palette,
  wind,
  direction,
  trees,
  positions,
  petals,
  pixelSize,
  seed,
}: BlossomSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const instanceRef = useRef<BlossomSceneInstance | null>(null)
  const options = { layout, crown, bough, bloom, palette, wind, direction, trees, positions, petals, pixelSize, seed }
  const placed = positions?.join()
  // Undefined props fall back to the engine's defaults
  const defined = Object.fromEntries(
    Object.entries(options).filter(([, value]) => value !== undefined)
  ) as BlossomSceneOptions
  const latest = useRef(defined)
  latest.current = defined

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const target = pointerTarget?.current ?? canvas.parentElement ?? canvas
    instanceRef.current = createBlossomScene(canvas, target, latest.current)
    return () => {
      instanceRef.current?.destroy()
      instanceRef.current = null
    }
  }, [pointerTarget])

  useEffect(() => {
    // Spread over an explicit undefined, so positions that are removed reset
    instanceRef.current?.setOptions({ positions: undefined, ...latest.current })
  }, [layout, crown, bough, bloom, palette, wind, direction, trees, placed, petals, pixelSize, seed])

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

export type BlossomFooterProps = BlossomSceneOptions & {
  /** The line the footer leaves you with. */
  title?: string
  /** A smaller line under it. */
  note?: string
  links?: readonly { label: string; href: string }[]
  /** Anything else for the footer, laid over the sky under the links. */
  children?: ReactNode
  className?: string
  /** For the --bf-* variables: height, radius, sky, ink, muted. */
  style?: CSSProperties & Record<`--bf-${string}`, string>
}

/**
 * A footer under cherry trees in pixel art. The wind comes in gusts: the
 * canopies sway, petals come loose and ride it across, and settle on the
 * grass. Moving the pointer pushes the air. Honors `prefers-reduced-motion`.
 */
export function BlossomFooter({ title, note, links, children, className, style, ...scene }: BlossomFooterProps) {
  return (
    <footer
      className={className ? `blossom-footer ${className}` : "blossom-footer"}
      style={style}
      data-palette={scene.palette ?? "day"}
      data-layout={scene.layout ?? "grove"}
      data-direction={scene.direction ?? "right"}
    >
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <BlossomScene {...scene} />
      <div className="blossom-footer__content">
        {title && <p className="blossom-footer__title">{title}</p>}
        {note && <p className="blossom-footer__note">{note}</p>}
        {links && (
          <nav className="blossom-footer__links" aria-label="Footer links">
            {links.map((link) => (
              <a key={link.href} href={link.href}>
                {link.label}
              </a>
            ))}
          </nav>
        )}
        {children}
      </div>
    </footer>
  )
}

// Sizes follow the box it is in. Override the --bf-* variables to restyle it.
const css = `
.blossom-footer,.blossom-footer *{box-sizing:border-box}
.blossom-footer{
  --bf-ink:#3a2731;--bf-muted:#7d6470;
  position:relative;isolation:isolate;overflow:hidden;container-type:inline-size;width:100%;
  min-height:var(--bf-height,400px);border-radius:var(--bf-radius,0);
  background:var(--bf-sky,linear-gradient(180deg,#e6f1ff,#fdeef4 62%,#fff7f0));
  color:var(--bf-ink);font:400 15px/1.5 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;text-align:left;
}
.blossom-footer[data-palette=dusk],.blossom-footer[data-palette=night]{--bf-ink:#fff4ec;--bf-muted:#e3cbd8}
/* Ink is drawn in the text colour of wherever the footer sits */
.blossom-footer[data-palette=ink]{--bf-ink:currentColor;--bf-muted:currentColor;background:var(--bf-sky,transparent)}
.blossom-footer>canvas{z-index:-1}
.blossom-footer__content{padding:clamp(22px,4.5cqw,52px) clamp(20px,4.5cqw,56px) 0;max-width:640px}
/* The bough comes in from the left when the wind blows right: the words give it room */
.blossom-footer[data-layout=bough][data-direction=right] .blossom-footer__content{margin-left:auto;text-align:right}
.blossom-footer[data-layout=bough][data-direction=right] .blossom-footer__links{justify-content:flex-end}
.blossom-footer__title{margin:0;font-size:clamp(26px,4.6cqw,46px);font-weight:600;line-height:1.08;letter-spacing:-.03em;text-wrap:balance}
.blossom-footer__note{margin:10px 0 0;color:var(--bf-muted);text-wrap:pretty}
.blossom-footer[data-palette=ink] .blossom-footer__note{opacity:.65}
.blossom-footer__links{margin-top:16px;display:flex;flex-wrap:wrap;gap:8px 20px;font-weight:500}
.blossom-footer__links a{
  color:inherit;text-decoration:underline;text-decoration-color:transparent;text-underline-offset:.25em;
  transition:text-decoration-color .2s ease-out;
}
.blossom-footer :focus-visible{outline:2px solid currentColor;outline-offset:3px}
@media (hover:hover) and (pointer:fine){
  .blossom-footer__links a:hover{text-decoration-color:currentColor}
}
@media (prefers-reduced-motion:reduce){
  .blossom-footer__links a{transition:none}
}
`
