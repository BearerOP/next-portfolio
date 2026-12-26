// card-spread.tsx
"use client"

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react"

export interface SpreadCard {
  src: string
  /** A larger copy for the preview. The small one stands in until it has loaded. */
  full?: string
  /** What is in the picture. */
  alt?: string
}

export interface CardSpreadProps {
  cards: readonly SpreadCard[]
  /** What the cards are, for screen readers. */
  label?: string
  /** A card's widest, in px; it is 3 by 4. In a narrow box the cards are smaller and closer together. */
  size?: number
  /** The turn from one card to the next, in degrees. */
  angle?: number
  /** How far down the point they all turn around is, in card heights. Further makes a flatter arc. */
  pivot?: number
  /** Starts spread out. */
  defaultOpen?: boolean
  /** The number over a raised card, and in the preview. */
  numbers?: boolean
  /** The preview opened on a card, turned to another, or closed (null). */
  onPreview?: (index: number | null) => void
  className?: string
  style?: CSSProperties
}

/** How much of the angle is left between the cards in a narrow box. */
const TIGHT = 0.55
const EASE = "cubic-bezier(.22,1,.36,1)"
const OPEN_MS = 460
const CLOSE_MS = 340

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
const numberOf = (index: number) => String(index + 1).padStart(2, "0")

/** How wide the spread is, and how far its outer cards drop, in card widths. */
function reach(steps: number, angle: number, pivot: number) {
  const turn = (Math.min(80, steps * angle) * Math.PI) / 180
  const radius = (4 / 3) * (pivot - 0.5)
  return {
    wide: 2 * (radius * Math.sin(turn) + 0.5 * Math.cos(turn) + (2 / 3) * Math.sin(turn)) + 0.08,
    drop: Math.max(0, radius * (1 - Math.cos(turn)) + 0.5 * Math.sin(turn) + (2 / 3) * (Math.cos(turn) - 1)),
  }
}

/**
 * A stack of pictures that spreads into an arc when it is pointed at. The card under the pointer
 * rises along its own tilt; press it and it flies up into a large preview, and back when it is closed.
 * On a touch screen the first tap spreads the stack and the next one opens a card.
 */
export function CardSpread({
  cards,
  label = "Pictures",
  size = 200,
  angle = 8.5,
  pivot = 4.5,
  defaultOpen = false,
  numbers = true,
  onPreview,
  className = "",
  style,
}: CardSpreadProps) {
  const [open, setOpen] = useState(defaultOpen)
  /** The card in the preview. Its place in the spread is empty meanwhile. */
  const [viewing, setViewing] = useState<number | null>(null)
  const fan = useRef<HTMLDivElement>(null)
  const items = useRef<(HTMLButtonElement | null)[]>([])
  const closing = useRef(0)
  const lead = Math.floor((cards.length - 1) / 2)
  const steps = Math.max(lead, cards.length - 1 - lead)

  const spread = () => {
    window.clearTimeout(closing.current)
    setOpen(true)
  }
  const gather = (wait = 0) => {
    window.clearTimeout(closing.current)
    closing.current = window.setTimeout(() => setOpen(false), wait)
  }
  useEffect(() => () => window.clearTimeout(closing.current), [])

  // A finger never leaves: a tap somewhere else gathers the cards
  useEffect(() => {
    if (!open || viewing !== null) return
    const tap = (event: globalThis.PointerEvent) => {
      if (event.pointerType !== "mouse" && !fan.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener("pointerdown", tap)
    return () => document.removeEventListener("pointerdown", tap)
  }, [open, viewing])

  const view = (index: number | null) => {
    setViewing(index)
    onPreview?.(index)
  }
  const back = useRef<number | null>(null)
  const closed = () => {
    if (viewing === null) return
    back.current = viewing
    view(null)
  }
  // Once the card is back in its place it can take the focus
  useLayoutEffect(() => {
    if (viewing !== null || back.current === null) return
    const card = items.current[back.current]
    back.current = null
    card?.focus({ preventScroll: true })
    if (!fan.current?.matches(":hover") && !card?.matches(":focus-visible")) gather(420)
  }, [viewing])

  // Gathered, only the top card can be reached, so the focus does not stay on one under it
  useLayoutEffect(() => {
    if (open) return
    const on = items.current.indexOf(document.activeElement as HTMLButtonElement)
    if (on !== -1 && on !== lead) items.current[lead]?.focus({ preventScroll: true })
  }, [open, lead])

  // The card in the preview was taken off the list
  const lost = viewing !== null && !cards[viewing]
  useEffect(() => {
    if (!lost) return
    setViewing(null)
    onPreview?.(null)
    setOpen(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when it is lost
  }, [lost])

  if (!cards.length) return null
  const full = reach(steps, angle, pivot)
  const tight = reach(steps, angle * TIGHT, pivot)

  return (
    <div className={`csp ${className}`} style={style}>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div
        ref={fan}
        className="csp__fan"
        role="group"
        aria-label={label}
        data-open={open || undefined}
        style={
          {
            "--size": `${size}px`,
            "--wide": full.wide.toFixed(4),
            "--drop": full.drop.toFixed(4),
            "--wide-tight": tight.wide.toFixed(4),
            "--drop-tight": tight.drop.toFixed(4),
            "--pivot": `${pivot * 100}%`,
          } as CSSProperties
        }
        onPointerLeave={(event) => {
          // Not when a card was pressed and the preview came between; and not at once, so a slip off the edge is forgiven
          if (event.pointerType === "mouse" && viewing === null && !fan.current?.querySelector(":focus-visible")) gather(140)
        }}
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse" && open) spread()
        }}
        onFocus={(event) => {
          if (event.target.matches(":focus-visible")) spread()
        }}
        onBlur={(event) => {
          if (viewing === null && !event.currentTarget.contains(event.relatedTarget) && !event.currentTarget.matches(":hover")) gather()
        }}
      >
        {cards.map((card, index) => {
          const step = index - lead
          const away = Math.abs(step)
          return (
            <button
              key={`${card.src}-${index}`}
              ref={(element) => {
                items.current[index] = element
              }}
              type="button"
              className="csp__card"
              data-lead={step === 0 || undefined}
              data-away={viewing === index || undefined}
              // Gathered, the stack is one stop; spread, every card is
              tabIndex={open || step === 0 ? 0 : -1}
              aria-label={open ? `View ${card.alt || `picture ${index + 1}`}` : `${label}, ${cards.length}`}
              aria-hidden={(!open && step !== 0) || undefined}
              aria-expanded={open ? undefined : false}
              aria-haspopup={open ? "dialog" : undefined}
              style={
                {
                  zIndex: cards.length - away,
                  "--turn": `${step * angle}deg`,
                  "--peek": `${Math.max(-2, Math.min(2, step)) * 1.1}deg`,
                  "--grow": step === 0 ? 1.04 : Math.max(0.7, 1 - away * 0.03),
                  "--late": `${Math.max(0, away - 1) * 50}ms`,
                } as CSSProperties
              }
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") spread()
              }}
              onClick={() => {
                // Also when it is open: it may be about to gather
                spread()
                if (open) view(index)
              }}
            >
              <span className="csp__lift">
                {numbers && (
                  <span className="csp__number" aria-hidden="true">
                    {numberOf(index)}
                  </span>
                )}
                <span className="csp__face">
                  <img src={card.src} alt="" draggable={false} />
                </span>
              </span>
            </button>
          )
        })}
      </div>
      {viewing !== null && cards[viewing] && (
        <Preview cards={cards} label={label} at={viewing} numbers={numbers} cardAt={(index) => items.current[index] ?? null} onMove={view} onClose={closed} />
      )}
    </div>
  )
}

/**
 * One card, large. It grows out of the card that was pressed, turning upright and uncovering what
 * the card's shape cut off, and goes back the same way into the card it is showing by then.
 */
function Preview({
  cards,
  label,
  at,
  numbers,
  cardAt,
  onMove,
  onClose,
}: {
  cards: readonly SpreadCard[]
  label: string
  at: number
  numbers: boolean
  cardAt: (index: number) => HTMLElement | null
  onMove: (index: number) => void
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const picture = useRef<HTMLImageElement>(null)
  const leaving = useRef(false)
  const swipe = useRef<{ x: number; moved: boolean } | null>(null)
  /** The last turn: which card it left, and which way, 1 to a later one. */
  const [turn, setTurn] = useState<{ from: number; way: 1 | -1 } | null>(null)
  // The small copy is on the page already, so the picture has its shape before the large one arrives
  const smallShape = (index: number) => {
    const image = cardAt(index)?.querySelector("img")
    return image?.naturalWidth ? image.naturalWidth / image.naturalHeight : undefined
  }
  /** Shapes learned from the large picture, where the small one had not loaded yet. */
  const [shapes, setShapes] = useState<Record<number, number>>({})
  const shapeOf = (index: number) => ({ "--shape": shapes[index] ?? smallShape(index) ?? 0.75 }) as CSSProperties

  /** What makes the large picture look exactly like its card: same place, tilt, size, crop and corners. */
  const asCard = (): Keyframe | null => {
    const large = picture.current
    const card = cardAt(at)
    const face = card?.querySelector<HTMLElement>(".csp__face")
    if (!large || !card || !face) return null
    const width = large.offsetWidth
    const height = large.offsetHeight
    if (!width || !face.offsetWidth) return null
    const to = face.getBoundingClientRect()
    const from = large.getBoundingClientRect()
    const matrix = new DOMMatrix(getComputedStyle(card).transform)
    // The page may show the whole spread at another scale, as a zoomed-out demo does
    const root = card.parentElement!
    const zoom = root.getBoundingClientRect().width / root.offsetWidth || 1
    const grown = (Number.parseFloat(getComputedStyle(face).scale) || 1) * zoom
    const w = face.offsetWidth * grown
    const h = face.offsetHeight * grown
    const scale = Math.max(w / width, h / height)
    const x = to.left + to.width / 2 - from.left - from.width / 2
    const y = to.top + to.height / 2 - from.top - from.height / 2
    const corner = (Number.parseFloat(getComputedStyle(face).borderTopLeftRadius) * grown) / scale
    return {
      transform: `translate(${x}px,${y}px) rotate(${(Math.atan2(matrix.b, matrix.a) * 180) / Math.PI}deg) scale(${scale})`,
      clipPath: `inset(${(height - h / scale) / 2}px ${(width - w / scale) / 2}px round ${corner}px)`,
    }
  }
  const large: Keyframe = { transform: "none", clipPath: "inset(0px 0px round 18px)" }

  // A modal dialog: over everything, the focus kept inside, Escape to leave
  useLayoutEffect(() => {
    const element = dialog.current
    if (!element || element.open) return
    element.showModal()
    const card = still() ? null : asCard()
    if (card) picture.current?.animate([card, large], { duration: OPEN_MS, easing: EASE })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when it opens
  }, [])

  const leave = () => {
    const element = dialog.current
    if (!element || leaving.current) return
    leaving.current = true
    element.dataset.leaving = ""
    // It may still be on its way up or turning: it leaves from where it is, and is measured at rest
    const moving = picture.current?.getAnimations() ?? []
    const { transform, clipPath, opacity } = picture.current ? getComputedStyle(picture.current) : { transform: "none", clipPath: "none", opacity: "1" }
    const from: Keyframe = moving.length ? { transform, clipPath, opacity } : { ...large, opacity: 1 }
    moving.forEach((animation) => animation.cancel())
    const card = still() ? null : asCard()
    const flight = card && picture.current?.animate([from, { ...card, opacity: 1 }], { duration: CLOSE_MS, easing: EASE, fill: "forwards" })
    // Taken away in the same frame as the card comes back, so neither is missing for a moment
    if (flight) flight.finished.then(onClose, onClose)
    else onClose()
  }
  const move = (way: 1 | -1) => {
    if (leaving.current || cards.length < 2) return
    setTurn({ from: at, way })
    onMove((at + way + cards.length) % cards.length)
  }

  const down = (event: PointerEvent) => {
    swipe.current = { x: event.clientX, moved: false }
  }
  const up = (event: PointerEvent) => {
    const start = swipe.current
    if (!start || Math.abs(event.clientX - start.x) < 48) return
    start.moved = true
    move(event.clientX < start.x ? 1 : -1)
  }

  const card = cards[at]
  return (
    <dialog
      ref={dialog}
      className="csp-view"
      // A press on the picture leaves the focus in here, so the arrow keys go on working
      tabIndex={-1}
      aria-label={`${label}, ${at + 1} of ${cards.length}`}
      // React passes both on to a dialog this one may be inside of, which would close too
      onClose={(event) => {
        event.stopPropagation()
        onClose()
      }}
      onCancel={(event) => {
        event.stopPropagation()
        event.preventDefault()
        leave()
      }}
      onPointerDown={down}
      onPointerUp={up}
      onClick={(event) => {
        // A press anywhere but on a button closes it, unless it was the end of a swipe
        const swiped = swipe.current?.moved
        swipe.current = null
        if (!swiped && !(event.target as HTMLElement).closest("button")) leave()
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") move(1)
        if (event.key === "ArrowLeft") move(-1)
      }}
    >
      <div className="csp-view__stage">
        {turn && cards[turn.from] && (
          <img key={`from-${turn.from}-${at}`} className="csp-view__picture" data-out={turn.way} src={cards[turn.from].full ?? cards[turn.from].src} alt="" draggable={false} style={shapeOf(turn.from)} />
        )}
        <img
          key={at}
          ref={picture}
          className="csp-view__picture"
          data-in={turn?.way}
          src={card.full ?? card.src}
          alt={card.alt ?? `Picture ${at + 1}`}
          draggable={false}
          onLoad={(event) => {
            const { naturalWidth, naturalHeight } = event.currentTarget
            if (naturalHeight && !smallShape(at)) setShapes((known) => ({ ...known, [at]: naturalWidth / naturalHeight }))
          }}
          style={{ ...shapeOf(at), backgroundImage: `url("${card.src}")` }}
        />
      </div>
      {/* Says which picture came up after a turn */}
      <p className="csp-view__said" aria-live="polite">
        {turn && `${card.alt || "Picture"}, ${at + 1} of ${cards.length}`}
      </p>
      <div className="csp-view__bar">
        {cards.length > 1 && (
          <button type="button" aria-label="Previous" onClick={() => move(-1)}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M10 3 5 8l5 5" />
            </svg>
          </button>
        )}
        {numbers && cards.length > 1 && (
          <span aria-hidden="true">
            {numberOf(at)} / {numberOf(cards.length - 1)}
          </span>
        )}
        {cards.length > 1 && (
          <button type="button" aria-label="Next" onClick={() => move(1)}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="m6 3 5 5-5 5" />
            </svg>
          </button>
        )}
        <button type="button" aria-label="Close" onClick={leave}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="m4 4 8 8m0-8-8 8" />
          </svg>
        </button>
      </div>
    </dialog>
  )
}

const css = `
.csp{width:100%;container-type:inline-size;-webkit-tap-highlight-color:transparent}
.csp *,.csp-view{box-sizing:border-box}
/* Everything is measured in --w, a card's width, so a smaller box is only a smaller picture of the same thing */
.csp__fan{--w:min(var(--size),100cqw/var(--wide));--share:1;--fall:var(--drop);--room:calc(var(--w)*.04 + 1.75rem);
  position:relative;width:var(--w);height:calc(var(--room) + var(--w)*(1.37 + var(--fall)));margin:0 auto;padding-top:var(--room)}
@container (max-width:520px){.csp__fan{--w:min(var(--size),100cqw/var(--wide-tight));--share:${TIGHT};--fall:var(--drop-tight)}}

/* Every card turns around one point far below, which is what makes the arc */
.csp .csp__card{appearance:none;position:absolute;left:0;top:var(--room);width:var(--w);aspect-ratio:3/4;margin:0;padding:0;border:0;background:none;font:inherit;color:inherit;cursor:pointer;touch-action:manipulation;user-select:none;-webkit-user-select:none;
  transform-origin:50% var(--pivot);transform:rotate(var(--peek));filter:blur(1.5px);pointer-events:none;transition:transform .7s ${EASE},filter .45s ease-out}
.csp .csp__card[data-lead]{filter:none;pointer-events:auto}
.csp__fan[data-open] .csp__card{transform:rotate(calc(var(--turn)*var(--share)));filter:none;pointer-events:auto;transition-delay:var(--late)}
.csp .csp__card[data-away]{visibility:hidden}
.csp .csp__card:focus-visible{outline:none}
.csp__lift{position:relative;display:block;width:100%;height:100%;transition:translate .45s ${EASE}}
.csp__face{position:absolute;inset:0;overflow:hidden;border-radius:calc(var(--w)*.09);background:rgb(127 127 127 / .2);box-shadow:0 0 0 1px rgb(0 0 0 / .06),0 .5rem 1.5rem -.5rem rgb(0 0 0 / .3);scale:.95;transition:scale .7s ${EASE}}
.csp__card[data-lead] .csp__face{scale:1}
.csp__fan[data-open] .csp__face{scale:var(--grow)}
.csp__face img{display:block;width:100%;height:100%;max-width:none;object-fit:cover;pointer-events:none}
.csp__number{position:absolute;left:0;right:0;bottom:calc(100% + .6rem);text-align:center;font-size:.8125rem;line-height:1;letter-spacing:.04em;font-variant-numeric:tabular-nums;opacity:0;translate:0 .4rem;transition:opacity .25s ease-out,translate .45s ${EASE}}
/* The card itself stays where it is and only what is in it rises, so its foot never slips out from under the pointer */
.csp__fan[data-open] .csp__card:focus-visible .csp__lift{translate:0 calc(var(--w)*-.04)}
.csp__fan[data-open] .csp__card:focus-visible .csp__number{opacity:.6;translate:none}
.csp__card:focus-visible .csp__face{outline:2px solid currentColor;outline-offset:3px}
@media (hover:hover){
  .csp__fan[data-open] .csp__card:hover .csp__lift{translate:0 calc(var(--w)*-.04)}
  .csp__fan[data-open] .csp__card:hover .csp__number{opacity:.6;translate:none}
}

/* The preview */
.csp-view{width:100vw;height:100vh;height:100dvh;max-width:none;max-height:none;margin:0;padding:1.25rem;border:0;background:none;color:#fff;overflow:hidden;flex-direction:column;gap:1rem;cursor:zoom-out;touch-action:pan-y;user-select:none;-webkit-user-select:none}
.csp-view[open]{display:flex}
.csp-view:focus{outline:none}
.csp-view::backdrop{background:rgb(8 8 10 / .72);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);animation:csp-dim .3s ease-out;transition:opacity ${CLOSE_MS}ms ease-out}
.csp-view__bar{display:flex;align-items:center;justify-content:center;gap:.75rem;font-size:.8125rem;font-variant-numeric:tabular-nums;animation:csp-dim .3s ease-out .12s backwards;transition:opacity .16s ease-out}
.csp-view[data-leaving]::backdrop,.csp-view[data-leaving] .csp-view__bar{opacity:0}
.csp-view__said{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.csp-view__bar span{min-width:4rem;text-align:center;opacity:.7}
.csp-view .csp-view__bar button{appearance:none;display:grid;place-items:center;width:2.75rem;height:2.75rem;margin:0;padding:0;border:0;border-radius:50%;background:rgb(255 255 255 / .14);color:inherit;cursor:pointer;transition:background-color .15s,transform .15s}
.csp-view__bar button:last-child:not(:only-child){margin-left:.5rem}
.csp-view__bar svg{width:1.125rem;height:1.125rem;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.csp-view .csp-view__bar button:active{transform:scale(.94)}
.csp-view__bar button:focus-visible{outline:2px solid #fff;outline-offset:2px}
@media (hover:hover){.csp-view .csp-view__bar button:hover{background:rgb(255 255 255 / .26)}}
/* The stage is measured, so a picture takes its own shape at the largest size that fits */
.csp-view__stage{flex:1;min-height:0;display:grid;place-items:center;container-type:size}
.csp-view__picture{grid-area:1/1;display:block;width:min(100cqw,100cqh*var(--shape));height:auto;max-width:none;aspect-ratio:var(--shape);object-fit:cover;background:center/cover no-repeat;clip-path:inset(0 round 18px);will-change:transform}
.csp-view__picture[data-in]{animation:csp-in .4s ${EASE}}
.csp-view__picture[data-out]{opacity:0;pointer-events:none;animation:csp-out .3s ${EASE}}
.csp-view__picture:is([data-in="1"],[data-out="1"]){--way:1}
.csp-view__picture:is([data-in="-1"],[data-out="-1"]){--way:-1}
@keyframes csp-in{from{opacity:0;transform:translateX(calc(var(--way)*14%)) scale(.97)}}
@keyframes csp-out{from{opacity:1;transform:none}to{opacity:0;transform:translateX(calc(var(--way)*-14%)) scale(.97)}}
@keyframes csp-dim{from{opacity:0}}
@media (prefers-reduced-motion:reduce){
  .csp *,.csp-view,.csp-view *,.csp-view::backdrop{animation:none!important;transition-duration:.01s!important;transition-delay:0s!important}
}
`
