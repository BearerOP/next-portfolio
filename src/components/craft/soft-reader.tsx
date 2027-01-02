// soft-reader.tsx
"use client"

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react"

export interface SoftReaderPage {
  id: string
  /** What the page is, for screen readers and as its tab's tooltip. */
  label: string
  /** The tab's picture. One of `SOFT_READER_ICONS`, or any 24px one of your own. */
  icon?: ReactNode
  paragraphs: readonly string[]
}

/** Your colours and size. They can also be set in CSS, on the component or on anything around it. */
export type SoftReaderStyle = CSSProperties & { "--srd-card"?: string; "--srd-ink"?: string; "--srd-ratio"?: string }

export interface SoftReaderProps {
  /** One page, or several with a tab for each. */
  pages: readonly SoftReaderPage[]
  /** How much a line blurs as it leaves, as a multiple of what suits the card's height. 0 is none. */
  blur?: number
  /** How much a line shrinks as it leaves, the same way. 0 is none. */
  shrink?: number
  /** The side lines gather to as they shrink. The text itself always reads from the left. */
  align?: "left" | "center" | "right"
  /** Lines a second when the feather reads along. */
  pace?: number
  /** Lines already read when it opens, on the first page. */
  start?: number
  /** Hides the feather. */
  still?: boolean
  /** No sound. A function is asked before each one. */
  muted?: boolean | (() => boolean)
  theme?: "auto" | "light" | "dark"
  className?: string
  style?: SoftReaderStyle
}

// Where things happen, as parts of the card's height, so they hold at any size
const TOP = 0.29 // a line starts to leave here, and is gone at the top edge
const BOTTOM = 0.47 // and starts to arrive here...
const DOCK = 0.79 // ...out of nothing, behind the buttons
const WARM = 0.2 // how far to scroll before either end is at full strength
const SHRINK = 0.13 // off a line's width at the very top
const BLUR = 0.0175 // of the card's height, at the very top

const clamp = (n: number) => Math.min(1, Math.max(0, n))
const smooth = (n: number) => n * n * (3 - 2 * n)

const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect

/** Cuts a paragraph where the browser wraps it, by asking where each character landed. */
function wrap(element: HTMLElement, text: string): string[] {
  const node = element.firstChild
  if (!node) return [text]
  const range = document.createRange()
  const at = (index: number) => {
    range.setStart(node, index)
    range.setEnd(node, index + 1)
    return range.getBoundingClientRect()
  }
  const lines: string[] = []
  let start = 0
  while (start < text.length) {
    const first = at(start)
    const below = first.top + first.height / 2
    // The last character of this line, by halving what is left
    let low = start
    let high = text.length - 1
    while (low < high) {
      const middle = Math.ceil((low + high) / 2)
      const box = at(middle)
      if (box.height === 0 || box.top <= below) low = middle
      else high = middle - 1
    }
    lines.push(text.slice(start, low + 1))
    start = low + 1
  }
  return lines
}

/**
 * A card to read in. Every line is drawn by where it stands: clear in the middle, and as it
 * nears the top it shrinks toward the centre (or a side), blurs and fades, so what was read drifts off
 * rather than being cut. Lines come in the same way at the bottom, from behind the buttons.
 * The feather reads along at a slow pace. Honors `prefers-reduced-motion`.
 */
export function SoftReader({ pages, blur = 1, shrink = 1, align = "center", pace = 0.5, start = 0, still, muted = false, theme = "auto", className, style }: SoftReaderProps) {
  const id = useId()
  const [active, setActive] = useState(pages[0]?.id)
  const page = pages.find((entry) => entry.id === active) ?? pages[0]
  const index = Math.max(0, pages.indexOf(page))
  const [drifting, setDrifting] = useState(false)
  // The paragraphs cut into lines, and which text they were cut from
  const [cut, setCut] = useState<{ from: readonly string[]; lines: string[][] }>()
  const lines = cut?.from === page?.paragraphs ? cut?.lines : undefined

  const scroller = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const ruler = useRef<HTMLParagraphElement>(null)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const rows = useRef<{ element: HTMLElement; middle: number; drawn: string }[]>([])
  /** How far each page was read, to come back to. */
  const places = useRef<Record<string, number>>({})
  const calm = useRef(false)
  const look = useRef({ blur, shrink, muted })
  look.current = { blur, shrink, muted }

  const tick = (high: boolean) => {
    const { muted: quiet } = look.current
    if (!(typeof quiet === "function" ? quiet() : quiet)) sound(high)
  }

  /** Draws every line for where it stands now. Only lines that changed are touched. */
  const paint = useCallback(() => {
    const box = scroller.current
    if (!box) return
    const height = box.clientHeight
    if (!height) return
    const top = box.scrollTop
    const left = box.scrollHeight - height - top
    // At rest at either end nothing is leaving, so nothing is soft
    const head = smooth(clamp(top / (height * WARM)))
    const foot = smooth(clamp(left / (height * WARM)))
    for (const row of rows.current) {
      const y = (row.middle - top) / height
      const gone = clamp((TOP - y) / TOP) * head
      const coming = clamp((y - BOTTOM) / (DOCK - BOTTOM)) * foot
      const opacity = (1 - gone ** 1.5) * (1 - coming ** 1.1)
      const size = calm.current ? 1 : 1 - SHRINK * look.current.shrink * gone
      const soft = calm.current ? 0 : BLUR * look.current.blur * height * gone * gone
      const key = `${opacity.toFixed(3)} ${size.toFixed(4)} ${soft.toFixed(2)}`
      if (key === row.drawn) continue
      row.drawn = key
      row.element.style.opacity = opacity > 0.999 ? "" : opacity.toFixed(3)
      row.element.style.transform = size > 0.9999 ? "" : `scale(${size.toFixed(4)})`
      row.element.style.filter = soft < 0.05 ? "" : `blur(${soft.toFixed(2)}px)`
    }
  }, [])

  // Cut the paragraphs into lines: now, when the card changes width, and when a font arrives
  const paragraphs = page?.paragraphs
  useBrowserLayoutEffect(() => {
    const line = ruler.current
    if (!line || !paragraphs) return
    let width = 0
    const measure = () => {
      width = line.clientWidth
      if (!width) return
      const next = paragraphs.map((text) => {
        line.textContent = text
        return wrap(line, text)
      })
      line.textContent = ""
      setCut({ from: paragraphs, lines: next })
    }
    measure()
    const watch = new ResizeObserver(() => line.clientWidth !== width && measure())
    watch.observe(line)
    let here = true
    document.fonts?.ready.then(() => here && measure())
    return () => {
      here = false
      watch.disconnect()
    }
  }, [paragraphs])

  // Where each line stands in the page
  useBrowserLayoutEffect(() => {
    const inside = content.current
    const box = scroller.current
    if (!inside || !box) return
    rows.current = Array.from(inside.querySelectorAll<HTMLElement>("[data-line]"), (element) => ({
      element,
      middle: element.offsetTop + element.offsetHeight / 2,
      drawn: "",
    }))
    paint()
  }, [lines, paint])

  useBrowserLayoutEffect(paint, [blur, shrink, paint])

  const opening = useRef(start)
  useBrowserLayoutEffect(() => {
    const box = scroller.current
    if (!box || !page || !content.current) return
    const line = parseFloat(getComputedStyle(content.current).lineHeight) || 0
    box.scrollTop = places.current[page.id] ?? opening.current * line
    // Only the first page opens part-way in
    opening.current = 0
    paint()
  }, [page?.id, paint])

  useEffect(() => {
    const box = scroller.current
    if (!box) return
    const query = window.matchMedia("(prefers-reduced-motion: reduce)")
    const ask = () => {
      calm.current = query.matches
      paint()
    }
    ask()
    query.addEventListener("change", ask)
    let frame = 0
    const onScroll = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0
        paint()
      })
    }
    box.addEventListener("scroll", onScroll, { passive: true })
    const watch = new ResizeObserver(paint)
    watch.observe(box)
    return () => {
      cancelAnimationFrame(frame)
      query.removeEventListener("change", ask)
      box.removeEventListener("scroll", onScroll)
      watch.disconnect()
    }
  }, [paint])

  // Reading along. It gives way to the reader at once, and stops at the end or out of sight
  useEffect(() => {
    const box = scroller.current
    const inside = content.current
    if (!drifting || !box || !inside) return
    const stop = () => setDrifting(false)
    const step = parseFloat(getComputedStyle(inside).lineHeight) || 28
    let at = box.scrollTop
    let last = performance.now()
    let frame = requestAnimationFrame(function move(now) {
      at += (Math.min(now - last, 50) / 1000) * step * pace
      last = now
      box.scrollTop = at
      // A scroll position can be rounded to whole pixels; the rest is carried by the text, so it glides
      inside.style.transform = `translateY(${(box.scrollTop - at).toFixed(3)}px)`
      if (at >= box.scrollHeight - box.clientHeight) stop()
      else frame = requestAnimationFrame(move)
    })
    const watch = new IntersectionObserver(([entry]) => !entry.isIntersecting && stop())
    watch.observe(box)
    box.addEventListener("wheel", stop, { passive: true })
    box.addEventListener("pointerdown", stop)
    box.addEventListener("keydown", stop)
    return () => {
      cancelAnimationFrame(frame)
      inside.style.transform = ""
      watch.disconnect()
      box.removeEventListener("wheel", stop)
      box.removeEventListener("pointerdown", stop)
      box.removeEventListener("keydown", stop)
    }
  }, [drifting, pace])

  if (!page) return null

  const open = (next: number) => {
    const target = pages[next]
    if (!target || target.id === page.id) return
    if (scroller.current) places.current[page.id] = scroller.current.scrollTop
    setDrifting(false)
    setActive(target.id)
    tick(true)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const last = pages.length - 1
    const next = { ArrowRight: index === last ? 0 : index + 1, ArrowLeft: index === 0 ? last : index - 1, Home: 0, End: last }[event.key]
    if (next === undefined) return
    event.preventDefault()
    open(next)
    tabs.current[next]?.focus()
  }

  const readAlong = () => {
    const box = scroller.current
    if (!box) return
    tick(!drifting)
    if (drifting) return setDrifting(false)
    const over = box.scrollTop >= box.scrollHeight - box.clientHeight - 2
    // Without motion, a press turns the page instead
    if (calm.current) box.scrollTop = over ? 0 : box.scrollTop + box.clientHeight * 0.4
    else if (over) box.scrollTo({ top: 0, behavior: "smooth" })
    else setDrifting(true)
  }

  const several = pages.length > 1
  return (
    <div className={`srd ${className ?? ""}`} data-theme={theme} data-align={align} style={style}>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div className="srd__card">
        <div
          ref={scroller}
          className="srd__scroll"
          tabIndex={0}
          id={`${id}-page`}
          {...(several ? { role: "tabpanel", "aria-labelledby": `${id}-${page.id}` } : { role: "region", "aria-label": page.label })}
        >
          <div ref={content} key={page.id} className="srd__page">
            <p ref={ruler} className="srd__ruler" aria-hidden="true" />
            {page.paragraphs.map((text, place) => (
              <p key={place}>
                {lines
                  ? lines[place]?.map((line, row) => (
                      <span key={row} data-line="" className="srd__line">
                        {line}
                      </span>
                    ))
                  : text}
              </p>
            ))}
          </div>
        </div>
        {(several || !still) && (
          <div className="srd__dock">
            {several && (
              <div role="tablist" aria-label="Pages" className="srd__tabs" style={{ "--srd-count": pages.length, "--srd-at": index } as CSSProperties} onKeyDown={onKeyDown}>
                <span className="srd__pill" aria-hidden="true" />
                {pages.map((entry, place) => (
                  <button
                    key={entry.id}
                    ref={(element) => {
                      tabs.current[place] = element
                    }}
                    type="button"
                    role="tab"
                    id={`${id}-${entry.id}`}
                    aria-selected={place === index}
                    aria-controls={`${id}-page`}
                    aria-label={entry.label}
                    title={entry.label}
                    tabIndex={place === index ? 0 : -1}
                    data-sound="none"
                    onClick={() => open(place)}
                  >
                    {entry.icon ?? <span className="srd__letter">{entry.label.slice(0, 1)}</span>}
                  </button>
                ))}
              </div>
            )}
            {!still && (
              <button type="button" className="srd__feather" aria-label="Read along" title="Read along" aria-pressed={drifting} data-sound="none" onClick={readAlong}>
                {SOFT_READER_ICONS.feather}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

/** The pictures it comes with, each in two tones of the text's colour. */
export const SOFT_READER_ICONS = {
  book: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7.5 3h9A4.5 4.5 0 0 1 21 7.5v9a4.5 4.5 0 0 1-4.5 4.5h-9A4.5 4.5 0 0 1 3 16.5v-9A4.5 4.5 0 0 1 7.5 3Z" />
      <path d="M8.6 3h6.8v8.3c0 .6-.7 1-1.2.6L12 10.2l-2.2 1.7c-.5.4-1.2 0-1.2-.6Z" className="srd__light" />
    </svg>
  ),
  talk: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M10 3a7.3 7.3 0 0 1 0 14.6c-1 0-2-.2-2.9-.6-1.1.6-2.4 1-3.7 1-.5 0-.7-.5-.4-.9.5-.7.8-1.5.9-2.3A7.3 7.3 0 0 1 10 3Z" />
      <path d="M16 9.4a5.7 5.7 0 0 1 4.9 8.6c.1.7.4 1.3.8 1.8.3.4 0 .9-.4.9-1.1 0-2.1-.3-3-.8A5.7 5.7 0 1 1 16 9.4Z" className="srd__light" />
    </svg>
  ),
  star: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3.2l2.6 5.5 6 .8-4.4 4.2 1.1 6L12 16.8l-5.3 2.9 1.1-6L3.4 9.5l6-.8Z" className="srd__veil srd__round" />
      <path d="M12 3.2v13.6l-5.3 2.9 1.1-6L3.4 9.5l6-.8Z" className="srd__round" />
    </svg>
  ),
  feather: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20.8 3.2c-7.4-.4-12.9 3-14.2 9.2-.3 1.5-.3 2.8-.1 3.9 4.3.4 7.7-.6 9.8-2.9l-3.3-.2 4.8-1.5c1.7-2.3 2.7-5.1 3-8.5Z" className="srd__veil" />
      <path d="M3.8 20.8C5.8 15.7 9.3 11.3 14.4 8" className="srd__quill" />
    </svg>
  ),
} as const

// One for the page, made at the first press: browsers allow only a few, and none before that
let audio: AudioContext | undefined

/** A fingertip on paper: a short, low knock with a little air in it. */
function sound(high: boolean) {
  if (!window.AudioContext) return
  const context = (audio ??= new AudioContext())
  const asked = performance.now()
  const make = () => {
    // Woken too late: a sound after its moment is worse than none
    if (performance.now() - asked > 200) return
    const now = context.currentTime + 0.005
    const body = context.createOscillator()
    const level = context.createGain()
    body.type = "sine"
    body.frequency.setValueAtTime(high ? 420 : 320, now)
    body.frequency.exponentialRampToValueAtTime(high ? 230 : 170, now + 0.06)
    level.gain.setValueAtTime(0.0001, now)
    level.gain.exponentialRampToValueAtTime(0.09, now + 0.004)
    level.gain.exponentialRampToValueAtTime(0.0001, now + 0.08)
    body.connect(level).connect(context.destination)
    body.start(now)
    body.stop(now + 0.1)
  }
  if (context.state === "running") make()
  else context.resume().then(make, () => {})
}

// Sizes are parts of the card's own width (cqw), so it is the same card at 300px and at 480px
const css = `
.srd{--_card:var(--srd-card,#fcfcfc);--_ink:var(--srd-ink,#303030);--_edge:rgba(0,0,0,.05);--_shine:#fff;--_key-top:#fff;--_key:#f4f4f4;--_pill:rgba(0,0,0,.09);--_light:#9b9b9b;
  --_lift:0 1px 1px rgba(0,0,0,.03),0 8px 20px -8px rgba(0,0,0,.1),0 28px 48px -24px rgba(0,0,0,.14);--_press:0 1px 2px rgba(0,0,0,.07),0 6px 14px -4px rgba(0,0,0,.14);
  container-type:inline-size;width:100%;max-width:26rem;color:var(--_ink)}
.srd[data-theme=dark],.dark .srd[data-theme=auto]{--_card:var(--srd-card,#1b1b1b);--_ink:var(--srd-ink,#ececec);--_edge:rgba(255,255,255,.07);--_shine:rgba(255,255,255,.1);--_key-top:#333;--_key:#282828;--_pill:rgba(255,255,255,.12);--_light:#7d7d7d;
  --_lift:0 1px 1px rgba(0,0,0,.3),0 20px 40px -20px rgba(0,0,0,.7);--_press:0 1px 2px rgba(0,0,0,.4),0 8px 16px -6px rgba(0,0,0,.6)}
.srd__card{position:relative;aspect-ratio:var(--srd-ratio,490/515);border-radius:12cqw;overflow:hidden;isolation:isolate;background:var(--_card);box-shadow:inset 0 0 0 1px var(--_edge),inset 0 2px 1px var(--_shine),var(--_lift)}
.srd__scroll{position:absolute;inset:0;overflow-y:auto;overflow-x:hidden;scrollbar-width:none;outline:none;border-radius:inherit}
.srd__scroll::-webkit-scrollbar{display:none}
.srd__scroll:focus-visible{box-shadow:inset 0 0 0 2px var(--_ink)}
.srd__page{position:relative;padding:12cqw 7.2cqw 30cqw;font-size:clamp(14px,4.2cqw,21px);line-height:1.56;font-weight:450;letter-spacing:-.006em;animation:srd-in .35s cubic-bezier(.22,1,.36,1)}
.srd__page p{margin:0;text-wrap:pretty}
.srd__page p+p{margin-top:1.250em}
.srd__page .srd__ruler{position:absolute;top:0;left:7.2cqw;right:7.2cqw;visibility:hidden;pointer-events:none}
.srd__page .srd__ruler+p{margin-top:0}
.srd__line{display:inline-block;width:100%;vertical-align:top;white-space:pre;transform-origin:50% 50%;transition:transform-origin .4s cubic-bezier(.22,1,.36,1)}
.srd[data-align=left] .srd__line{transform-origin:0 50%}
.srd[data-align=right] .srd__line{transform-origin:100% 50%}
.srd__dock{position:absolute;inset:auto 6cqw 6cqw;display:flex;justify-content:space-between;pointer-events:none}
.srd__dock button{all:unset;box-sizing:border-box;display:grid;place-items:center;cursor:pointer;pointer-events:auto;-webkit-tap-highlight-color:transparent;transition:scale .15s ease-out}
.srd__dock button:active{scale:.96}
.srd__dock button:focus-visible{outline:2px solid var(--_ink);outline-offset:2px}
.srd__dock svg{width:6.2cqw;min-width:20px;height:auto;overflow:visible;fill:currentColor}
.srd__tabs,.srd .srd__feather{height:17cqw;min-height:48px;border-radius:99px;background:linear-gradient(var(--_key-top),var(--_key));box-shadow:inset 0 0 0 1px var(--_edge),inset 0 1px 0 var(--_shine),var(--_press)}
.srd__tabs{--_pad:1.4cqw;position:relative;display:grid;grid-template-columns:repeat(var(--srd-count),minmax(0,1fr));width:calc(var(--srd-count)*19cqw);padding:var(--_pad);box-sizing:border-box;pointer-events:auto}
.srd__tabs button{position:relative;border-radius:99px;color:var(--_ink);opacity:.72;transition:opacity .2s ease-out,scale .15s ease-out}
.srd__tabs button[aria-selected=true]{opacity:1}
.srd__pill{position:absolute;top:var(--_pad);bottom:var(--_pad);left:var(--_pad);width:calc((100% - 2*var(--_pad))/var(--srd-count));border-radius:99px;background:var(--_pill);transform:translateX(calc(var(--srd-at)*100%));transition:transform .35s cubic-bezier(.22,1,.36,1)}
.srd .srd__feather{width:17cqw;min-width:48px;margin-left:auto;flex:none}
.srd__letter{font-size:4.2cqw;font-weight:600}
.srd__light{fill:var(--_light)}
.srd__veil{opacity:.45}
.srd__round{stroke:currentColor;stroke-width:1.4;stroke-linejoin:round}
.srd__quill{fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round}
.srd__feather svg{transform-origin:20% 85%;transition:rotate .4s cubic-bezier(.22,1,.36,1)}
.srd__feather[aria-pressed=true] svg{animation:srd-sway 2.6s ease-in-out infinite}
.srd__feather[aria-pressed=true]{background:linear-gradient(var(--_pill),var(--_pill)),linear-gradient(var(--_key-top),var(--_key))}
@media (hover:hover){.srd__tabs button:hover{opacity:1}.srd__feather:hover svg{rotate:-8deg}}
@keyframes srd-in{from{opacity:0;filter:blur(4px)}}
@keyframes srd-sway{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(7deg)}}
@media (prefers-reduced-motion:reduce){.srd__page{animation:none}.srd__line,.srd__pill,.srd__feather svg{transition:none}.srd__feather[aria-pressed=true] svg{animation:none}.srd__dock button:active{scale:none}}
@media (forced-colors:active){.srd__card,.srd__tabs,.srd .srd__feather{border:1px solid}.srd__tabs button[aria-selected=true]{outline:2px solid}}
`
