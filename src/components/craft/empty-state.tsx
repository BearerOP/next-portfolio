// empty-state.tsx
"use client"

import type { CSSProperties, ReactNode } from "react"

export interface EmptyDrawingShape {
  /** The card's edge, a closed path in a box 50 wide and 56 high. It is drawn three deep. */
  outline: string
  /** What the front card carries: open lines in the same box. They are drawn again on hover. */
  mark: string
  /** The colour the mark takes on hover, when `accent` is not given. Any CSS colour. */
  accent?: string
}

const CARD = "M5 5h40a5 5 0 0 1 5 5v36a5 5 0 0 1-5 5H5a5 5 0 0 1-5-5V10a5 5 0 0 1 5-5Z"

/** The drawings it comes with. Pass a shape of your own for anything else. */
export const EMPTY_DRAWINGS = {
  monitors: {
    outline: CARD,
    mark: "M8 29h8l4.5-11 8.5 21 4.5-10H42",
  },
  incidents: {
    outline: "M21 6.5a4.6 4.6 0 0 1 8 0l20.2 36.5a4.6 4.6 0 0 1-4 6.8H4.8a4.6 4.6 0 0 1-4-6.8Z",
    mark: "M25 20v13M25 40.5v.01",
    accent: "var(--es-warn,var(--_warn))",
  },
  search: {
    outline: "M24 5a20 20 0 0 1 15.6 32.5l9 9a2.8 2.8 0 0 1-4 4l-9-9A20 20 0 1 1 24 5Z",
    mark: "M12 25a12 12 0 0 1 12-12",
  },
  status: {
    outline: CARD,
    mark: "M0 16h50M9 26v15M15.4 26v15M21.8 26v15M28.2 33v8M34.6 26v15M41 26v15",
  },
  team: {
    outline: CARD,
    mark: "M25 15a6 6 0 1 1 0 12a6 6 0 1 1 0-12ZM12.5 41a12.5 9.5 0 0 1 25 0",
  },
  missing: {
    outline: "M5 0h29l16 13v38a5 5 0 0 1-5 5H5a5 5 0 0 1-5-5V5a5 5 0 0 1 5-5Z",
    mark: "M10 18h30M10 25.5h30M10 33h30M10 40.5h15",
  },
} as const satisfies Record<string, EmptyDrawingShape>

export type EmptyDrawingName = keyof typeof EMPTY_DRAWINGS

/** Your colours. They can also be set in CSS, on the component or on anything around it. */
export type EmptyStyle = CSSProperties & { "--es-page"?: string; "--es-accent"?: string; "--es-warn"?: string }

interface DrawingOptions {
  /** One of the drawings it comes with, or a shape of your own. */
  drawing: EmptyDrawingName | EmptyDrawingShape
  /** The drawing's width in pixels. */
  size?: number
  /** The colour the mark takes on hover. Any CSS colour. */
  accent?: string
  /** Holds the stack fanned out, as if it were pointed at. Turning it on plays the drawing. */
  active?: boolean
}

export interface EmptyDrawingProps extends DrawingOptions {
  className?: string
  style?: EmptyStyle
}

export interface EmptyStateProps extends DrawingOptions {
  title: string
  /** What belongs here, in a sentence or two. */
  children?: ReactNode
  /** The one thing to do next: a button or a link. */
  action?: ReactNode
  align?: "start" | "center"
  /** The title's element: the page's own heading, or one under it. */
  as?: "h1" | "h2" | "h3" | "p"
  className?: string
  style?: EmptyStyle
}

// Every card is drawn flat; this leans them all the same way
const LEAN = "matrix(1 0.1 0.08 1 0 0)"
// From the back card to the front one
const STACK = [
  [2, 18],
  [10.5, 9.5],
  [19, 1],
] as const

/** The drawing on its own: three cards deep, fanning out when it, or anything around it with `es`, is pointed at. */
export function EmptyDrawing(props: EmptyDrawingProps) {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <Cards {...props} className={`es ${props.className ?? ""}`} />
    </>
  )
}

function Cards({ drawing, size = 76, accent, active, className, style }: EmptyDrawingProps) {
  const shape: EmptyDrawingShape = typeof drawing === "string" ? EMPTY_DRAWINGS[drawing] : drawing
  const mark = accent ?? shape.accent
  return (
    <svg
      viewBox="0 0 76 82"
      width={size}
      height={(size * 82) / 76}
      aria-hidden="true"
      data-active={active || undefined}
      className={`es__drawing ${className ?? ""}`}
      style={{ ...(mark && { "--es-mark": mark }), ...style } as CSSProperties}
    >
      {STACK.map(([x, y], index) => (
        <g key={index} className="es__card">
          <g transform={`translate(${x} ${y})`}>
            {/* Its thickness: the same edge, a little behind it */}
            <path d={shape.outline} transform={`translate(-2 1.8) ${LEAN}`} className="es__side" />
            <path d={shape.outline} transform={LEAN} />
            {index === STACK.length - 1 && <path d={shape.mark} transform={LEAN} pathLength={1} className="es__mark" />}
          </g>
        </g>
      ))}
    </svg>
  )
}

/**
 * What a page shows while it has nothing to list: a small line drawing, what
 * belongs here, and the one thing to do next. Pointed at, the drawing's three
 * cards fan out with a little give and the mark on the front draws itself again.
 * Honors `prefers-reduced-motion`.
 */
export function EmptyState({
  drawing,
  size,
  accent,
  active,
  title,
  children,
  action,
  align = "start",
  as: Title = "h2",
  className,
  style,
}: EmptyStateProps) {
  return (
    <div className={`es es-state ${className ?? ""}`} data-align={align} style={style}>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <Cards drawing={drawing} size={size} accent={accent} active={active} />
      <Title className="es__title">{title}</Title>
      {children && <p className="es__text">{children}</p>}
      {action && <div className="es__action">{action}</div>}
    </div>
  )
}

// The cards are filled with the page's colour, so each hides the ones behind it.
// --es-* are yours to set, here or on any parent; --_* are what is used until you do.
const css = `
:where(.es){--_page:#fff;--_accent:#0d9488;--_warn:#eab308}
:where(.dark .es){--_page:#0a0a0a;--_accent:#2dd4bf;--_warn:#facc15}
.es-state{width:100%;max-width:21rem}
.es-state[data-align=center]{margin-inline:auto;display:flex;flex-direction:column;align-items:center;text-align:center}
.es__drawing{display:block;flex:none;overflow:visible;fill:var(--es-page,var(--_page));stroke:currentColor;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}
.es__title{margin:1.75rem 0 0;font-size:.9375rem;line-height:1.4;font-weight:500;text-wrap:balance}
.es__text{margin:.5rem 0 0;font-size:.875rem;line-height:1.55;text-wrap:pretty;color:color-mix(in srgb,currentColor 62%,transparent)}
.es__action{margin-top:1.5rem}

/* Closing: quick, and without the give */
.es__card{transition:translate .26s cubic-bezier(.22,1,.36,1),stroke-opacity .26s ease-out}
.es__card:nth-child(1){stroke-opacity:.2}
.es__card:nth-child(2){stroke-opacity:.4}
.es__card:nth-child(3){stroke-opacity:.9}
.es__card:nth-child(3) .es__side{stroke-opacity:.6}
.es__mark{fill:none;stroke-opacity:.5;transition:stroke .26s ease-out,stroke-opacity .26s ease-out}

/* Fanned out: the back card and the front one part, past their places and back */
.es__drawing[data-active] .es__card{transition-duration:.52s,.2s;transition-timing-function:cubic-bezier(.34,1.7,.5,1),ease-out}
.es__drawing[data-active] .es__card:nth-child(1){translate:-4px 4px;stroke-opacity:.35}
.es__drawing[data-active] .es__card:nth-child(2){stroke-opacity:.55}
.es__drawing[data-active] .es__card:nth-child(3){translate:4px -4px;stroke-opacity:1}
.es__drawing[data-active] .es__mark{stroke:var(--es-mark,var(--es-accent,var(--_accent)));stroke-opacity:1;animation:es-draw .56s cubic-bezier(.65,0,.35,1) .06s backwards}
@media (hover:hover){
  .es:hover .es__card{transition-duration:.52s,.2s;transition-timing-function:cubic-bezier(.34,1.7,.5,1),ease-out}
  .es:hover .es__card:nth-child(1){translate:-4px 4px;stroke-opacity:.35}
  .es:hover .es__card:nth-child(2){stroke-opacity:.55}
  .es:hover .es__card:nth-child(3){translate:4px -4px;stroke-opacity:1}
  .es:hover .es__mark{stroke:var(--es-mark,var(--es-accent,var(--_accent)));stroke-opacity:1;animation:es-draw .56s cubic-bezier(.65,0,.35,1) .06s backwards}
}
@keyframes es-draw{from{stroke-dasharray:1 1;stroke-dashoffset:1}to{stroke-dasharray:1 1;stroke-dashoffset:0}}

/* Still: the colour comes and goes, and nothing moves */
@media (prefers-reduced-motion:reduce){
  .es .es__card,.es.es__drawing .es__card{translate:none!important}
  .es .es__mark,.es.es__drawing .es__mark{animation:none!important}
}
`
