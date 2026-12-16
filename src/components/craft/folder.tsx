// folder.tsx
"use client"

/* eslint-disable @next/next/no-img-element -- the folder works outside Next.js too */

import { useState, type CSSProperties } from "react"

export interface FolderFile {
  src: string
  alt?: string
}

/** A few colours to start from. Any colour works; the shades are mixed from it. */
export const FOLDER_TINTS = {
  blue: "#4f9ef4",
  sand: "#e3b55e",
  graphite: "#7d838c",
  green: "#58b878",
  rose: "#ee7f9b",
} as const

export interface FolderProps {
  name: string
  /** The pictures tucked inside. The first five are shown. */
  files?: FolderFile[]
  /** How many things the folder holds, when that is more than the pictures shown. */
  count?: number
  /** The line under the name. Defaults to the count: "Empty", "1 item", "12 items". */
  note?: string
  /** The folder's colour. The back, the front and the shine are mixed from it. */
  color?: string
  /** Width in pixels. Everything else scales with it. */
  size?: number
  /** Open or shut, when you keep that yourself. */
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** Leave out the name and note under the folder. */
  bare?: boolean
  className?: string
  style?: CSSProperties
}

const SHOWN = 5

/**
 * A folder with its pictures tucked inside. At rest their tops show over the
 * edge; pointing at it tips the front forward and lifts them; pressing it
 * opens it and spreads them into a hand. The pictures rise above the folder
 * by about half its width, so leave that much room over it.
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
  className,
  style,
}: FolderProps) {
  const [own, setOwn] = useState(defaultOpen)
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
      <button
        type="button"
        className={className ? `fd ${className}` : "fd"}
        data-open={isOpen || undefined}
        data-empty={shown.length === 0 || undefined}
        aria-expanded={isOpen}
        aria-label={`${name}, ${line}`}
        onClick={toggle}
        style={{ fontSize: size / 10, ...(color ? { "--fd-color": color } : null), ...style } as CSSProperties}
      >
        <span className="fd__body" aria-hidden="true">
          <svg className="fd__back" viewBox="0 0 200 150">
            <path d="M0 13A13 13 0 0 1 13 0H66c9 0 13 4 17 9l4 5c4 5 8 7 16 7h84a13 13 0 0 1 13 13v103a13 13 0 0 1-13 13H13A13 13 0 0 1 0 137Z" />
          </svg>
          <span className="fd__inside" />
          {shown.map((file, index) => {
            // -1 on the left of the hand, 1 on the right
            const t = shown.length > 1 ? (index / (shown.length - 1)) * 2 - 1 : 0
            return (
              <span
                key={`${file.src}-${index}`}
                className="fd__file"
                style={{ "--t": t, "--a": Math.abs(t), "--i": index } as CSSProperties}
              >
                <img src={file.src} alt={file.alt ?? ""} draggable={false} loading="lazy" />
              </span>
            )
          })}
          <span className="fd__front" />
        </span>
        {!bare && (
          <span className="fd__label" aria-hidden="true">
            <span className="fd__name">{name}</span>
            <span className="fd__note">{line}</span>
          </span>
        )}
      </button>
    </>
  )
}

const css = `
.fd{
  --fd-color:#4f9ef4;
  --fd-paper:#fff;
  --fd-ink:currentColor;
  --fd-spring:cubic-bezier(.3,1.5,.5,1);
  /* How the hand of pictures sits: shut, pointed at, open */
  --fd-rise:1.5em;--fd-spread:.9em;--fd-fan:5deg;--fd-arc:.3em;--fd-tilt:0deg;--fd-shine:0;
  all:unset;box-sizing:border-box;position:relative;display:inline-flex;flex-direction:column;align-items:center;gap:.7em;
  width:10em;cursor:pointer;color:inherit;font-family:inherit;line-height:1.2;-webkit-tap-highlight-color:transparent;user-select:none;
}
.fd *{box-sizing:border-box}
@media (hover:hover){
  .fd:hover{--fd-rise:2.5em;--fd-spread:1.5em;--fd-fan:9deg;--fd-arc:.45em;--fd-tilt:-20deg;--fd-shine:.5}
}
.fd:focus-visible{--fd-rise:2.5em;--fd-spread:1.5em;--fd-fan:9deg;--fd-arc:.45em;--fd-tilt:-20deg;--fd-shine:.5}
.fd[data-open]{--fd-rise:3.9em;--fd-spread:2.5em;--fd-fan:12deg;--fd-arc:.8em;--fd-tilt:-34deg;--fd-shine:1}
.fd:focus-visible .fd__body{outline:2px solid var(--fd-color);outline-offset:.5em;border-radius:.7em}

.fd__body{position:relative;display:block;width:10em;height:7.5em;perspective:36em;transition:transform .15s ease-out}
.fd:active .fd__body{transform:scale(.97)}

.fd__back{position:absolute;inset:0;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 .4em .5em rgb(0 0 0 / .14))}
.fd__back path{fill:color-mix(in srgb,var(--fd-color) 76%,#000)}
/* The inside, darker towards the bottom where the front shades it */
.fd__inside{position:absolute;left:.35em;right:.35em;top:1.4em;bottom:.35em;border-radius:.4em;
  background:linear-gradient(rgb(0 0 0 / .05),rgb(0 0 0 / .32))}

.fd__file{
  position:absolute;left:50%;bottom:.45em;width:4.4em;height:5.6em;margin-left:-2.2em;padding:.2em;border-radius:.34em;
  background:var(--fd-paper);box-shadow:0 .1em .35em rgb(0 0 0 / .28),0 0 0 .5px rgb(0 0 0 / .12);
  transform:
    translate(calc(var(--t) * var(--fd-spread)),calc(var(--a) * var(--fd-arc) - var(--fd-rise) - var(--fd-lift,0em)))
    rotate(calc(var(--t) * var(--fd-fan)));
  transition:transform .5s var(--fd-spring) calc(var(--i) * 35ms);
}
.fd__file img{display:block;width:100%;height:100%;object-fit:cover;border-radius:.2em;pointer-events:none}
@media (hover:hover){
  .fd[data-open] .fd__file:hover{--fd-lift:.7em;transition-delay:0s}
}

.fd__front{
  position:absolute;left:0;right:0;bottom:0;height:5.7em;border-radius:.45em .45em .975em .975em;transform-origin:50% 100%;
  transform:rotateX(var(--fd-tilt));transition:transform .45s var(--fd-spring);
  background:linear-gradient(color-mix(in srgb,var(--fd-color) 82%,#fff),var(--fd-color) 70%);
  box-shadow:inset 0 1px 0 rgb(255 255 255 / .45),inset 0 -1px 0 rgb(0 0 0 / .12),0 -.12em .3em rgb(0 0 0 / .14);
}
/* The front catches the light as it tips forward */
.fd__front::after{content:"";position:absolute;inset:0;border-radius:inherit;opacity:var(--fd-shine);transition:opacity .3s ease-out;
  background:linear-gradient(rgb(255 255 255 / .3),rgb(255 255 255 / 0) 60%)}

.fd__label{display:flex;flex-direction:column;align-items:center;gap:.15em;max-width:100%;text-align:center;color:var(--fd-ink)}
.fd__name{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:max(12px,.8em);font-weight:600}
.fd__note{font-size:max(11px,.68em);opacity:.6}

@media (prefers-reduced-motion:reduce){
  .fd__file,.fd__front,.fd__body{transition-duration:.01s;transition-delay:0s}
}
`
