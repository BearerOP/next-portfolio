// seek-preview.tsx
"use client"

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from "react"

/*
 * Seek Preview: a video timeline that shows where you are about to land, the
 * way YouTube does it.
 *
 * The pictures come from storyboards: images made from the video ahead of
 * time, each holding a grid of small frames. Pointing at the timeline works
 * out which square of which image to show, and slides that image behind a
 * window. Nothing is decoded, so it works in a part of the video that has not
 * loaded. Give it several levels, small to large, and the smallest shows at
 * once while the sharper sheet for that moment is on its way.
 *
 * Without storyboards, a second hidden copy of the video is seeked instead:
 * no build step, but slower.
 */

export type SeekChapter = { title: string; /** In seconds. */ start: number }

export type SeekFrames = {
  /** The sheet, or all of them in order when the video needs more than one. */
  src: string | readonly string[]
  columns: number
  rows: number
  /** Seconds between two frames. */
  interval: number
  /** One frame, in pixels. Only their ratio matters. */
  width: number
  height: number
  /** How many frames there are in all, when the last sheet is not full. */
  count?: number
}

const GAP = 4
const STEP = 5
/** How far above the bar a drag turns into precise seeking, and how near it turns back, in px. */
const PULL = 48
const PUSH = 24
/** Width of a frame in the filmstrip, in px. */
const FILM = 160
/** How long the pointer rests before a sharp sheet is fetched, so a quick pass over the bar does not ask for all of them. */
const REST_MS = 60

export const clock = (seconds: number) => {
  const whole = Math.max(0, Math.floor(seconds))
  const h = Math.floor(whole / 3600)
  const m = Math.floor((whole % 3600) / 60)
  const s = String(whole % 60).padStart(2, "0")
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`
}

/** Which frame of the storyboard stands for a moment, and the CSS that shows it. */
export function frameAt(frames: SeekFrames, time: number) {
  const sheets = typeof frames.src === "string" ? [frames.src] : frames.src
  const perSheet = frames.columns * frames.rows
  const last = (frames.count ?? sheets.length * perSheet) - 1
  const index = Math.max(0, Math.min(last, Math.floor(time / frames.interval)))
  const sheet = Math.floor(index / perSheet)
  const column = index % frames.columns
  const row = Math.floor((index % perSheet) / frames.columns)
  const style: CSSProperties = {
    backgroundImage: `url("${sheets[sheet]}")`,
    backgroundSize: `${frames.columns * 100}% ${frames.rows * 100}%`,
    backgroundPosition: `${(column / Math.max(1, frames.columns - 1)) * 100}% ${(row / Math.max(1, frames.rows - 1)) * 100}%`,
  }
  return { index, sheet, src: sheets[sheet], column, row, style }
}

type Segment = SeekChapter & { end: number }

function segmentsOf(chapters: readonly SeekChapter[], duration: number): Segment[] {
  const inside = chapters.filter((chapter) => chapter.start < duration).sort((a, b) => a.start - b.start)
  if (!inside.length || inside[0].start > 0) inside.unshift({ title: "", start: 0 })
  return inside.map((chapter, i) => ({ ...chapter, end: inside[i + 1]?.start ?? duration }))
}

const segmentAt = (segments: readonly Segment[], time: number) => {
  const found = segments.findIndex((segment) => time < segment.end)
  return found < 0 ? segments.length - 1 : found
}

/** A seek made before the video has loaded is kept by the element, but it fires no event. This stands in for one. */
const ASKED = "seekpreview:asked"
const NO_CHAPTERS: readonly SeekChapter[] = []

/** Where the video is, or will start: before it has loaded, that is the last moment asked for. */
const timeOf = (element: HTMLVideoElement | null, initial: number) =>
  element && (element.readyState > 0 || element.currentTime > 0 || element.dataset.asked) ? element.currentTime : initial

/** The video's clock: whole seconds as state, and every frame of it through `onFrame`. */
function useVideoClock(
  video: RefObject<HTMLVideoElement | null>,
  initial: { time: number; duration: number },
  onFrame?: (time: number) => void
) {
  const [duration, setDuration] = useState(initial.duration)
  const [second, setSecond] = useState(Math.floor(initial.time))
  const [playing, setPlaying] = useState(false)
  const frame = useRef(onFrame)
  frame.current = onFrame
  const start = useRef(initial)
  start.current = initial

  // The element itself, read after each render, so a video that is replaced or arrives later is followed too
  const [element, setElement] = useState<HTMLVideoElement | null>(null)
  useEffect(() => setElement(video.current))

  useEffect(() => {
    if (!element) return
    let raf = 0
    const read = () => {
      const time = timeOf(element, start.current.time)
      frame.current?.(time)
      setSecond(Math.floor(time))
    }
    const run = () => {
      read()
      raf = requestAnimationFrame(run)
    }
    const sync = () => {
      cancelAnimationFrame(raf)
      setPlaying(!element.paused)
      if (Number.isFinite(element.duration)) setDuration(element.duration)
      if (element.paused) read()
      else run()
    }
    const events = ["loadedmetadata", "durationchange", "play", "pause", "seeking", "seeked", "ended", "progress", ASKED] as const
    events.forEach((name) => element.addEventListener(name, sync))
    // Not the length of the video that was here before. This one may have loaded already
    setDuration(start.current.duration)
    sync()
    return () => {
      cancelAnimationFrame(raf)
      events.forEach((name) => element.removeEventListener(name, sync))
    }
  }, [element])

  return { duration, second, playing }
}

/** One frame from the storyboards: the smallest level, with each sharper one over it once its sheet is here. */
function Frame({ levels, ready, time }: { levels: readonly SeekFrames[]; ready: readonly string[]; time: number }) {
  return (
    <>
      {levels.map((level, i) => {
        const { src, style } = frameAt(level, time)
        return ready.includes(src) && <span key={i} className="sp-picture" data-ready style={style} />
      })}
    </>
  )
}

/** The same picture without a storyboard: a second copy of the video, moved to the moment asked for. */
function VideoFrame({ src, time }: { src: string; time: number }) {
  const video = useRef<HTMLVideoElement>(null)
  const wanted = useRef(time)
  const asked = useRef<number | null>(null)
  const [ready, setReady] = useState(false)

  // One seek at a time. Whatever was passed on the way is skipped: when a seek
  // ends, the next one goes to where the pointer is by then
  const seek = useCallback(() => {
    const element = video.current
    if (!element || element.readyState === 0 || asked.current !== null) return
    asked.current = wanted.current
    element.currentTime = wanted.current
  }, [])

  useEffect(() => {
    wanted.current = time
    seek()
  }, [time, seek])

  // The metadata can arrive before React is listening for it
  useEffect(seek, [seek])

  return (
    <video
      ref={video}
      className="sp-picture"
      data-ready={ready || undefined}
      src={src}
      muted
      playsInline
      preload="auto"
      tabIndex={-1}
      onLoadedMetadata={seek}
      onSeeked={() => {
        const done = asked.current
        asked.current = null
        setReady(true)
        if (done !== wanted.current) seek()
      }}
    />
  )
}

export type SeekTimelineProps = {
  /** The video it belongs to. If you swap the element for another, re-render the timeline with it. */
  video: RefObject<HTMLVideoElement | null>
  chapters?: readonly SeekChapter[]
  /** The storyboard, or several levels of it from the smallest frames to the largest. Left out, a hidden copy of the video is seeked instead. */
  frames?: SeekFrames | readonly SeekFrames[]
  /** In seconds, so the timeline is right before the video has loaded. */
  duration?: number
  /** Where the video starts, in seconds, for the same reason. */
  defaultTime?: number
  /** Its name for screen readers. */
  label?: string
  /** Told what the card shows as it changes: the moment (null when it closes) and the sheets loaded so far. */
  onPreview?: (preview: { time: number | null; sheets: readonly string[] }) => void
  className?: string
  style?: CSSProperties
}

/** The timeline and its card alone, to put under or over a video of your own. */
export function SeekTimeline({
  video,
  chapters = NO_CHAPTERS,
  frames,
  duration: knownDuration = 0,
  defaultTime = 0,
  label = "Seek",
  onPreview,
  className = "",
  style,
}: SeekTimelineProps) {
  const root = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  // The pointer that is dragging, if one is
  const dragging = useRef<number | null>(null)
  const hide = useRef<number | undefined>(undefined)
  const [grabbed, setGrabbed] = useState(false)
  const [open, setOpen] = useState(false)
  // Kept after the card closes, so it fades out where it was
  const [aim, setAim] = useState<number | null>(null)
  const [source, setSource] = useState("")
  // Precise seeking: where the drag was when it was pulled up
  const anchor = useRef<{ x: number; time: number } | null>(null)
  const [precise, setPrecise] = useState(false)
  const latest = useRef(0)

  const levels = useMemo<readonly SeekFrames[]>(() => (!frames ? [] : "src" in frames ? [frames] : frames), [frames])
  const finest = levels[levels.length - 1]
  const sheets = useRef(new Map<string, HTMLImageElement>())
  const failed = useRef(new Set<string>())
  const [ready, setReady] = useState<readonly string[]>([])
  const load = useCallback((src: string) => {
    if (sheets.current.has(src)) return
    const image = new Image()
    // Held on to, so the browser does not drop it and decode it again
    sheets.current.set(src, image)
    image.onload = () => setReady((list) => [...list, src])
    image.onerror = () => failed.current.add(src)
    image.src = src
  }, [])

  // The smallest level at once; the others when the pointer rests, with as much either side as the filmstrip shows.
  // Compared by address, so storyboards written inline do not start the wait again on every render
  const asking = open && aim !== null && levels.length > 0
  const reach = Math.ceil((track.current?.offsetWidth ?? 0) / 2 / FILM) + 1
  const first = asking ? frameAt(levels[0], aim).src : ""
  const rest = !asking
    ? ""
    : (precise ? levels : levels.slice(1))
        .flatMap((level) => (precise ? [-reach, 0, reach] : [0]).map((near) => frameAt(level, aim + near * finest.interval).src))
        .filter((src, i, all) => all.indexOf(src) === i)
        .join("\n")
  useEffect(() => {
    if (first) load(first)
  }, [first, load])
  useEffect(() => {
    if (!rest) return
    const timer = window.setTimeout(() => rest.split("\n").forEach(load), REST_MS)
    return () => window.clearTimeout(timer)
  }, [rest, load])
  // A sheet that failed is asked for again the next time the card opens, not on every move
  useEffect(() => {
    if (open) return
    failed.current.forEach((src) => sheets.current.delete(src))
    failed.current.clear()
  }, [open])

  const tell = useRef(onPreview)
  tell.current = onPreview
  useEffect(() => tell.current?.({ time: open ? aim : null, sheets: ready }), [open, aim, ready])

  // The playhead moves through a CSS variable, so playing does not re-render anything
  const place = useCallback((time: number) => {
    root.current?.style.setProperty("--sp-time", String(time))
    root.current?.style.setProperty("--sp-knob", at.current(time))
    // How far it has loaded from here without a gap
    const buffered = video.current?.buffered
    let loaded = 0
    for (let i = 0; buffered && i < buffered.length; i++) {
      if (buffered.start(i) <= time + 0.1 && buffered.end(i) > time) loaded = buffered.end(i)
    }
    root.current?.style.setProperty("--sp-loaded", String(loaded))
  }, [video])
  const { duration, second } = useVideoClock(
    video,
    { time: defaultTime, duration: knownDuration },
    (time) => dragging.current === null && place(time)
  )

  const segments = useMemo(() => segmentsOf(chapters, duration), [chapters, duration])

  /** Where a moment is along the track. The gaps between chapters have a fixed width and no time in them. */
  const left = (time: number) => {
    const share = duration ? Math.max(0, Math.min(1, time / duration)) : 0
    return `calc((100% - ${(segments.length - 1) * GAP}px) * ${share.toFixed(6)} + ${segmentAt(segments, time) * GAP}px)`
  }
  const at = useRef(left)
  at.current = left

  // The gaps depend on the length, which may only be known once the video has loaded
  useEffect(() => {
    if (dragging.current !== null) return
    place(timeOf(video.current, defaultTime))
  }, [segments, video, place, defaultTime])

  useEffect(() => () => window.clearTimeout(hide.current), [])

  /** The other way round: the moment under the pointer. In a gap, the edge it is nearest to. */
  const timeAt = (clientX: number) => {
    const box = track.current!.getBoundingClientRect()
    // Measured on screen, so it holds inside something scaled
    const gap = GAP * (box.width / track.current!.offsetWidth)
    const perSecond = (box.width - gap * (segments.length - 1)) / duration
    let x = clientX - box.left
    for (const segment of segments) {
      const width = (segment.end - segment.start) * perSecond
      if (x <= width + gap / 2) return Math.max(segment.start, Math.min(segment.start + x / perSecond, segment.end - 0.001))
      x -= width + gap
    }
    return duration
  }

  const show = (time: number) => {
    window.clearTimeout(hide.current)
    latest.current = time
    if (!levels.length) setSource(video.current?.currentSrc || video.current?.src || "")
    setAim(time)
    setOpen(true)
  }

  const go = (time: number) => {
    const element = video.current
    if (!element) return
    element.currentTime = time
    if (element.readyState === 0) {
      element.dataset.asked = "true"
      element.dispatchEvent(new Event(ASKED))
    }
    place(time)
  }

  const onPointerMove = (event: PointerEvent) => {
    if (!duration) return
    if (dragging.current !== null && dragging.current !== event.pointerId) return
    // A finger has no hover: it shows the card while it drags
    if (dragging.current === null && event.pointerType === "touch") return
    let time = timeAt(event.clientX)
    if (dragging.current !== null) {
      const box = track.current!.getBoundingClientRect()
      const scale = box.width / track.current!.offsetWidth
      const above = (box.top + box.height / 2 - event.clientY) / scale
      if (finest && !anchor.current && above > PULL) anchor.current = { x: event.clientX, time: latest.current }
      else if (above < PUSH) anchor.current = null
      setPrecise(anchor.current !== null)
      if (anchor.current) {
        // The filmstrip is held by the pointer: pull it left and later frames come in
        const moved = (event.clientX - anchor.current.x) / scale
        time = Math.max(0, Math.min(duration, anchor.current.time - (moved / FILM) * finest.interval))
      }
      place(time)
    }
    show(time)
  }

  const onPointerDown = (event: PointerEvent) => {
    if (!duration || event.button !== 0 || dragging.current !== null) return
    // On a Mac this is the secondary click
    if (event.ctrlKey) return
    dragging.current = event.pointerId
    event.currentTarget.setPointerCapture(event.pointerId)
    setGrabbed(true)
    const time = timeAt(event.clientX)
    place(time)
    show(time)
  }

  const release = (event: PointerEvent, seek: boolean) => {
    if (dragging.current !== event.pointerId) return
    dragging.current = null
    anchor.current = null
    setGrabbed(false)
    setPrecise(false)
    if (seek) go(latest.current)
    else place(timeOf(video.current, defaultTime))
    const box = root.current!.getBoundingClientRect()
    const over =
      event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom
    if (!seek || event.pointerType === "touch" || !over) setOpen(false)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (!duration || event.metaKey || event.ctrlKey || event.altKey) return
    const now = timeOf(video.current, defaultTime)
    const current = segmentAt(segments, now)
    let next: number
    switch (event.key) {
      case "ArrowRight":
      case "ArrowUp":
        next = now + STEP
        break
      case "ArrowLeft":
      case "ArrowDown":
        next = now - STEP
        break
      case "PageUp":
        next = segments[current].end
        break
      case "PageDown":
        // Back to the start of this chapter first, then to the one before it
        next = segments[now - segments[current].start > 2 ? current : Math.max(0, current - 1)].start
        break
      case "Home":
        next = 0
        break
      case "End":
        next = duration
        break
      default:
        return
    }
    event.preventDefault()
    next = Math.max(0, Math.min(duration, next))
    go(next)
    show(next)
    hide.current = window.setTimeout(() => setOpen(false), 1200)
  }

  // The frames in the filmstrip, one either side more than fit
  const film: number[] = []
  if (precise && finest && aim !== null) {
    const middle = Math.floor(aim / finest.interval)
    for (let i = middle - reach; i <= middle + reach; i++) if (i >= 0 && i * finest.interval < duration) film.push(i)
  }

  const aimed = aim === null ? -1 : segmentAt(segments, aim)
  const now = segments[segmentAt(segments, second)]

  return (
    <div
      ref={root}
      className={`sp-timeline ${className}`}
      // A video runs left to right in every language
      dir="ltr"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.floor(duration)}
      aria-valuenow={Math.min(second, Math.floor(duration))}
      aria-valuetext={`${clock(second)} of ${clock(duration)}${now?.title ? `, ${now.title}` : ""}`}
      data-open={open || undefined}
      data-grabbed={grabbed || undefined}
      data-precise={(precise && !!finest) || undefined}
      // Where it starts, for the first paint. From then on `place` moves both, and React leaves them be
      style={{ "--sp-time": defaultTime, "--sp-knob": left(defaultTime), "--sp-aim": aim ?? 0, "--sp-aim-x": left(aim ?? 0), ...style } as CSSProperties}
      onPointerMove={onPointerMove}
      onPointerDown={onPointerDown}
      onPointerUp={(event) => release(event, true)}
      onPointerCancel={(event) => release(event, false)}
      onPointerLeave={() => dragging.current === null && setOpen(false)}
      onKeyDown={onKeyDown}
      onBlur={() => dragging.current === null && setOpen(false)}
    >
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div ref={track} className="sp-track" aria-hidden="true">
        {segments.map((segment, i) => (
          <span
            key={segment.start}
            className="sp-segment"
            data-aimed={(open && i === aimed) || undefined}
            style={{ flexGrow: segment.end - segment.start || 1, "--sp-from": segment.start, "--sp-long": segment.end - segment.start || 1 } as CSSProperties}
          >
            <span className="sp-loaded" />
            <span className="sp-ahead" />
            <span className="sp-played" />
          </span>
        ))}
        <span className="sp-hair" />
        <span className="sp-knob" />
        <span className="sp-card">
          {finest && (
            <span className="sp-hint">
              <svg viewBox="0 0 12 12">
                <path d="M2.5 7.5 6 4l3.5 3.5" />
              </svg>
              Pull up for precise seeking
            </span>
          )}
          <span className="sp-window" style={{ aspectRatio: finest ? `${finest.width} / ${finest.height}` : "16 / 9" }}>
            {aim !== null &&
              (finest ? <Frame levels={levels} ready={ready} time={aim} /> : source && <VideoFrame key={source} src={source} time={aim} />)}
          </span>
          <span className="sp-caption">
            <span className="sp-chapter">{segments[aimed]?.title}</span>
            <span className="sp-clock">{clock(aim ?? 0)}</span>
          </span>
        </span>
        {precise && finest && aim !== null && (
          <span className="sp-strip" style={{ height: (FILM * finest.height) / finest.width }}>
            {film.map((i) => (
              <span key={i} className="sp-window" style={{ width: FILM, transform: `translateX(${(i - aim / finest.interval) * FILM}px)` }}>
                <Frame levels={levels} ready={ready} time={(i + 0.5) * finest.interval} />
              </span>
            ))}
            <span className="sp-needle" />
            <span className="sp-clock">{clock(aim)}</span>
          </span>
        )}
      </div>
    </div>
  )
}

export type SeekPreviewProps = Omit<SeekTimelineProps, "video" | "label"> & {
  src: string
  title: string
  /** `video` is the video with the timeline along its bottom edge, as on YouTube; `mini` is a small bar with the video as its thumbnail. */
  layout?: "mini" | "video"
  poster?: string
  /** Starts without sound. */
  muted?: boolean
}

/** A small player round the timeline. The picture is the video itself, and pressing it plays it. */
export function SeekPreview({
  src,
  title,
  layout = "video",
  poster,
  muted,
  className = "",
  style,
  duration: knownDuration = 0,
  defaultTime = 0,
  ...timeline
}: SeekPreviewProps) {
  const video = useRef<HTMLVideoElement>(null)
  const { duration, second, playing } = useVideoClock(video, { time: defaultTime, duration: knownDuration })
  const [quiet, setQuiet] = useState(!!muted)
  const ended = duration > 0 && second >= Math.floor(duration) && !playing

  useEffect(() => {
    const element = video.current
    if (!element || !defaultTime) return
    const start = () => {
      if (element.currentTime === 0 && !element.dataset.asked) element.currentTime = defaultTime
    }
    if (element.readyState > 0) start()
    element.addEventListener("loadedmetadata", start, { once: true })
    return () => element.removeEventListener("loadedmetadata", start)
  }, [src, defaultTime])

  const toggle = () => {
    const element = video.current
    if (!element) return
    if (element.paused) element.play().catch(() => {})
    else element.pause()
  }

  return (
    <div className={`sp-player ${className}`} data-layout={layout} data-playing={playing || undefined} style={style}>
      <div className="sp-screen">
        <video key={src} ref={video} src={src} poster={poster} muted={quiet} playsInline preload="metadata" tabIndex={-1} />
        <button type="button" className="sp-toggle" onClick={toggle} aria-label={`${playing ? "Pause" : ended ? "Replay" : "Play"} ${title}`}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {playing ? (
              <path d="M7.5 5h2a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm7 0h2a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />
            ) : (
              <path d="M8 5.6v12.8a1 1 0 0 0 1.52.85l10.3-6.4a1 1 0 0 0 0-1.7L9.52 4.75A1 1 0 0 0 8 5.6Z" />
            )}
          </svg>
        </button>
      </div>
      {layout === "video" && (
        <button type="button" className="sp-sound" onClick={() => setQuiet(!quiet)} aria-label="Sound" aria-pressed={!quiet}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M11.4 4.6 7 8.2H4a1 1 0 0 0-1 1v5.6a1 1 0 0 0 1 1h3l4.4 3.6a1 1 0 0 0 1.6-.8V5.4a1 1 0 0 0-1.6-.8Z" />
            {quiet ? <path className="sp-line" d="m16.5 9.5 5 5m0-5-5 5" /> : <path className="sp-line" d="M16 9a4.2 4.2 0 0 1 0 6m2.8-8.8a8.2 8.2 0 0 1 0 11.6" />}
          </svg>
        </button>
      )}
      <p className="sp-title">{title}</p>
      <p className="sp-time">
        {clock(second)} <span>/ {clock(duration)}</span>
      </p>
      <SeekTimeline video={video} duration={knownDuration} defaultTime={defaultTime} label={`Seek ${title}`} {...timeline} />
    </div>
  )
}

const css = `
.sp-timeline,.sp-player{--sp-surface:#fff;--sp-text:#18181b;--sp-muted:#71717a;--sp-rest:#e0e0e4;--sp-ahead:#c4c4cb;--sp-accent:#3a8ee6;--sp-hair:#18181b;--sp-edge:rgb(0 0 0/.08);--sp-shadow:0 1px 2px rgb(0 0 0/.06),0 12px 28px -8px rgb(0 0 0/.18);--sp-card:224px;--sp-ease:cubic-bezier(.22,1,.36,1)}
.dark .sp-timeline,.dark .sp-player,.sp-player[data-layout=video]{--sp-surface:#1b1b1d;--sp-text:#fafafa;--sp-muted:#a1a1aa;--sp-rest:#3b3b40;--sp-ahead:#5d5d65;--sp-accent:#8ec5ff;--sp-hair:#fff;--sp-edge:rgb(255 255 255/.07);--sp-shadow:0 1px 2px rgb(0 0 0/.4),0 16px 32px -8px rgb(0 0 0/.6)}
.sp-player .sp-timeline{--sp-surface:inherit;--sp-text:inherit;--sp-muted:inherit;--sp-rest:inherit;--sp-ahead:inherit;--sp-accent:inherit;--sp-hair:inherit;--sp-edge:inherit;--sp-shadow:inherit;--sp-card:inherit;--sp-loaded-part:inherit}
.sp-timeline{position:relative;box-sizing:border-box;width:100%;height:40px;padding:0;color:var(--sp-text);cursor:pointer;outline:none;touch-action:pan-y;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
.sp-timeline *{box-sizing:border-box}
.sp-track{position:relative;display:flex;align-items:center;gap:${GAP}px;height:100%}
.sp-segment{position:relative;flex:1 1 0;min-width:0;height:7px;border-radius:4px;overflow:hidden;background:var(--sp-rest);transition:height .18s var(--sp-ease),border-radius .18s var(--sp-ease)}
.sp-segment[data-aimed]{height:12px;border-radius:6px}
.sp-loaded,.sp-ahead,.sp-played{position:absolute;inset:0;transform:translateX(calc((clamp(0,(var(--sp-at) - var(--sp-from)) / var(--sp-long),1) - 1) * 101%))}
.sp-loaded{--sp-at:var(--sp-loaded,0);background:var(--sp-loaded-part,transparent)}
.sp-ahead{--sp-at:var(--sp-aim);background:var(--sp-ahead);opacity:0;transition:opacity .15s ease-out}
.sp-played{--sp-at:var(--sp-time,0);background:var(--sp-accent)}
.sp-timeline[data-open] .sp-ahead{opacity:1}
.sp-hair{position:absolute;top:50%;left:clamp(1.5px,var(--sp-aim-x),100% - 1.5px);width:3px;height:16px;margin:-8px 0 0 -1.5px;border-radius:2px;background:var(--sp-hair);box-shadow:0 0 0 2px var(--sp-ring,var(--sp-surface));opacity:0;transition:opacity .12s ease-out;pointer-events:none}
.sp-timeline[data-open]:not([data-grabbed]) .sp-hair{opacity:1}
.sp-knob{position:absolute;top:50%;left:clamp(var(--sp-inset,9px),var(--sp-knob,0px),100% - var(--sp-inset,9px));width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:var(--sp-accent);transition:scale .18s var(--sp-ease);pointer-events:none}
.sp-timeline[data-grabbed] .sp-knob{scale:1.2}
.sp-timeline:focus-visible .sp-knob{box-shadow:0 0 0 2px var(--sp-surface),0 0 0 4px var(--sp-text)}
.sp-card{position:absolute;z-index:2;bottom:calc(100% + var(--sp-lift,0px));left:clamp(var(--sp-card)/2,var(--sp-aim-x),100% - var(--sp-card)/2);width:var(--sp-card);margin-left:calc(var(--sp-card)/-2);padding:6px;border-radius:18px;background:var(--sp-surface);box-shadow:0 0 0 1px var(--sp-edge),var(--sp-shadow);opacity:0;visibility:hidden;transform:translateY(6px) scale(.97);transform-origin:50% 100%;transition:opacity .12s ease-out,transform .12s ease-out,visibility 0s .12s;pointer-events:none}
.sp-timeline[data-open] .sp-card{opacity:1;visibility:visible;transform:none;transition:opacity .16s ease-out,transform .22s var(--sp-ease),visibility 0s}
.sp-window{position:relative;display:block;overflow:hidden;border-radius:12px;background:var(--sp-rest)}
.sp-picture{position:absolute;inset:-1px;display:block;width:calc(100% + 2px);height:calc(100% + 2px);max-width:none;object-fit:cover;background-repeat:no-repeat;opacity:0;transition:opacity .15s ease-out}
.sp-picture[data-ready]{opacity:1}
.sp-window::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px var(--sp-edge)}
.sp-hint{display:none;align-items:center;justify-content:center;gap:4px;margin:0 -20px 6px;color:#fff;font-size:12px;line-height:16px;font-weight:500;white-space:nowrap;text-shadow:0 1px 3px rgb(0 0 0/.8)}
.sp-hint svg{width:12px;height:12px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.sp-timeline[data-precise] .sp-card{opacity:0;transition:none}
.sp-strip{position:absolute;z-index:2;right:0;bottom:calc(100% + var(--sp-lift,0px));left:0;overflow:hidden;border-radius:var(--sp-strip-radius,12px);background:#111;box-shadow:0 0 0 1px var(--sp-edge),var(--sp-shadow);pointer-events:none}
.sp-strip .sp-window{position:absolute;top:0;bottom:0;left:50%;border-radius:0}
.sp-needle{position:absolute;top:0;bottom:0;left:50%;width:2px;margin-left:-1px;background:#fff;box-shadow:0 0 0 1px rgb(0 0 0/.4)}
.sp-strip .sp-clock{position:absolute;bottom:6px;left:50%;padding:2px 10px;border-radius:99px;background:rgb(24 24 28/.8);color:#fff;font-size:13px;line-height:18px;font-weight:500;transform:translateX(-50%)}
.sp-chapter:empty{display:none}
.sp-caption .sp-clock{margin-left:auto}
.sp-caption{display:flex;justify-content:space-between;gap:12px;padding:8px 8px 5px;font-size:14px;line-height:20px;font-weight:500}
.sp-chapter{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sp-clock,.sp-time{font-variant-numeric:tabular-nums;white-space:nowrap}
.sp-player{position:relative;display:grid;box-sizing:border-box;width:100%;color:var(--sp-text);font-size:16px;line-height:24px}
.sp-player p{margin:0}
.sp-title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500}
.sp-time span{color:var(--sp-muted)}
.sp-screen{position:relative;overflow:hidden;background:var(--sp-rest)}
.sp-screen video{display:block;width:100%;height:100%;object-fit:cover}
.sp-toggle{position:absolute;inset:0;display:grid;place-items:center;width:100%;height:100%;margin:0;padding:0;border:0;background:none;color:#fff;cursor:pointer;outline:none;-webkit-tap-highlight-color:transparent}
.sp-toggle svg{fill:currentColor;filter:drop-shadow(0 1px 3px rgb(0 0 0/.5));transition:opacity .15s ease-out,scale .15s var(--sp-ease)}
.sp-toggle:active svg{scale:.92}
.sp-player[data-playing] .sp-toggle svg{opacity:0}
.sp-player[data-playing] .sp-toggle:focus-visible svg{opacity:1}
.sp-toggle:focus-visible{box-shadow:inset 0 0 0 2px var(--sp-accent);border-radius:inherit}
.sp-player[data-layout=mini]{grid-template-columns:auto minmax(0,1fr) auto;align-items:center;column-gap:14px;row-gap:4px;padding:18px 22px 10px;border-radius:28px;background:var(--sp-surface);box-shadow:0 0 0 1px var(--sp-edge),var(--sp-shadow)}
.sp-player[data-layout=mini] .sp-screen{width:60px;height:42px;border-radius:12px}
.sp-player[data-layout=mini] .sp-toggle svg{width:22px;height:22px}
.sp-player[data-layout=mini] .sp-timeline{grid-column:1/-1;--sp-lift:76px;--sp-inset:0px}
.sp-player[data-layout=video]{grid-template-columns:auto auto minmax(0,1fr);align-items:center;color:#fff;font-size:14px;line-height:20px;border-radius:14px;background:#000;--sp-surface:#000;--sp-accent:#f03;--sp-rest:rgb(40 44 48/.6);--sp-loaded-part:rgb(255 255 255/.3);--sp-ahead:rgb(255 255 255/.6);--sp-card:192px}
.sp-player[data-layout=video] .sp-screen{grid-area:1/1/2/-1;aspect-ratio:16/9;border-radius:14px 14px 0 0;background:#000}
.sp-player[data-layout=video] .sp-toggle svg{width:64px;height:64px}
.sp-player[data-layout=video]:has(.sp-timeline[data-open]) .sp-toggle svg{opacity:0}
.sp-player[data-layout=video] .sp-timeline{z-index:1;grid-area:1/1/2/-1;align-self:end;height:28px;margin-bottom:-11px;--sp-lift:4px;--sp-inset:8px;container-type:inline-size}
.sp-player[data-layout=video] .sp-segment{height:5px;border-radius:0}
.sp-player[data-layout=video] .sp-segment[data-aimed]{height:8px}
.sp-player[data-layout=video] .sp-hair{display:none}
.sp-player[data-layout=video] .sp-knob{width:16px;height:16px;margin:-8px 0 0 -8px}
.sp-player[data-layout=video] .sp-card{padding:0;border-radius:0;background:none;box-shadow:none}
.sp-player[data-layout=video] .sp-card .sp-window{border:2px solid #fff;border-radius:10px;background:#222}
.sp-player[data-layout=video] .sp-caption{width:fit-content;max-width:100%;margin:8px auto 0;padding:4px 13px;border-radius:99px;background:rgb(40 40 48/.65)}
.sp-player[data-layout=video] .sp-hint{display:flex}
.sp-sound{display:grid;place-items:center;width:44px;height:48px;margin:0 0 0 6px;padding:0;border:0;background:none;color:inherit;cursor:pointer;outline:none;-webkit-tap-highlight-color:transparent}
.sp-sound:focus-visible{box-shadow:inset 0 0 0 2px #fff;border-radius:10px}
.sp-sound svg{width:24px;height:24px;fill:currentColor}
.sp-line{fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}
.sp-player[data-layout=video] .sp-time{grid-column:2;grid-row:2;padding:0 16px 0 4px}
.sp-player[data-layout=video] .sp-time span{color:rgb(255 255 255/.8)}
.sp-player[data-layout=video] .sp-title{grid-column:3;grid-row:2;padding-right:16px;text-align:right;color:rgb(255 255 255/.7);font-weight:400}
@media (hover:hover){.sp-player[data-playing][data-layout=mini] .sp-toggle:hover svg{opacity:1}}
@media (max-width:480px){.sp-player[data-layout=mini]{padding-inline:16px}.sp-timeline,.sp-player{--sp-card:184px}}
@container (max-width:480px){.sp-player[data-layout=video] .sp-card{--sp-card:164px}.sp-player[data-layout=video] .sp-hint{margin:0 0 6px;font-size:11px}}
@container (max-width:320px){.sp-player[data-layout=video] .sp-card{--sp-card:132px}.sp-player[data-layout=video] .sp-hint{display:none}}
@media (forced-colors:active){.sp-loaded{display:none}.sp-segment,.sp-ahead,.sp-played,.sp-knob,.sp-hair{forced-color-adjust:none}.sp-segment,.sp-ahead{background:GrayText}.sp-played,.sp-knob{background:Highlight}.sp-hair{background:CanvasText;box-shadow:0 0 0 2px Canvas}.sp-card{border:1px solid CanvasText}.sp-timeline:focus-visible,.sp-toggle:focus-visible{outline:2px solid Highlight}}
@media (prefers-reduced-motion:reduce){.sp-segment,.sp-knob,.sp-toggle svg{transition:none}.sp-card,.sp-timeline[data-open] .sp-card{transform:none;transition:opacity .12s linear}}
`
