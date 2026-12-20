// folder.tsx
"use client"

/* eslint-disable @next/next/no-img-element -- the folder works outside Next.js too */

import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react"

export interface FolderFile {
  src: string
  alt?: string
  /** A larger copy for the viewer, when `src` is a small one. */
  full?: string
}

/** A few colours to start from. Any colour works; the glass and the back are mixed from it. */
export const FOLDER_TINTS = {
  blue: "#4f9ef4",
  sand: "#e3b55e",
  graphite: "#7d838c",
  green: "#58b878",
  rose: "#ee7f9b",
} as const

export interface FolderProps {
  name: string
  /** The pictures tucked inside. The first four are shown. */
  files?: FolderFile[]
  /** How many things the folder holds, when that is more than the pictures shown. */
  count?: number
  /** The line under the name. Defaults to the count: "Empty", "1 item", "12 items". */
  note?: string
  /** The folder's colour. The back takes it; the glass cover is white with a little of it. */
  color?: string
  /** Width in pixels. Everything else scales with it. */
  size?: number
  /** Open or shut, when you keep that yourself. */
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** Leave out the name and note under the folder. */
  bare?: boolean
  /** With the folder open, pressing a picture shows the folder's pictures large. */
  viewer?: boolean
  className?: string
  style?: CSSProperties
}

const SHOWN = 4

// The cover, as fractions of its own box: the tab is cut on it, at the top left
const COVER = "M0 .11Q0 0 .06 0H.36C.46 0 .45 .16 .56 .16H.94Q1 .16 1 .27V.89Q1 1 .94 1H.06Q0 1 0 .89Z"

/**
 * A folder with a cover of frosted glass, standing a little open. The pictures
 * inside show sharp over its edge and blurred through it; pointing at it tips
 * the cover further and lifts them; pressing it opens it and spreads them,
 * and pressing one of them then shows them all large.
 * They rise above the folder by about a third of its width, so leave that
 * much room over it.
 */
export function Folder({
  name,
  files = [],
  count,
  note,
  color,
  size = 160,
  open,
  defaultOpen = false,
  onOpenChange,
  bare = false,
  viewer = true,
  className,
  style,
}: FolderProps) {
  const [own, setOwn] = useState(defaultOpen)
  /** The picture shown large, by its place in `files`. */
  const [viewing, setViewing] = useState<number | null>(null)
  /** The pictures in the folder, so the viewer can grow out of one and go back into it. */
  const prints = useRef<(HTMLElement | null)[]>([])
  const clip = `fd-${useId().replace(/:/g, "")}`
  const isOpen = open ?? own
  const shown = files.slice(0, SHOWN)
  const total = count ?? files.length
  const line = note ?? (total === 0 ? "Empty" : total === 1 ? "1 item" : `${total} items`)

  const toggle = () => {
    if (open === undefined) setOwn(!isOpen)
    onOpenChange?.(!isOpen)
  }

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div
        className={className ? `fd ${className}` : "fd"}
        data-open={isOpen || undefined}
        style={{ fontSize: size / 10, ...(color ? { "--fd-color": color } : null), ...style } as CSSProperties}
      >
        {/* The whole folder is this one button; the pictures sit over it once it is open */}
        <button type="button" className="fd__toggle" aria-expanded={isOpen} aria-label={`${name}, ${line}`} onClick={toggle} />
        <span className="fd__body">
          <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
            <clipPath id={clip} clipPathUnits="objectBoundingBox">
              <path d={COVER} />
            </clipPath>
          </svg>
          <span className="fd__back" aria-hidden="true" />
          {/* The first picture is in front, so it is drawn last */}
          {shown
            .map((file, index) => {
              const place = { "--i": index, "--n": shown.length } as CSSProperties
              const picture = <img src={file.src} alt={viewer ? "" : (file.alt ?? "")} draggable={false} loading="lazy" />
              return viewer ? (
                <button
                  key={`${file.src}-${index}`}
                  ref={(el) => {
                    prints.current[index] = el
                  }}
                  type="button"
                  className="fd__file"
                  style={place}
                  tabIndex={isOpen ? 0 : -1}
                  aria-label={`View ${file.alt || `picture ${index + 1}`} in ${name}`}
                  onClick={() => setViewing(index)}
                >
                  {picture}
                </button>
              ) : (
                <span key={`${file.src}-${index}`} className="fd__file" style={place}>
                  {picture}
                </span>
              )
            })
            .reverse()}
          {/* The cover is over the pictures, so a press on it has to be passed on to the folder */}
          <span className="fd__front" aria-hidden="true" onClick={toggle}>
            <span className="fd__glass" style={{ clipPath: `url(#${clip})` }} />
            <svg className="fd__edge" viewBox="0 0 1 1" preserveAspectRatio="none">
              <path d={COVER} vectorEffect="non-scaling-stroke" />
            </svg>
          </span>
        </span>
        {!bare && (
          <span className="fd__label" aria-hidden="true">
            <span className="fd__name">{name}</span>
            <span className="fd__note">{line}</span>
          </span>
        )}
      </div>
      {viewing !== null && files[viewing] ? (
        <FolderViewer
          name={name}
          files={files}
          at={viewing}
          origin={(index) => prints.current[index] ?? null}
          onMove={setViewing}
          onClose={() => setViewing(null)}
        />
      ) : null}
    </>
  )
}

const EASE = "cubic-bezier(.23,1,.32,1)"
/** The flight out of the folder, and back into it; the dark round the picture fades with the flight home. */
const OPEN_MS = 420
const CLOSE_MS = 280

/**
 * The folder's pictures, large: one on the stage, the rest in a row under it.
 * It grows out of the picture that was pressed and goes back into the one it
 * is showing; a turn to another picture slides in from the side it lies on.
 */
function FolderViewer({
  name,
  files,
  at,
  origin,
  onMove,
  onClose,
}: {
  name: string
  files: FolderFile[]
  at: number
  /** The picture in the folder for a file, when it is one of those shown there. */
  origin: (index: number) => HTMLElement | null
  onMove: (index: number) => void
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const shown = useRef<HTMLImageElement>(null)
  const leaving = useRef(false)
  const swipe = useRef<{ x: number; moved: boolean } | null>(null)
  /** Which way the last turn went: 1 to a later picture, -1 to an earlier one. */
  const [dir, setDir] = useState<1 | -1 | null>(null)
  /** The picture on its way out. */
  const [gone, setGone] = useState<number | null>(null)
  // Width over height for each picture, so the stage has its shape before the large copy arrives
  const [shapes, setShapes] = useState<Record<number, number>>(() => {
    const small = origin(at)?.querySelector("img")
    return small?.naturalWidth ? { [at]: small.naturalWidth / small.naturalHeight } : {}
  })
  const file = files[at]
  const shapeOf = (index: number) => ({ "--fd-shape": shapes[index] ?? 1.4 }) as CSSProperties
  const learn = (index: number, image: HTMLImageElement) => {
    if (image.naturalWidth) setShapes((known) => ({ ...known, [index]: image.naturalWidth / image.naturalHeight }))
  }

  const go = (index: number, way: 1 | -1) => {
    if (index === at || leaving.current) return
    setDir(way)
    setGone(at)
    onMove(index)
  }
  const step = (way: 1 | -1) => go((at + way + files.length) % files.length, way)

  /** Move the large picture from its place in the folder (opening) or back to it. */
  const fly = (opening: boolean) => {
    const large = shown.current
    const small = origin(at)
    if (!large || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null
    const to = large.getBoundingClientRect()
    const from = small?.getBoundingClientRect()
    const far =
      from?.width && to.width
        ? `translate(${from.left + from.width / 2 - to.left - to.width / 2}px,${from.top + from.height / 2 - to.top - to.height / 2}px) scale(${Math.max(from.width / to.width, from.height / to.height)})`
        : "scale(.94)"
    if (opening) {
      return large.animate(
        [
          { transform: far, opacity: from?.width ? 0.7 : 0 },
          { transform: "none", opacity: 1 },
        ],
        { duration: OPEN_MS, easing: EASE, fill: "forwards" }
      )
    }
    // Home again: the large copy lands on the small one and dissolves into it over the last
    // stretch, so there is no frame where one picture is swapped for another. (The two never
    // match exactly: the large one has the picture's own shape, the small one the folder's.)
    large.animate([{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], {
      duration: CLOSE_MS,
      easing: "ease-in",
      fill: "forwards",
    })
    return large.animate([{ transform: "none" }, { transform: far }], { duration: CLOSE_MS, easing: EASE, fill: "forwards" })
  }

  // A modal dialog: over everything, focus kept inside it, Escape to leave
  useLayoutEffect(() => {
    const el = dialog.current
    if (!el || el.open) return
    el.showModal()
    fly(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when it opens
  }, [])

  const leave = () => {
    const el = dialog.current
    if (!el || leaving.current) return
    leaving.current = true
    el.dataset.leaving = ""
    const flight = fly(false)
    if (flight) flight.finished.then(() => el.close(), () => el.close())
    else el.close()
  }

  // A drag across the picture turns to the next or the one before
  const down = (event: PointerEvent<HTMLDivElement>) => {
    swipe.current = { x: event.clientX, moved: false }
  }
  const up = (event: PointerEvent<HTMLDivElement>) => {
    const from = swipe.current
    if (!from || files.length < 2) return
    const by = event.clientX - from.x
    if (Math.abs(by) > 48) {
      from.moved = true
      step(by < 0 ? 1 : -1)
    }
  }

  return (
    <dialog
      ref={dialog}
      className="fd-view"
      aria-label={`${name}, picture ${at + 1} of ${files.length}`}
      onClose={onClose}
      onCancel={(event) => {
        // Escape: leave the same way as the button
        event.preventDefault()
        leave()
      }}
      onClick={(event) => {
        // A press on the dark around the pictures, unless it was the end of a drag
        const drag = swipe.current?.moved
        swipe.current = null
        if (!drag && (event.target === event.currentTarget || (event.target as HTMLElement).dataset.shut !== undefined)) leave()
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") step(1)
        else if (event.key === "ArrowLeft") step(-1)
      }}
    >
      <div className="fd-view__top">
        <span className="fd-view__name">{name}</span>
        <span className="fd-view__count">
          {at + 1} / {files.length}
        </span>
        <button type="button" className="fd-view__key" aria-label="Close" onClick={leave}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="m4 4 8 8m0-8-8 8" />
          </svg>
        </button>
      </div>
      <div className="fd-view__stage" data-shut="">
        {files.length > 1 && (
          <button type="button" className="fd-view__key fd-view__turn" aria-label="Previous" onClick={() => step(-1)}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M10 3 5 8l5 5" />
            </svg>
          </button>
        )}
        <div className="fd-view__frame" data-shut="" onPointerDown={down} onPointerUp={up}>
          {gone !== null && files[gone] ? (
            <img
              key={`gone-${gone}`}
              className="fd-view__shown fd-view__gone"
              data-dir={dir ?? undefined}
              src={files[gone].full ?? files[gone].src}
              alt=""
              draggable={false}
              style={shapeOf(gone)}
              onAnimationEnd={() => setGone(null)}
            />
          ) : null}
          {/* Keyed, so each picture comes in afresh; the small copy shows until the large one has arrived */}
          <img
            key={at}
            ref={shown}
            className="fd-view__shown"
            data-dir={dir ?? undefined}
            src={file.full ?? file.src}
            alt={file.alt ?? ""}
            draggable={false}
            style={{ ...shapeOf(at), ...(file.full ? { backgroundImage: `url("${file.src}")` } : null) }}
            onLoad={(event) => learn(at, event.currentTarget)}
          />
        </div>
        {files.length > 1 && (
          <button type="button" className="fd-view__key fd-view__turn" aria-label="Next" onClick={() => step(1)}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="m6 3 5 5-5 5" />
            </svg>
          </button>
        )}
      </div>
      {files.length > 1 && (
        <div className="fd-view__row" data-shut="">
          {files.map((one, index) => (
            <button
              key={`${one.src}-${index}`}
              type="button"
              className="fd-view__thumb"
              aria-label={`Picture ${index + 1}`}
              aria-current={index === at || undefined}
              onClick={() => go(index, index > at ? 1 : -1)}
            >
              <img src={one.src} alt="" draggable={false} onLoad={(event) => learn(index, event.currentTarget)} />
            </button>
          ))}
        </div>
      )}
    </dialog>
  )
}

const css = `
.fd{
  --fd-color:#4f9ef4;
  --fd-paper:#fff;
  --fd-ink:currentColor;
  --fd-spring:cubic-bezier(.3,1.4,.5,1);
  /* How it stands: shut (a little open already), pointed at, open */
  --fd-tilt:-14deg;--fd-rise:0em;--fd-step:1.5em;--fd-room:3em;--fd-fan:0deg;
  box-sizing:border-box;position:relative;display:inline-flex;flex-direction:column;align-items:center;gap:1em;
  width:10em;cursor:pointer;color:inherit;font-family:inherit;line-height:1.2;-webkit-tap-highlight-color:transparent;user-select:none;
}
.fd *{box-sizing:border-box}
.fd__toggle{all:unset;position:absolute;inset:0;cursor:pointer}
@media (hover:hover){
  .fd:hover{--fd-tilt:-26deg;--fd-rise:1.1em;--fd-fan:3deg}
}
.fd:has(.fd__toggle:focus-visible){--fd-tilt:-26deg;--fd-rise:1.1em;--fd-fan:3deg}
.fd[data-open]{--fd-tilt:-40deg;--fd-rise:3.4em;--fd-step:2.1em;--fd-room:5.4em;--fd-fan:8deg;z-index:2}
.fd__toggle:focus-visible~.fd__body{outline:2px solid var(--fd-color);outline-offset:.7em;border-radius:.8em}

.fd__body{position:relative;display:block;width:10em;height:7.6em;perspective:30em;perspective-origin:50% 30%;pointer-events:none;transition:transform .15s ease-out}
.fd:has(.fd__toggle:active) .fd__body,.fd:has(.fd__front:active) .fd__body{transform:scale(.97)}

.fd__back{position:absolute;left:.5em;right:.5em;top:0;bottom:.5em;border-radius:1em;
  background:linear-gradient(color-mix(in srgb,var(--fd-color) 72%,#fff),color-mix(in srgb,var(--fd-color) 92%,#fff));
  box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--fd-color) 45%,#fff),inset 0 1px 0 rgb(255 255 255 / .6),0 .5em 1.2em rgb(0 0 0 / .18)}

/* The pictures stand in a row, each a step to the right of the one in front of it */
.fd__file{
  all:unset;box-sizing:border-box;display:block;
  position:absolute;left:1.1em;top:.55em;width:4.9em;height:6.2em;padding:.28em;border-radius:.75em;background:var(--fd-paper);
  box-shadow:0 .1em .4em rgb(0 0 0 / .26);
  transform:
    translate(calc(var(--i) * min(var(--fd-step),var(--fd-room) / max(var(--n) - 1,1))),calc(var(--i) * .22em - var(--fd-rise) - var(--fd-lift,0em)))
    rotate(calc((var(--i) - (var(--n) - 1) / 2) * var(--fd-fan)));
  transition:transform .5s var(--fd-spring) calc(var(--i) * 40ms);
}
.fd__file img{display:block;width:100%;height:100%;object-fit:cover;border-radius:.5em;pointer-events:none}
/* Open, a picture can be pressed to see it large */
.fd[data-open] button.fd__file{pointer-events:auto;cursor:pointer}
.fd[data-open] button.fd__file:focus-visible{--fd-lift:.6em;outline:2px solid var(--fd-color);outline-offset:2px}
@media (hover:hover){
  .fd[data-open] .fd__file:hover{--fd-lift:.6em;transition-delay:0s}
}

/* The cover: wider than the back, hinged along the bottom, tipped towards you */
.fd__front{position:absolute;left:0;right:0;bottom:0;height:6.5em;pointer-events:auto;transform-origin:50% 100%;
  transform:rotateX(var(--fd-tilt));transition:transform .5s var(--fd-spring)}
/* Frosted: mostly white, a little of the folder's colour, and whatever is behind it, blurred */
.fd__glass{position:absolute;inset:0;
  background:
    linear-gradient(115deg,rgb(255 255 255 / .5),rgb(255 255 255 / 0) 34%,rgb(255 255 255 / 0) 62%,rgb(255 255 255 / .22)),
    linear-gradient(color-mix(in srgb,var(--fd-color) 12%,rgb(255 255 255 / .5)),color-mix(in srgb,var(--fd-color) 34%,rgb(255 255 255 / .3)));
  -webkit-backdrop-filter:blur(.65em) saturate(1.7) brightness(1.08);backdrop-filter:blur(.65em) saturate(1.7) brightness(1.08)}
.fd__edge{position:absolute;inset:0;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 .45em .6em rgb(0 0 0 / .16))}
.fd__edge path{fill:none;stroke:color-mix(in srgb,var(--fd-color) 22%,#fff);stroke-width:1.5}

.fd__label{position:relative;pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:.15em;max-width:100%;text-align:center;color:var(--fd-ink)}
.fd__name{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:max(12px,.8em);font-weight:600}
.fd__note{font-size:max(11px,.68em);opacity:.6}

/* The viewer */
.fd-view{box-sizing:border-box;width:100vw;height:100vh;height:100dvh;max-width:none;max-height:none;margin:0;padding:1.2em;border:0;background:none;color:#fff;
  font-family:inherit;font-size:14px;line-height:1.2;flex-direction:column;gap:1em;overflow:hidden;user-select:none;-webkit-user-select:none}
.fd-view[open]{display:flex}
.fd-view *{box-sizing:border-box}
.fd-view::backdrop{background:rgb(8 8 10 / .62);-webkit-backdrop-filter:blur(18px) saturate(1.3);backdrop-filter:blur(18px) saturate(1.3);animation:fd-dim .25s ease-out;transition:opacity .25s ease-out}
.fd-view__top,.fd-view__row,.fd-view__turn{animation:fd-dim .3s ease-out;transition:opacity .18s ease-out}
/* On the way out the picture flies home; everything round it just goes */
.fd-view[data-leaving]::backdrop,.fd-view[data-leaving] .fd-view__top,.fd-view[data-leaving] .fd-view__row,.fd-view[data-leaving] .fd-view__turn{opacity:0}
.fd-view[data-leaving]::backdrop{transition-duration:.28s}
.fd-view__top{display:flex;align-items:center;gap:.8em}
.fd-view__name{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fd-view__count{flex:1;opacity:.6;font-variant-numeric:tabular-nums}
.fd-view__key{all:unset;box-sizing:border-box;flex:none;display:grid;place-items:center;width:2.6em;height:2.6em;border-radius:50%;cursor:pointer;
  background:rgb(255 255 255 / .14);box-shadow:inset 0 0 0 1px rgb(255 255 255 / .18);transition:background-color .15s ease-out,transform .15s ease-out,opacity .18s ease-out}
.fd-view__key svg{width:1.1em;height:1.1em;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
@media (hover:hover){.fd-view__key:hover{background:rgb(255 255 255 / .26)}}
.fd-view__key:focus-visible,.fd-view__thumb:focus-visible{outline:2px solid #fff;outline-offset:2px}
.fd-view__key:active{transform:scale(.94)}
.fd-view__stage{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;gap:1em}
/* The frame is measured, so a picture can take its own shape at the largest size that fits */
.fd-view__frame{flex:1;min-width:0;height:100%;display:grid;place-items:center;container-type:size;touch-action:pan-y}
/* A print, like the ones in the folder: a white edge and round corners */
.fd-view__shown{grid-area:1/1;width:min(100cqw,calc(100cqh * var(--fd-shape,1.4)));height:auto;aspect-ratio:var(--fd-shape,1.4);object-fit:cover;padding:.45em;border-radius:1.3em;
  background:#fff center/cover no-repeat;background-origin:content-box;box-shadow:0 1.2em 3em rgb(0 0 0 / .45);will-change:transform}
/* A turn: the new one comes in from the side it lies on, the old one leaves by the other */
.fd-view__shown[data-dir="1"]{animation:fd-from-right .36s cubic-bezier(.23,1,.32,1)}
.fd-view__shown[data-dir="-1"]{animation:fd-from-left .36s cubic-bezier(.23,1,.32,1)}
.fd-view__gone{pointer-events:none}
.fd-view__gone[data-dir="1"]{animation:fd-to-left .3s cubic-bezier(.23,1,.32,1) forwards}
.fd-view__gone[data-dir="-1"]{animation:fd-to-right .3s cubic-bezier(.23,1,.32,1) forwards}
.fd-view__row{display:flex;justify-content:center;gap:.6em;overflow-x:auto;padding:.4em;scrollbar-width:none}
.fd-view__thumb{all:unset;box-sizing:border-box;flex:none;width:3.4em;height:4.2em;padding:.18em;border-radius:.6em;background:#fff;cursor:pointer;opacity:.55;
  transition:opacity .15s ease-out,transform .2s cubic-bezier(.23,1,.32,1)}
.fd-view__thumb img{display:block;width:100%;height:100%;object-fit:cover;border-radius:.44em;pointer-events:none}
.fd-view__thumb[aria-current]{opacity:1;transform:translateY(-.3em)}
@media (hover:hover){.fd-view__thumb:hover{opacity:1}}
/* A phone: the picture takes the whole width and is turned by a drag, so the side buttons go */
@media (max-width:560px){
  .fd-view{padding:.9em .7em}
  .fd-view__turn{display:none}
  .fd-view__shown{padding:.32em;border-radius:1em}
}
@keyframes fd-dim{from{opacity:0}}
@keyframes fd-from-right{from{opacity:0;transform:translateX(22%) scale(.96)}}
@keyframes fd-from-left{from{opacity:0;transform:translateX(-22%) scale(.96)}}
@keyframes fd-to-left{to{opacity:0;transform:translateX(-22%) scale(.96)}}
@keyframes fd-to-right{to{opacity:0;transform:translateX(22%) scale(.96)}}

@media (prefers-reduced-motion:reduce){
  .fd__file,.fd__front,.fd__body{transition-duration:.01s;transition-delay:0s}
  .fd-view::backdrop,.fd-view__top,.fd-view__row,.fd-view__turn,.fd-view__shown[data-dir]{animation:none}
  .fd-view__gone[data-dir]{display:none}
  .fd-view__thumb{transition:none}
}
`
