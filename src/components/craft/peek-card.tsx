// peek-card.tsx
"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react"
import { createPortal } from "react-dom"

/** How long the pointer rests on the first link before the card opens. */
const OPEN_MS = 160
/** Long enough to cross from a link to its card, or to the next link. */
const LINGER_MS = 140
/** The close animation, after which the card leaves the page. */
const CLOSE_MS = 160
const GAP = 10
const MARGIN = 8

/** A direction as a unit step: where the pointer came from, or went. */
type Way = { x: number; y: number }
type Shown = { id: string; anchor: HTMLElement; content: ReactNode; from: Way; at?: number }

/** Which side of the link the card opens on. */
export type PeekSide = "top" | "bottom" | "auto" | "away"
/** Where the card sits along its link. */
export type PeekAlign = "center" | "start" | "end" | "pointer"
/** How the card comes in and goes. */
export type PeekEntrance = "direction" | "grow" | "flip" | "fade"
/**
 * How the card is lit. `raised` is a key cap: a light top edge and a dark
 * bottom one inside, a faint ring outside. `accent` is the same, filled with
 * the accent colour.
 */
export type PeekSurface = "raised" | "accent"

/** A few accents to start from. Any colour works; the text on it turns dark when it is light. */
export const PEEK_ACCENTS = {
  black: "#16181c",
  white: "#ffffff",
  blue: "#2f7df6",
  green: "#1f9d3a",
  violet: "#7357f6",
  orange: "#e8590c",
  rose: "#e03e73",
} as const

/** Dark or light text for a hex colour, whichever reads on it; nothing for other notations. */
function inkOn(colour: string) {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(colour)?.[1]
  if (!hex) return undefined
  const [r, g, b] = (hex.length === 3 ? hex.split("").map((one) => one + one) : hex.match(/../g)!).map((one) => parseInt(one, 16))
  return (r * 299 + g * 587 + b * 114) / 1000 > 170 ? "#16181c" : "#ffffff"
}
/** How the card moves on its link when it is pushed. */
export type PeekWobble = "none" | "soft" | "swing" | "loose" | "jelly"

/**
 * The wobble is a spring that is let ring: its stiffness and damping, how far
 * it may turn in degrees, and how hard a push lands.
 */
const WOBBLE: Record<PeekWobble, { pull: number; drag: number; max: number; push: number } | null> = {
  none: null,
  soft: { pull: 190, drag: 16, max: 5, push: 0.6 },
  swing: { pull: 150, drag: 9, max: 9, push: 1 },
  loose: { pull: 80, drag: 4, max: 16, push: 1.5 },
  jelly: { pull: 260, drag: 9, max: 12, push: 1.2 },
}

/** Which side of the element the pointer is nearest, as a step away from its middle. */
function sideOf(event: { clientX: number; clientY: number; currentTarget: HTMLElement }): Way {
  const box = event.currentTarget.getBoundingClientRect()
  const sides: [Way, number][] = [
    [{ x: -1, y: 0 }, event.clientX - box.left],
    [{ x: 1, y: 0 }, box.right - event.clientX],
    [{ x: 0, y: -1 }, event.clientY - box.top],
    [{ x: 0, y: 1 }, box.bottom - event.clientY],
  ]
  return sides.reduce((nearest, next) => (next[1] < nearest[1] ? next : nearest))[0]
}

type Group = {
  show: (next: Shown) => void
  hide: (towards?: Way) => void
  /** The pointer slid this far sideways over a link: the card swings after it. */
  nudge: (dx: number, at: number) => void
  /** The link the card is on, while it is open. */
  openFor: string | null
  cardId: string
}

const GroupContext = createContext<Group | null>(null)

export type PeekGroupProps = {
  children: ReactNode
  /**
   * Which side of the link the card opens on. `auto` takes the side with more
   * room, `away` the side the pointer did not come from. Any of them flips
   * when there is no room.
   */
  side?: PeekSide
  /**
   * Where the card sits along the link: over its middle, flush with an end,
   * or under the pointer, which it then follows along the link.
   */
  align?: PeekAlign
  /**
   * How it comes in: from the side the pointer came from, grown out of the
   * link, folded down from it, or only faded.
   */
  entrance?: PeekEntrance
  /**
   * How it moves when pushed: `swing` turns about the link and settles,
   * `soft` barely, `loose` for a long time; `jelly` leans instead of turning.
   */
  wobble?: PeekWobble
  /** How the card is lit: raised in its own colour, or filled with the accent. */
  surface?: PeekSurface
  /**
   * The accent colour: the verified badge and the button on a raised card,
   * the fill of an `accent` one. A hex colour picks its own text colour.
   */
  accent?: string
  /** A class for the card, to set its --peek-* variables. */
  cardClassName?: string
  cardStyle?: CSSProperties & Record<`--peek-${string}`, string>
}

/**
 * Links that preview where they lead. Every `Peek` inside shares one card:
 * it grows out of the first link pointed at, then slides to the next and
 * changes its height to fit, instead of closing and opening again.
 * The card hangs from its link, over the pointer: it follows the pointer
 * along the row, swings behind it as it goes, and settles.
 * Opens on hover with a mouse and on keyboard focus; a tap just follows the link.
 */
export function PeekGroup({
  children,
  side = "top",
  align = "pointer",
  entrance = "grow",
  wobble = "swing",
  surface = "raised",
  accent,
  cardClassName,
  cardStyle,
}: PeekGroupProps) {
  const [shown, setShown] = useState<Shown | null>(null)
  const [open, setOpen] = useState(false)
  /** Where the card is, and where on it the link sits (for the origin). */
  const [spot, setSpot] = useState({ x: 0, y: 0, originX: 0, below: false, height: 0 })
  const [travels, setTravels] = useState(false)
  const card = useRef<HTMLDivElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const swing = useRef<HTMLDivElement>(null)
  const timer = useRef(0)
  const openNow = useRef(false)
  const cardId = useId()
  /** Where the card last was, to know which way a move went. */
  const lastX = useRef<number | null>(null)
  const tilt = useRef({ angle: 0, speed: 0, raf: 0, last: 0, below: false })
  /** The side the card comes in from and leaves by, as an offset in pixels. */
  const [way, setWay] = useState<Way>({ x: 0, y: 0 })
  // The accent reaches the button too, with text that reads on it
  const on = accent ? inkOn(accent) : undefined
  const tint = accent
    ? { "--peek-accent": accent, "--peek-action": accent, ...(on ? { "--peek-on-accent": on, "--peek-action-ink": on } : null) }
    : null
  /** The side picked when the card opened, kept while it moves along the row. */
  const lean = useRef<"top" | "bottom">("top")
  const leansNow = useRef(false)
  leansNow.current = wobble === "jelly"
  const spring = useRef(WOBBLE[wobble])
  spring.current = WOBBLE[wobble]

  /** Give the card a push; it swings on its link and settles. */
  const kick = useCallback((push: number) => {
    const state = tilt.current
    if (!spring.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    // Hung under its link the card trails the other way from one standing over it
    state.speed += (state.below ? push : -push) * spring.current.push
    if (state.raf) return
    state.last = 0
    const step = (now: number) => {
      const dt = state.last ? Math.min(0.032, (now - state.last) / 1000) : 1 / 60
      state.last = now
      const { pull, drag, max } = spring.current ?? WOBBLE.swing!
      state.speed += (-pull * state.angle - drag * state.speed) * dt
      state.angle = Math.max(-max, Math.min(max, state.angle + state.speed * dt))
      const resting = !spring.current || (Math.abs(state.angle) < 0.02 && Math.abs(state.speed) < 0.4)
      if (resting) state.angle = 0
      // Jelly keeps its edge on the link level and leans the rest over
      if (swing.current)
        swing.current.style.transform = leansNow.current
          ? `skewX(${(-state.angle).toFixed(2)}deg)`
          : `rotate(${state.angle.toFixed(2)}deg)`
      state.raf = resting ? 0 : requestAnimationFrame(step)
    }
    state.raf = requestAnimationFrame(step)
  }, [])
  const nudge = useCallback(
    (dx: number, at: number) => {
      if (align !== "pointer") return kick(Math.max(-60, Math.min(60, dx * 5)))
      // The card follows the pointer along the link, and its own travel swings it
      setTravels(true)
      setShown((now) => (now ? { ...now, at } : now))
    },
    [kick, align]
  )

  const show = useCallback((next: Shown) => {
    window.clearTimeout(timer.current)
    const reveal = () => {
      // Already open: this is a move, so the card travels there
      setTravels(openNow.current)
      if (!openNow.current) {
        // A first opening comes in from where the pointer did, and swings on arriving
        lastX.current = null
        lean.current = next.from.y < 0 ? "bottom" : "top"
        setWay(next.from)
        kick(next.from.x * -70)
      }
      openNow.current = true
      setShown(next)
      setOpen(true)
    }
    if (openNow.current) reveal()
    else timer.current = window.setTimeout(reveal, OPEN_MS)
  }, [kick])

  const hide = useCallback((towards?: Way) => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      openNow.current = false
      // It leaves the way the pointer went
      if (towards) setWay(towards)
      setOpen(false)
      timer.current = window.setTimeout(() => setShown(null), CLOSE_MS)
    }, LINGER_MS)
  }, [])

  const stay = () => {
    if (openNow.current) window.clearTimeout(timer.current)
  }

  // Measure the content, then put the card beside its link, inside the window
  useLayoutEffect(() => {
    if (!shown || !card.current || !body.current) return
    const link = shown.anchor.getBoundingClientRect()
    const width = card.current.offsetWidth
    const height = body.current.offsetHeight
    const centre = link.left + link.width / 2
    const left =
      align === "start"
        ? link.left
        : align === "end"
          ? link.right - width
          : (align === "pointer" ? (shown.at ?? centre) : centre) - width / 2
    const x = Math.min(Math.max(MARGIN, left), window.innerWidth - width - MARGIN)
    const above = link.top - GAP - height
    const under = link.bottom + GAP
    const want =
      side === "auto" ? (window.innerHeight - link.bottom > link.top ? "bottom" : "top") : side === "away" ? lean.current : side
    const below = want === "bottom" ? under + height <= window.innerHeight - MARGIN || above < MARGIN : above < MARGIN
    setSpot({ x, y: below ? under : above, originX: Math.min(width, Math.max(0, centre - x)), below, height })
    tilt.current.below = below
    // A move to another link: the card swings behind the way it travelled
    if (lastX.current !== null && lastX.current !== x) kick(Math.max(-130, Math.min(130, (x - lastX.current) * 1.4)))
    lastX.current = x
  }, [shown, side, align, kick])

  useEffect(() => {
    if (!open) return
    const close = () => {
      window.clearTimeout(timer.current)
      openNow.current = false
      setOpen(false)
      timer.current = window.setTimeout(() => setShown(null), CLOSE_MS)
    }
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && close()
    // The card is fixed to the window, so a scroll would leave it behind
    window.addEventListener("scroll", close, { passive: true, capture: true })
    window.addEventListener("resize", close)
    document.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("scroll", close, { capture: true })
      window.removeEventListener("resize", close)
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  useEffect(() => {
    const state = tilt.current
    return () => {
      window.clearTimeout(timer.current)
      cancelAnimationFrame(state.raf)
      state.raf = 0
    }
  }, [])

  return (
    <GroupContext.Provider value={{ show, hide, nudge, openFor: open ? (shown?.id ?? null) : null, cardId }}>
      {children}
      {shown &&
        createPortal(
          <div
            ref={card}
            className={cardClassName ? `peek-card ${cardClassName}` : "peek-card"}
            data-travels={travels ? "" : undefined}
            style={{ ...cardStyle, ...tint, transform: `translate3d(${Math.round(spot.x)}px,${Math.round(spot.y)}px,0)` }}
            onPointerEnter={stay}
            onPointerLeave={() => hide()}
          >
            <style dangerouslySetInnerHTML={{ __html: css }} />
            {/* The swing turns about the link, apart from the shell, whose own transform is eased */}
            <div
              ref={swing}
              className="peek-card__swing"
              style={{ transformOrigin: `${Math.round(spot.originX)}px ${spot.below ? "0%" : "100%"}` }}
            >
            <div
              id={cardId}
              role="tooltip"
              className="peek-card__shell"
              data-open={open && spot.height ? "" : undefined}
              data-entrance={entrance}
              data-surface={surface}
              style={
                {
                  height: spot.height || undefined,
                  transformOrigin: `${Math.round(spot.originX)}px ${spot.below ? "0%" : "100%"}`,
                  "--peek-from-x": `${way.x * 14}px`,
                  "--peek-from-y": `${way.y * 10}px`,
                  "--peek-fold": spot.below ? "-75deg" : "75deg",
                } as CSSProperties
              }
            >
              <div ref={body} key={shown.id} className="peek-card__body">
                {shown.content}
              </div>
            </div>
            </div>
          </div>,
          document.body
        )}
    </GroupContext.Provider>
  )
}

export type PeekProps = {
  /** What the card shows for this link: a `ProfilePeek`, `ActionPeek`, `ImagePeek` or `FanPeek`, or anything else. */
  card: ReactNode
  /** The link. */
  children: ReactNode
}

/** One link inside a `PeekGroup`, and the card it opens. */
export function Peek({ card, children }: PeekProps) {
  const group = useContext(GroupContext)
  const id = useId()
  const content = useRef(card)
  content.current = card
  // Nothing to show: the link is left as it is
  if (!group || !card) return <>{children}</>
  const show = (anchor: HTMLElement, from: Way, at?: number) =>
    group.show({ id, anchor, content: content.current, from, at })

  return (
    <span
      style={{ display: "inline-flex" }}
      aria-describedby={group.openFor === id ? group.cardId : undefined}
      onPointerEnter={(event) => {
        // A finger has no hover: the tap follows the link
        if (event.pointerType === "mouse") show(event.currentTarget, sideOf(event), event.clientX)
      }}
      onPointerMove={(event) => {
        if (event.pointerType === "mouse" && group.openFor === id) group.nudge(event.movementX, event.clientX)
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") group.hide(sideOf(event))
      }}
      onFocus={(event) => {
        if (event.target instanceof HTMLElement && event.target.matches(":focus-visible"))
          show(event.currentTarget, { x: 0, y: 0 })
      }}
      onBlur={() => group.hide()}
    >
      {children}
    </span>
  )
}

export type ProfilePeekProps = {
  /** A square picture; it is cropped to a circle. */
  avatar: string
  name: string
  /** With its @, e.g. "@you". */
  handle?: string
  verified?: boolean
  /** One line under the name. */
  bio?: string
  /** A few figures, e.g. following and followers. Leave out for none. */
  stats?: readonly { value: number | string; label: string }[]
}

const count = new Intl.NumberFormat("en")

/** A profile laid out for the card: picture, name and handle, a line, a few figures. */
export function ProfilePeek({ avatar, name, handle, verified, bio, stats }: ProfilePeekProps) {
  return (
    <div className="peek-profile">
      {/* eslint-disable-next-line @next/next/no-img-element -- the card works outside Next.js too */}
      <img className="peek-profile__avatar" src={avatar} alt="" width={56} height={56} />
      <p className="peek-profile__name">
        <span>{name}</span>
        {verified && (
          <svg viewBox="0 0 20 20" role="img" aria-label="Verified">
            <circle cx="10" cy="10" r="9" />
            <path d="M6 10.3l2.7 2.7L14.2 7.4" />
          </svg>
        )}
        {handle && <span className="peek-profile__handle">{handle}</span>}
      </p>
      {bio && <p className="peek-profile__bio">{bio}</p>}
      {stats && stats.length > 0 && (
        <dl className="peek-profile__stats">
          {stats.map((stat) => (
            <div key={stat.label}>
              <dd>{typeof stat.value === "number" ? count.format(stat.value) : stat.value}</dd>
              <dt>{stat.label}</dt>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}

export type ImagePeekProps = {
  /** The picture: a page's social preview, a screenshot, a photo. */
  src: string
  alt?: string
  /** Width over height. A social preview is 1200 by 630. */
  ratio?: number
  /** A line under the picture, e.g. the page's name. Leave out for the picture alone. */
  title?: string
  /** A quieter line beside it, e.g. the address. */
  detail?: string
}

/** A link's preview picture laid out for the card: the picture to the card's edges, a caption under it. */
export function ImagePeek({ src, alt = "", ratio = 1200 / 630, title, detail }: ImagePeekProps) {
  return (
    <div className="peek-image">
      {/* eslint-disable-next-line @next/next/no-img-element -- the card works outside Next.js too */}
      <img src={src} alt={alt} style={{ aspectRatio: String(ratio) }} />
      {(title || detail) && (
        <p className="peek-image__caption">
          {title && <span className="peek-image__title">{title}</span>}
          {detail && <span className="peek-image__detail">{detail}</span>}
        </p>
      )}
    </div>
  )
}

export type FanPeekProps = {
  /** Two to five read best. */
  images: readonly { src: string; alt?: string }[]
  /** `tile`: photos cropped to rounded squares. `sticker`: cut-outs, drawn as they are, each as wide as it comes. */
  shape?: "tile" | "sticker"
  /** The side of a tile, or the height of a sticker, in pixels. 104 for tiles and 148 for stickers unless set. */
  size?: number
  /** A short line on a pill under the hand, e.g. what a click on the link does. */
  caption?: string
}

/** The card's width, which the hand has to fit in. */
const FAN_WIDTH = 288

/**
 * A hand of pictures in place of a card: no surface, each picture tilted away
 * from the middle and dealt in one after another. It hangs from the link like
 * any card, so the group's wobble swings the whole hand.
 */
export function FanPeek({ images, shape = "tile", size = shape === "sticker" ? 148 : 104, caption }: FanPeekProps) {
  const count = images.length
  // Tiles overlap a little for looks, and by as much as it takes to fit the card; stickers only touch
  const overlap =
    shape === "sticker" ? size * 0.06 : count > 1 ? Math.max(size * 0.2, (count * size - FAN_WIDTH) / (count - 1)) : 0
  return (
    <div className="peek-fan-wrap">
    <div className="peek-fan" data-shape={shape}>
      {images.map((image, index) => {
        const from = index - (count - 1) / 2
        return (
          <span
            key={image.src}
            style={
              {
                width: shape === "sticker" ? undefined : size,
                height: size,
                marginLeft: index ? -overlap : 0,
                animationDelay: `${index * 45}ms`,
                "--peek-fan-turn": `${count === 1 ? -3 : from * 7}deg`,
                "--peek-fan-drop": `${Math.abs(from) * 6}px`,
              } as CSSProperties
            }
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- the card works outside Next.js too */}
            <img src={image.src} alt={image.alt ?? ""} />
          </span>
        )
      })}
    </div>
    {caption && <p className="peek-fan__caption" style={{ animationDelay: `${count * 45}ms` }}>{caption}</p>}
    </div>
  )
}

export type ActionPeekProps = {
  /** A small picture for the tile, e.g. an icon. */
  icon?: ReactNode
  title: string
  /** One line under the title, e.g. the address the button copies. */
  detail?: string
  /** What the button says. */
  label: string
  /** Where the button leads. Leave out, with `copy`, for a button that copies. */
  href?: string
  /** Text the button puts on the clipboard. */
  copy?: string
  /** What the button says for a moment after copying. */
  copiedLabel?: string
  onAction?: () => void
}

/**
 * One thing to do, laid out for the card: a tile, a title, a line, and a
 * button that is pressed like a key. It copies `copy`, or leads to `href`.
 * The link under the card still does its own job, so the button is a shortcut
 * for the pointer, not the only way.
 */
export function ActionPeek({ icon, title, detail, label, href, copy, copiedLabel = "Copied", onAction }: ActionPeekProps) {
  const [copied, setCopied] = useState(false)
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const act = async () => {
    onAction?.()
    if (copy === undefined) return
    try {
      await navigator.clipboard.writeText(copy)
      setCopied(true)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // No clipboard here: the link under the card still works
    }
  }
  const face = (
    <span key={copied ? "done" : "label"} className="peek-action__face">
      {copied && (
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M3.5 8.5l3 3 6-7" />
        </svg>
      )}
      {copied ? copiedLabel : label}
    </span>
  )

  return (
    <div className="peek-act">
      <div className="peek-act__head">
        {icon && (
          <span className="peek-act__icon" aria-hidden="true">
            {icon}
          </span>
        )}
        <p className="peek-act__text">
          <span className="peek-act__title">{title}</span>
          {detail && <span className="peek-act__detail">{detail}</span>}
        </p>
      </div>
      {href ? (
        <a className="peek-action" href={href} onClick={act}>
          {face}
        </a>
      ) : (
        <button type="button" className="peek-action" onClick={act} aria-live="polite">
          {face}
        </button>
      )}
    </div>
  )
}

// Override the --peek-* variables to restyle the card
const css = `
.peek-card,.peek-card *{box-sizing:border-box}
.peek-card{
  position:fixed;left:0;top:0;z-index:60;width:var(--peek-width,288px);max-width:calc(100vw - 16px);
  color:var(--peek-ink,#16181c);font:400 15px/1.4 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;text-align:left;
  /* The light the card is under: each has a --peek-* to override, and a dark default further down */
  --_surface:var(--peek-surface,#fff);--_edge:var(--peek-edge,rgba(15,23,42,.12));
  --_shine:var(--peek-shine,rgba(255,255,255,.95));--_shade:var(--peek-shade,rgba(15,23,42,.08));
  --_sheen:var(--peek-sheen,rgba(255,255,255,.8));--_ring:var(--peek-ring,rgba(15,23,42,.05));
  --_drop:var(--peek-shadow,0 14px 32px -14px rgba(15,23,42,.3));
  --_action:var(--peek-action,var(--peek-accent,#1d9bf0));--_action-ink:var(--peek-action-ink,#fff);
}
/* Only a move between two links travels; the first opening appears in place */
.peek-card[data-travels]{transition:transform .28s cubic-bezier(.22,1,.36,1)}
.peek-card__shell{
  /* Raised, like a key cap: lit along the top inside, dark along the bottom, a faint ring outside */
  overflow:hidden;border-radius:var(--peek-radius,22px);border:1px solid var(--_edge);
  background:linear-gradient(to bottom,var(--_sheen),transparent 55%),var(--_surface);
  box-shadow:inset 0 1px 0 var(--_shine),inset 0 -2px 0 var(--_shade),0 0 0 3px var(--_ring),var(--_drop);
  opacity:0;transform:translate(var(--peek-from-x,0),var(--peek-from-y,0)) scale(.96);
  transition:opacity .15s ease-out,transform .15s ease-out,filter .15s ease-out,height .28s cubic-bezier(.22,1,.36,1);
}
/* The other ways in: grown out of the link, folded down from it, or only faded */
.peek-card__shell[data-entrance="grow"]{transform:scale(.6)}
.peek-card__shell[data-entrance="flip"]{transform:perspective(700px) rotateX(var(--peek-fold,75deg))}
.peek-card__shell[data-entrance="fade"]{transform:none;filter:blur(6px)}
.peek-card__shell[data-open]{
  opacity:1;transform:none;filter:none;
  transition:opacity .2s ease-out,transform .25s cubic-bezier(.22,1,.36,1),filter .2s ease-out,height .28s cubic-bezier(.22,1,.36,1);
}
.peek-card__shell[data-entrance="grow"][data-open]{transition-duration:.2s,.36s,.2s,.28s;transition-timing-function:ease-out,cubic-bezier(.34,1.36,.64,1),ease-out,cubic-bezier(.22,1,.36,1)}
.peek-card__shell[data-entrance="flip"][data-open]{transform:perspective(700px) rotateX(0deg);transition-duration:.2s,.42s,.2s,.28s;transition-timing-function:ease-out,cubic-bezier(.34,1.36,.64,1),ease-out,cubic-bezier(.22,1,.36,1)}
/* Filled with the accent, like the button itself */
.peek-card__shell[data-surface="accent"]{
  --_accent:var(--peek-accent,#1d9bf0);--peek-muted:color-mix(in srgb,var(--peek-on-accent,#fff) 78%,transparent);
  --_action:var(--peek-on-accent,#fff);--_action-ink:var(--_accent);
  color:var(--peek-on-accent,#fff);border-color:color-mix(in srgb,var(--_accent) 78%,#000);
  background:linear-gradient(to bottom,color-mix(in srgb,var(--_accent) 72%,#fff),var(--_accent) 70%);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.4),inset 0 -2px 0 rgba(0,0,0,.16),0 0 0 3px color-mix(in srgb,var(--_accent) 26%,transparent),var(--_drop);
}
.peek-card__shell[data-surface="accent"] .peek-profile__name circle{fill:var(--peek-on-accent,#fff)}
.peek-card__shell[data-surface="accent"] .peek-profile__name path{stroke:var(--_accent)}
.peek-card__swing{will-change:transform}
.peek-card:not([data-travels]) .peek-card__shell{transition-property:opacity,transform,filter}
.peek-card__body{padding:var(--peek-padding,16px);animation:peek-in .25s ease-out both}
/* A card that is one thing to do is tighter, and its button's corners follow the card's */
.peek-card__body:has(>.peek-act){padding:var(--peek-action-padding,10px)}
@keyframes peek-in{from{opacity:0;filter:blur(3px);transform:translateY(4px)}}
/* A picture goes to the card's edges, inside a thin margin of the surface */
.peek-card__body:has(>.peek-image){padding:var(--peek-image-padding,6px)}
.peek-image img{display:block;width:100%;height:auto;object-fit:cover;border-radius:calc(var(--peek-radius,22px) - 6px);background:var(--_edge)}
.peek-image__caption{margin:0;padding:8px 8px 4px;display:flex;align-items:baseline;gap:6px;min-width:0}
.peek-image__title{font-weight:600;white-space:nowrap}
.peek-image__detail{color:var(--peek-muted,#5b6470);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
/* A hand of pictures has no card behind it */
.peek-card__shell:has(.peek-fan){overflow:visible;border-color:transparent;background:none;box-shadow:none}
.peek-card__body:has(>.peek-fan-wrap){padding:10px 0 6px;animation:none}
.peek-fan{display:flex;justify-content:center;align-items:flex-start}
.peek-fan span{
  position:relative;flex-shrink:0;display:block;
  transform:translateY(var(--peek-fan-drop,0)) rotate(var(--peek-fan-turn,0deg));
  animation:peek-fan-in .34s cubic-bezier(.34,1.36,.64,1) both;
}
.peek-fan img{display:block;width:100%;height:100%;object-fit:cover}
.peek-fan[data-shape="tile"] span{overflow:hidden;border-radius:16px;border:1px solid var(--_edge);background:var(--_surface);box-shadow:var(--_drop)}
.peek-fan[data-shape="sticker"] img{width:auto;filter:drop-shadow(0 6px 10px rgba(0,0,0,.35))}
/* The caption is a pill of the card's own surface, dealt in after the last picture */
.peek-fan__caption{
  position:relative;z-index:1;width:fit-content;margin:10px auto 0;padding:5px 11px;border-radius:999px;border:1px solid var(--_edge);
  background:var(--_surface);box-shadow:inset 0 1px 0 var(--_shine),var(--_drop);font-size:12px;font-weight:600;line-height:1.2;white-space:nowrap;
  animation:peek-fan-in .34s cubic-bezier(.34,1.36,.64,1) both;
}
@keyframes peek-fan-in{from{opacity:0;transform:translateY(18px) scale(.8)}}
.peek-profile__avatar{display:block;width:56px;height:56px;border-radius:50%;object-fit:cover;background:var(--_edge)}
.peek-profile__name{margin:12px 0 0;display:flex;align-items:center;gap:5px;font-weight:600;min-width:0}
.peek-profile__name span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.peek-profile__name svg{flex-shrink:0;width:17px;height:17px}
.peek-profile__name circle{fill:var(--peek-accent,#1d9bf0)}
.peek-profile__name path{fill:none;stroke:var(--_surface);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.peek-profile__handle{font-weight:400;color:var(--peek-muted,#5b6470)}
.peek-profile__bio{margin:4px 0 0;overflow-wrap:anywhere}
.peek-profile__stats{margin:12px 0 0;display:flex;flex-wrap:wrap;gap:4px 16px}
.peek-profile__stats div{display:flex;gap:5px}
.peek-profile__stats dd{margin:0;font-weight:600;font-variant-numeric:tabular-nums}
.peek-profile__stats dt{color:var(--peek-muted,#5b6470)}
.peek-act__head{display:flex;align-items:center;gap:12px;min-width:0}
.peek-act__icon{
  flex-shrink:0;display:grid;place-items:center;width:40px;height:40px;border-radius:var(--peek-action-radius,calc(var(--peek-radius,22px) - 10px));border:1px solid var(--_edge);
  background:linear-gradient(to bottom,var(--_sheen),transparent 60%),var(--_surface);
  box-shadow:inset 0 1px 0 var(--_shine),inset 0 -2px 0 var(--_shade);
}
.peek-act__icon svg,.peek-act__icon img{display:block;width:18px;height:18px}
.peek-act__text{margin:0;display:flex;flex-direction:column;min-width:0}
.peek-act__title{font-weight:600}
.peek-act__detail{color:var(--peek-muted,#5b6470);overflow-wrap:anywhere}
.peek-card__shell[data-surface="accent"] .peek-act__icon{background:color-mix(in srgb,currentColor 14%,transparent);border-color:color-mix(in srgb,currentColor 26%,transparent);box-shadow:inset 0 1px 0 rgba(255,255,255,.3)}
/* The button is a key: it sits proud until pressed, then goes in */
.peek-action{
  margin-top:10px;display:flex;width:100%;height:38px;align-items:center;justify-content:center;padding:0 14px;
  border:1px solid color-mix(in srgb,var(--_action) 78%,#000);border-radius:var(--peek-action-radius,calc(var(--peek-radius,22px) - 10px));
  background:linear-gradient(to bottom,rgba(255,255,255,.24),rgba(255,255,255,0) 62%),var(--_action);
  color:var(--_action-ink);font-family:inherit;font-size:14px;font-weight:600;line-height:1;text-decoration:none;cursor:pointer;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.4),inset 0 -2px 0 rgba(0,0,0,.16),0 0 0 3px color-mix(in srgb,var(--_action) 22%,transparent),0 1px 2px rgba(0,0,0,.22);
  transition:transform .12s ease-out,box-shadow .12s ease-out;-webkit-tap-highlight-color:transparent;
}
.peek-action:active{
  transform:translateY(1px) scale(.98);
  box-shadow:inset 0 2px 4px rgba(0,0,0,.28),0 0 0 3px color-mix(in srgb,var(--_action) 22%,transparent);
}
.peek-action:focus-visible{outline:2px solid var(--_action);outline-offset:4px}
.peek-action__face{display:inline-flex;align-items:center;gap:6px;animation:peek-face .18s ease-out both}
.peek-action__face svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
@keyframes peek-face{from{opacity:0;filter:blur(2px);transform:translateY(3px)}}
@media (prefers-color-scheme:dark){
  .peek-card{
    color:var(--peek-ink,#eceef1);
    --_surface:var(--peek-surface,#16181c);--_edge:var(--peek-edge,rgba(255,255,255,.14));
    --_shine:var(--peek-shine,rgba(255,255,255,.14));--_shade:var(--peek-shade,rgba(0,0,0,.45));
    --_sheen:var(--peek-sheen,rgba(255,255,255,.06));--_ring:var(--peek-ring,rgba(255,255,255,.05));
    --_drop:var(--peek-shadow,0 16px 36px -14px rgba(0,0,0,.8));
  }
  .peek-profile__handle,.peek-profile__stats dt,.peek-act__detail{color:var(--peek-muted,#8b95a1)}
}
@media (prefers-reduced-motion:reduce){
  .peek-card,.peek-card__shell,.peek-card__shell[data-open],.peek-action{transition:none}
  .peek-card__body,.peek-action__face,.peek-fan span,.peek-fan__caption{animation:none}
}
`
