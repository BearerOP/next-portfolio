// soft-icons.tsx
"use client"

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type SVGAttributes } from "react"

type Pair<T> = readonly [T, T]
type Layer = {
  /** The same commands twice, with different numbers: the icon and its alternate. */
  d: Pair<string>
  /** Opacity of the layer in each state. */
  o?: Pair<number>
  /** How solid its fill is in each state; left out, it is a line. */
  fill?: Pair<number>
  /** A filled shape drawn with a heavier outline, which is what rounds its corners off. */
  soft?: boolean
  /** Has the icon's `cut` circle and `slash` taken out of it. */
  cut?: boolean
}
type Icon = {
  names: Pair<string>
  layers: readonly Layer[]
  /** A circle (x, y, radius) bitten out of the `cut` layers. */
  cut?: Pair<readonly [number, number, number]>
  /** A line cleared out of the `cut` layers, so a stroke through a solid shape can be seen. */
  slash?: Pair<string>
}

const circle = (x: number, y: number, r: number) =>
  `M${x - r} ${y}A${r} ${r} 0 0 1 ${x} ${y - r}A${r} ${r} 0 0 1 ${x + r} ${y}A${r} ${r} 0 0 1 ${x} ${y + r}A${r} ${r} 0 0 1 ${x - r} ${y}Z`
const round = (value: number) => Math.round(value * 100) / 100
/** Eight rays around the middle, from one radius to another. */
const rays = (from: number, to: number) =>
  Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4
    const at = (r: number) => `${round(12 + Math.cos(a) * r)} ${round(12 + Math.sin(a) * r)}`
    return `M${at(from)}L${at(to)}`
  })
const sun = rays(7.6, 9.4)
const set = rays(5, 5)

/** Twelve icons, each with the one it turns into. Drawn on a 24 grid. */
const ICONS = {
  sound: {
    names: ["Sound on", "Muted"],
    layers: [
      { d: ["M5 10H7.5L11 7.2V16.8L7.5 14H5Z", "M5 10H7.5L11 7.2V16.8L7.5 14H5Z"], fill: [1, 1], soft: true },
      { d: ["M15.2 9.2Q17.4 12 15.2 14.8", "M15.8 9.8Q18 12 20.2 14.2"] },
      { d: ["M18 6.8Q21.8 12 18 17.2", "M20.2 9.8Q18 12 15.8 14.2"] },
    ],
  },
  sidebar: {
    names: ["Sidebar open", "Sidebar closed"],
    layers: [
      { d: ["M7 5H17Q20 5 20 8V16Q20 19 17 19H7Q4 19 4 16V8Q4 5 7 5Z", "M7 5H17Q20 5 20 8V16Q20 19 17 19H7Q4 19 4 16V8Q4 5 7 5Z"] },
      { d: ["M7 5H9.5V19H7Q4 19 4 16V8Q4 5 7 5Z", "M7 5H9.5V19H7Q4 19 4 16V8Q4 5 7 5Z"], fill: [1, 0] },
      { d: ["M16 9.5L13.5 12L16 14.5", "M13.5 9.5L16 12L13.5 14.5"] },
    ],
  },
  expand: {
    names: ["Expand", "Collapse"],
    layers: [
      { d: ["M14.5 5H19V9.5", "M19 10H14V5"] },
      { d: ["M19 5L13.5 10.5", "M19.5 4.5L14 10"] },
      { d: ["M9.5 19H5V14.5", "M5 14H10V19"] },
      { d: ["M5 19L10.5 13.5", "M4.5 19.5L10 14"] },
    ],
  },
  theme: {
    names: ["Light", "Dark"],
    cut: [[25, -1, 6], [16.6, 7.8, 6]],
    layers: [
      { d: [circle(12, 12, 3), circle(12, 12, 6)], fill: [1, 1], cut: true, soft: true },
      ...sun.map((d, i) => ({ d: [d, set[i]], o: [1, 0] }) as const),
    ],
  },
  element: {
    names: ["Fire", "Water"],
    layers: [
      {
        // The flame's notch on the left opens out into the side of the drop
        d: [
          "M13 3.5C13 7 17.5 9.5 17.5 14.2C17.5 17.4 15 19.8 12 19.8C9 19.8 6.5 17.4 6.5 14.2C6.5 12 7.8 10.8 8.5 9C9.5 10.5 10.2 11 11 10.5C11.5 8.5 11.5 6 13 3.5Z",
          "M12 4C12 4 17.5 9.8 17.5 14.2C17.5 17.4 15 19.8 12 19.8C9 19.8 6.5 17.4 6.5 14.2C6.5 12.5 7.3 10.8 8.3 9.2C9 8.1 9.7 7.1 10.5 6C11 5.3 11.5 4.6 12 4Z",
        ],
        fill: [1, 1],
      },
    ],
  },
  play: {
    names: ["Play", "Pause"],
    layers: [
      { d: ["M9 7L12.5 9.2L12.5 14.8L9 17Z", "M8.3 6.7L9.3 6.7L9.3 17.3L8.3 17.3Z"], fill: [1, 1], soft: true },
      { d: ["M12.5 9.2L16.6 12L16.6 12L12.5 14.8Z", "M14.7 6.7L15.7 6.7L15.7 17.3L14.7 17.3Z"], fill: [1, 1], soft: true },
    ],
  },
  menu: {
    names: ["Menu", "Close"],
    layers: [
      { d: ["M5 7L19 7", "M6.5 6.5L17.5 17.5"] },
      { d: ["M5 12L16 12", "M12 12L12 12"], o: [1, 0] },
      { d: ["M5 17L12 17", "M6.5 17.5L17.5 6.5"] },
    ],
  },
  lock: {
    names: ["Locked", "Unlocked"],
    layers: [
      { d: ["M8.5 11V8C8.5 6 10 4.5 12 4.5C14 4.5 15.5 6 15.5 8V11", "M8.5 11V6.5C8.5 4.5 10 3 12 3C14 3 15.5 4.5 15.5 6.5V7"] },
      { d: ["M8 12.2H16Q17.8 12.2 17.8 14V17.2Q17.8 19 16 19H8Q6.2 19 6.2 17.2V14Q6.2 12.2 8 12.2Z", "M8 12.2H16Q17.8 12.2 17.8 14V17.2Q17.8 19 16 19H8Q6.2 19 6.2 17.2V14Q6.2 12.2 8 12.2Z"], fill: [1, 1], soft: true },
    ],
  },
  eye: {
    names: ["Shown", "Hidden"],
    cut: [[12, 12, 2.9], [12, 13.5, 0]],
    layers: [
      { d: ["M3.5 12C6.5 6.8 17.5 6.8 20.5 12C17.5 17.2 6.5 17.2 3.5 12Z", "M3.5 11C6.5 15.5 17.5 15.5 20.5 11C17.5 15.5 6.5 15.5 3.5 11Z"], fill: [1, 0], cut: true },
      { d: ["M12 14.4V14.4", "M12 16.6V18.6"], o: [0, 1] },
      { d: ["M8 13.8L8 13.8", "M7.4 15.6L6.4 17.3"], o: [0, 1] },
      { d: ["M16 13.8L16 13.8", "M16.6 15.6L17.6 17.3"], o: [0, 1] },
    ],
  },
  add: {
    names: ["Add", "Added"],
    layers: [
      { d: ["M5 12L12 12L19 12", "M5.5 12.5L10 17L19 7"] },
      { d: ["M12 5L12 19", "M10 17L10 17"], o: [1, 0] },
    ],
  },
  mic: {
    names: ["Mic on", "Mic off"],
    slash: ["M4.5 4.5L4.5 4.5", "M4.5 4.5L19.5 19.5"],
    layers: [
      { d: ["M12 4.2C13.3 4.2 14.3 5.2 14.3 6.5V11C14.3 12.3 13.3 13.3 12 13.3C10.7 13.3 9.7 12.3 9.7 11V6.5C9.7 5.2 10.7 4.2 12 4.2Z", "M12 4.2C13.3 4.2 14.3 5.2 14.3 6.5V11C14.3 12.3 13.3 13.3 12 13.3C10.7 13.3 9.7 12.3 9.7 11V6.5C9.7 5.2 10.7 4.2 12 4.2Z"], fill: [1, 1], soft: true, cut: true },
      { d: ["M6 11C6 14.3 8.7 17 12 17C15.3 17 18 14.3 18 11M12 17V20.5", "M6 11C6 14.3 8.7 17 12 17C15.3 17 18 14.3 18 11M12 17V20.5"], cut: true },
      { d: ["M4.5 4.5L4.5 4.5", "M4.5 4.5L19.5 19.5"], o: [0, 1] },
    ],
  },
  heart: {
    names: ["Like", "Liked"],
    layers: [
      {
        d: [
          "M12 19.8C12 19.8 4 15.4 4 9.9C4 7.3 6 5.3 8.4 5.3C9.9 5.3 11.2 6 12 7.2C12.8 6 14.1 5.3 15.6 5.3C18 5.3 20 7.3 20 9.9C20 15.4 12 19.8 12 19.8Z",
          "M12 20.3C12 20.3 3.5 15.7 3.5 9.8C3.5 7 5.6 4.8 8.3 4.8C9.8 4.8 11.2 5.5 12 6.7C12.8 5.5 14.2 4.8 15.7 4.8C18.4 4.8 20.5 7 20.5 9.8C20.5 15.7 12 20.3 12 20.3Z",
        ],
        fill: [0, 1],
      },
    ],
  },
} as const satisfies Record<string, Icon>

export type SoftIconName = keyof typeof ICONS

/** Every icon, with what it is called in each of its two states. */
export const SOFT_ICONS = (Object.keys(ICONS) as SoftIconName[]).map((name) => ({ name, names: ICONS[name].names as Pair<string> }))

// A path is split into its letters and its numbers once; a frame is the numbers in between
const TOKEN = /[a-zA-Z]|-?\d*\.?\d+/g
const split = (d: string) => (d.match(TOKEN) ?? []).map((token) => (/[a-zA-Z]/.test(token) ? token : Number(token)))
const PARSED = Object.fromEntries(
  (Object.keys(ICONS) as SoftIconName[]).map((name) => [
    name,
    (ICONS[name] as Icon).layers.map((layer) => ({ from: split(layer.d[0]), to: split(layer.d[1]) })),
  ])
) as Record<SoftIconName, { from: (string | number)[]; to: (string | number)[] }[]>

const SLASH = Object.fromEntries(
  (Object.keys(ICONS) as SoftIconName[]).map((name) => {
    const slash = (ICONS[name] as Icon).slash
    return [name, slash ? { from: split(slash[0]), to: split(slash[1]) } : null]
  })
) as Record<SoftIconName, { from: (string | number)[]; to: (string | number)[] } | null>

const mix = (a: number, b: number, t: number) => a + (b - a) * t
const unit = (value: number) => Math.min(1, Math.max(0, value))

/** The path of one layer, `t` of the way from the icon to its alternate. */
function between(name: SoftIconName, index: number, t: number) {
  const found = index < 0 ? SLASH[name] : PARSED[name][index]
  if (!found) return ""
  const { from, to } = found
  let d = ""
  for (let i = 0; i < from.length; i++) {
    const a = from[i]
    const b = to[i]
    d += typeof a === "number" && typeof b === "number" ? `${round(mix(a, b, t))} ` : a
  }
  return d
}

/** Follows `target` (0 or 1) on a spring that overshoots a little, which is what makes the change soft. */
function useSpring(target: number) {
  const [value, setValue] = useState(target)
  const state = useRef({ x: target, v: 0, raf: 0, last: 0 })

  useEffect(() => {
    const s = state.current
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      s.x = target
      s.v = 0
      setValue(target)
      return
    }
    const step = (now: number) => {
      const dt = Math.min(0.032, s.last ? (now - s.last) / 1000 : 1 / 60)
      s.last = now
      // Two half steps keep the spring steady on a slow frame
      for (let i = 0; i < 2; i++) {
        s.v += (-210 * (s.x - target) - 19 * s.v) * (dt / 2)
        s.x += s.v * (dt / 2)
      }
      if (Math.abs(s.x - target) < 0.002 && Math.abs(s.v) < 0.02) {
        s.x = target
        s.v = 0
        s.raf = 0
        setValue(target)
        return
      }
      setValue(s.x)
      s.raf = requestAnimationFrame(step)
    }
    s.last = 0
    if (s.x !== target && !s.raf) s.raf = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
  }, [target])

  return value
}

export type SoftIconProps = Omit<SVGAttributes<SVGSVGElement>, "name"> & {
  name: SoftIconName
  /** Show the alternate: muted for sound, the moon for the sun. Changing it morphs. */
  alt?: boolean
  /** Its side, in pixels. Left out, it is 1em. */
  size?: number
  /** Line weight on the 24 grid; filled shapes are rounded by a little more. */
  weight?: number
  /** Read out in place of the state's own name; pass "" inside a labelled button. */
  label?: string
}

/**
 * One of twelve solid icons with every end and corner rounded off, in the text colour.
 * Each has an alternate, and `alt` morphs it there and back: the same lines
 * move, so nothing is swapped. Honors `prefers-reduced-motion` by changing at once.
 * To put a different icon in its place, use `SoftIconSwap`.
 */
export function SoftIcon({ name, alt = false, size, weight = 2.2, label, style, ...props }: SoftIconProps) {
  const id = useId()
  const t = useSpring(alt ? 1 : 0)
  const icon: Icon = ICONS[name]
  const said = label ?? icon.names[alt ? 1 : 0]
  const cut = icon.cut && icon.cut[0].map((value, i) => round(mix(value, icon.cut![1][i], t)))

  return (
    <svg
      viewBox="0 0 24 24"
      width={size ?? "1em"}
      height={size ?? "1em"}
      fill="none"
      stroke="currentColor"
      strokeWidth={weight}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={said ? "img" : undefined}
      aria-label={said || undefined}
      aria-hidden={said ? undefined : true}
      style={{ display: "inline-block", flex: "none", verticalAlign: "-0.125em", overflow: "visible", ...style }}
      {...props}
    >
      {(cut || icon.slash) && (
        <mask id={id} maskUnits="userSpaceOnUse" x="-4" y="-4" width="32" height="32">
          <rect x="-4" y="-4" width="32" height="32" fill="#fff" stroke="none" />
          {cut && <circle cx={cut[0]} cy={cut[1]} r={Math.max(0, cut[2])} fill="#000" stroke="none" />}
          {icon.slash && <path d={between(name, -1, t)} stroke="#000" strokeWidth={weight + 3} opacity={unit(t * 3)} />}
        </mask>
      )}
      {icon.layers.map((layer, index) => (
        <path
          key={index}
          d={between(name, index, t)}
          opacity={layer.o ? unit(mix(layer.o[0], layer.o[1], t)) : undefined}
          fill={layer.fill ? "currentColor" : undefined}
          fillOpacity={layer.fill ? unit(mix(layer.fill[0], layer.fill[1], t)) : undefined}
          strokeWidth={layer.soft ? weight + 1.4 : undefined}
          mask={layer.cut && (cut || icon.slash) ? `url(#${id})` : undefined}
        />
      ))}
    </svg>
  )
}

// One icon giving way to another: the new one comes in from a quarter of its size, transparent
// and blurred, while the old one leaves the same way, both at once
const AWAY = { opacity: "0", transform: "scale(0.25)", filter: "blur(4px)" }
const HERE = { opacity: "1", transform: "scale(1)", filter: "blur(0px)" }
const SWAP = { duration: 200, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }
const useLayout = typeof window === "undefined" ? useEffect : useLayoutEffect

/** Sends one face of a swap in or out, from wherever it is at this instant. */
function fly(face: HTMLElement, arriving: boolean, gone?: () => void) {
  const now = getComputedStyle(face)
  const running = face.getAnimations()
  // A face just put on stage starts from away; one turned round mid-way carries on from where it has got to
  const from =
    arriving && running.length === 0
      ? AWAY
      : { opacity: now.opacity, transform: now.transform === "none" ? HERE.transform : now.transform, filter: now.filter === "none" ? HERE.filter : now.filter }
  const to = arriving ? HERE : AWAY
  running.forEach((animation) => animation.cancel())
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  const frames = still ? [{ opacity: from.opacity }, { opacity: to.opacity }] : [from, to]
  // One that has left stays away until it is taken off the stage; one that has arrived goes back to being plain
  const animation = face.animate(frames, { ...SWAP, fill: arriving ? "none" : "forwards" })
  if (gone) animation.onfinish = gone
}

type Face = { id: number; name: SoftIconName; alt: boolean }

export type SoftIconSwapProps = {
  name: SoftIconName
  /** Show the alternate. */
  alt?: boolean
  /**
   * How a change of `alt` is shown. "morph": the icon's own lines move to the alternate.
   * "swap": the alternate comes in over it, the way a different icon would.
   */
  change?: "morph" | "swap"
  size?: number
  weight?: number
  /** Read out in place of the state's own name; pass "" inside a labelled button. */
  label?: string
  className?: string
  style?: CSSProperties
}

/**
 * A place for one soft icon, which can be given another. When `name` changes the old icon
 * leaves as the new one arrives: scale 0.25 to 1, opacity 0 to 1 and a 4px blur clearing,
 * the old one the same in reverse, both in one box that stays the size of one icon.
 * Changed again before it is done, each turns round from where it is. A change of `alt`
 * still morphs, unless `change="swap"`. Under `prefers-reduced-motion` it only cross-fades.
 */
export function SoftIconSwap({ name, alt = false, change = "morph", size, weight, label, className, style }: SoftIconSwapProps) {
  // Every icon on stage: the one showing, and any still on their way out
  const [stage, setStage] = useState<{ faces: Face[]; showing: number }>(() => ({ faces: [{ id: 0, name, alt }], showing: 0 }))
  const nodes = useRef(new Map<number, HTMLSpanElement>())
  const shown = useRef(0)

  const top = stage.faces.find((face) => face.id === stage.showing) ?? stage.faces[0]
  if (top.name !== name || top.alt !== alt) {
    if (top.name === name && change === "morph") {
      // The same icon turning into its alternate: its own lines move
      setStage({ ...stage, faces: stage.faces.map((face) => (face === top ? { ...face, alt } : face)) })
    } else {
      // Another icon comes in over this one. If it is one still on its way out, it turns back
      const back = stage.faces.find((face) => face.name === name && face.alt === alt)
      const id = Math.max(...stage.faces.map((face) => face.id)) + 1
      setStage(back ? { ...stage, showing: back.id } : { faces: [...stage.faces, { id, name, alt }], showing: id })
    }
  }

  useLayout(() => {
    if (shown.current === stage.showing) return
    shown.current = stage.showing
    nodes.current.forEach((face, id) => {
      if (id === stage.showing) fly(face, true)
      else fly(face, false, () => setStage((value) => ({ ...value, faces: value.faces.filter((other) => other.id !== id || other.id === value.showing) })))
    })
  }, [stage.showing])

  return (
    <span className={className} style={{ display: "inline-grid", placeItems: "center", flex: "none", lineHeight: 0, verticalAlign: "-0.125em", ...style }}>
      {stage.faces.map((face) => (
        <span
          key={face.id}
          ref={(node) => {
            if (node) nodes.current.set(face.id, node)
            else nodes.current.delete(face.id)
          }}
          aria-hidden={face.id === stage.showing ? undefined : true}
          // On its own layer throughout: one handed to the compositor only for the swap can land a pixel off when it is handed back
          style={{ gridArea: "1 / 1", display: "block", lineHeight: 0, willChange: "transform" }}
        >
          <SoftIcon name={face.name} alt={face.alt} size={size} weight={weight} label={face.id === stage.showing ? label : ""} style={{ display: "block" }} />
        </span>
      ))}
    </span>
  )
}

export type SoftIconToggleProps = {
  name: SoftIconName
  /** Controlled: whether the alternate is showing. */
  alt?: boolean
  /** Uncontrolled: where it starts. */
  defaultAlt?: boolean
  onChange?: (alt: boolean) => void
  /** The icon's side, in pixels. The button is wider by its padding. */
  size?: number
  weight?: number
  /** What the button is called in each state; the icon's own names if left out. */
  labels?: Pair<string>
  /** "morph" (the default) moves the icon's lines to its alternate; "swap" brings the alternate in over it. */
  change?: "morph" | "swap"
  disabled?: boolean
  className?: string
  /** For the --si-* variables: pad, radius, hover. */
  style?: CSSProperties & Record<`--si-${string}`, string>
}

/** The icon as a button that turns it into its alternate and back. */
export function SoftIconToggle({
  name,
  alt,
  defaultAlt = false,
  onChange,
  size = 24,
  weight,
  labels,
  change,
  disabled,
  className,
  style,
}: SoftIconToggleProps) {
  const [own, setOwn] = useState(defaultAlt)
  const shown = alt ?? own
  const said = labels ?? (ICONS[name].names as Pair<string>)

  return (
    <button
      type="button"
      className={className ? `soft-toggle ${className}` : "soft-toggle"}
      style={style}
      aria-label={said[shown ? 1 : 0]}
      title={said[shown ? 1 : 0]}
      disabled={disabled}
      onClick={() => {
        setOwn(!shown)
        onChange?.(!shown)
      }}
    >
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <SoftIconSwap name={name} alt={shown} change={change} size={size} weight={weight} label="" />
    </button>
  )
}

// It takes the text colour of wherever it sits. Override the --si-* variables to restyle it.
const css = `
.soft-toggle{
  display:inline-grid;place-items:center;flex:none;box-sizing:border-box;margin:0;padding:var(--si-pad,10px);border:0;
  border-radius:var(--si-radius,32%);background:transparent;color:inherit;font:inherit;line-height:0;cursor:pointer;
  -webkit-tap-highlight-color:transparent;
  transition:background-color .2s ease-out,transform .4s cubic-bezier(.34,1.56,.64,1);
}
.soft-toggle:active:not(:disabled){transform:scale(.9);transition-duration:.2s,.12s;transition-timing-function:ease-out,cubic-bezier(.23,1,.32,1)}
.soft-toggle:disabled{opacity:.4;cursor:default}
.soft-toggle:focus-visible{outline:2px solid currentColor;outline-offset:2px}
@media (hover:hover) and (pointer:fine){
  .soft-toggle:hover:not(:disabled){background:var(--si-hover,color-mix(in srgb,currentColor 10%,transparent))}
}
@media (prefers-reduced-motion:reduce){
  .soft-toggle{transition:background-color .2s ease-out}
  .soft-toggle:active:not(:disabled){transform:none;opacity:.7}
}
`
