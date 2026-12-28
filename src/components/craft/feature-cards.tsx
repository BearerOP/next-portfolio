// feature-cards.tsx
"use client"

/* eslint-disable @next/next/no-img-element -- the scenes work outside Next.js too */

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type Ref,
  type RefObject,
} from "react"
import {
  ArrowUp,
  Check,
  ChevronDown,
  Folder,
  Globe,
  Hand,
  Mic,
  Plus,
  Pointer,
  Rows2,
} from "lucide-react"

/* ------------------------------------------------------------------------ */
/* Marks                                                                     */
/* ------------------------------------------------------------------------ */

const APPS = {
  notion: { file: "notion", dark: false },
  slack: { file: "slack", dark: false },
  github: { file: "github", dark: true },
  stripe: { file: "stripe", dark: false },
  gmail: { file: "gmail", dark: false },
  linear: { file: "linear", dark: true },
  figma: { file: "figma", dark: false },
  drive: { file: "google-drive", dark: false },
} as const

export type AppName = keyof typeof APPS

/** Another product's mark, from its own artwork in `base`. */
export function AppMark({
  name,
  base = "/images/marks",
  bare = false,
}: {
  name: AppName
  base?: string
  bare?: boolean
}) {
  const app = APPS[name]
  return (
    <span className="fs-mark" data-bare={bare ? "" : undefined}>
      <img src={`${base}/${app.file}.svg`} alt="" data-for={app.dark ? "light" : undefined} />
      {app.dark ? <img src={`${base}/${app.file}-dark.svg`} alt="" data-for="dark" /> : null}
    </span>
  )
}

const MODELS = {
  claude: {
    box: "0 0 1200 1200",
    fill: "#D97757",
    d: "M 233.959793 800.214905 L 468.644287 668.536987 L 472.590637 657.100647 L 468.644287 650.738403 L 457.208069 650.738403 L 417.986633 648.322144 L 283.892639 644.69812 L 167.597321 639.865845 L 54.926208 633.825623 L 26.577238 627.785339 L 3.3e-05 592.751709 L 2.73832 575.27533 L 26.577238 559.248352 L 60.724873 562.228149 L 136.187973 567.382629 L 249.422867 575.194763 L 331.570496 580.026978 L 453.261841 592.671082 L 472.590637 592.671082 L 475.328857 584.859009 L 468.724915 580.026978 L 463.570557 575.194763 L 346.389313 495.785217 L 219.543671 411.865906 L 153.100723 363.543762 L 117.181267 339.060425 L 99.060455 316.107361 L 91.248367 266.01355 L 123.865784 230.093994 L 167.677887 233.073853 L 178.872513 236.053772 L 223.248367 270.201477 L 318.040283 343.570496 L 441.825592 434.738342 L 459.946411 449.798706 L 467.194672 444.64447 L 468.080597 441.020203 L 459.946411 427.409485 L 392.617493 305.718323 L 320.778564 181.932983 L 288.80542 130.630859 L 280.348999 99.865845 C 277.369171 87.221436 275.194641 76.590698 275.194641 63.624268 L 312.322174 13.20813 L 332.8591 6.604126 L 382.389313 13.20813 L 403.248352 31.328979 L 434.013519 101.71814 L 483.865753 212.537048 L 561.181274 363.221497 L 583.812134 407.919434 L 595.892639 449.315491 L 600.40271 461.959839 L 608.214783 461.959839 L 608.214783 454.711609 L 614.577271 369.825623 L 626.335632 265.61084 L 637.771851 131.516846 L 641.718201 93.745117 L 660.402832 48.483276 L 697.530334 24.000122 L 726.52356 37.852417 L 750.362549 72 L 747.060486 94.067139 L 732.886047 186.201416 L 705.100708 330.52356 L 686.979919 427.167847 L 697.530334 427.167847 L 709.61084 415.087341 L 758.496704 350.174561 L 840.644348 247.490051 L 876.885925 206.738342 L 919.167847 161.71814 L 946.308838 140.29541 L 997.61084 140.29541 L 1035.38269 196.429626 L 1018.469849 254.416199 L 965.637634 321.422852 L 921.825562 378.201538 L 859.006714 462.765259 L 819.785278 530.41626 L 823.409424 535.812073 L 832.75177 534.92627 L 974.657776 504.724915 L 1051.328979 490.872559 L 1142.818848 475.167786 L 1184.214844 494.496582 L 1188.724854 514.147644 L 1172.456421 554.335693 L 1074.604126 578.496765 L 959.838989 601.449829 L 788.939636 641.879272 L 786.845764 643.409485 L 789.261841 646.389343 L 866.255127 653.637634 L 899.194702 655.409424 L 979.812134 655.409424 L 1129.932861 666.604187 L 1169.154419 692.537109 L 1192.671265 724.268677 L 1188.724854 748.429688 L 1128.322144 779.194641 L 1046.818848 759.865845 L 856.590759 714.604126 L 791.355774 698.335754 L 782.335693 698.335754 L 782.335693 703.731567 L 836.69812 756.885986 L 936.322205 846.845581 L 1061.073975 962.81897 L 1067.436279 991.490112 L 1051.409424 1014.120911 L 1034.496704 1011.704712 L 924.885986 929.234924 L 882.604126 892.107544 L 786.845764 811.48999 L 780.483276 811.48999 L 780.483276 819.946289 L 802.550415 852.241699 L 919.087341 1027.409424 L 925.127625 1081.127686 L 916.671204 1098.604126 L 886.469849 1109.154419 L 853.288696 1103.114136 L 785.073914 1007.355835 L 714.684631 899.516785 L 657.906067 802.872498 L 650.979858 806.81897 L 617.476624 1167.704834 L 601.771851 1186.147705 L 565.530212 1200 L 535.328857 1177.046997 L 519.302124 1139.919556 L 535.328857 1066.550537 L 554.657776 970.792053 L 570.362488 894.68457 L 584.536926 800.134277 L 592.993347 768.724976 L 592.429626 766.630859 L 585.503479 767.516968 L 514.22821 865.369263 L 405.825531 1011.865906 L 320.053711 1103.677979 L 299.516815 1111.812256 L 263.919525 1093.369263 L 267.221497 1060.429688 L 287.114136 1031.114136 L 405.825531 880.107361 L 477.422913 786.52356 L 523.651062 732.483276 L 523.328918 724.671265 L 520.590698 724.671265 L 205.288605 929.395935 L 149.154434 936.644409 L 124.993355 914.01355 L 127.973183 876.885986 L 139.409409 864.80542 L 234.201385 799.570435 L 233.879227 799.8927 Z",
  },
  openai: {
    box: "0 0 24 24",
    fill: "currentColor",
    d: "M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z",
  },
} as const

export type ModelName = keyof typeof MODELS

export function ModelMark({ name }: { name: ModelName }) {
  const mark = MODELS[name]
  return (
    <span className="fs-mark">
      <svg viewBox={mark.box} aria-hidden="true">
        <path fill={mark.fill} d={mark.d} />
      </svg>
    </span>
  )
}

function Spinner() {
  return (
    <svg className="fs-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.5" />
      <path d="M12 3.5A8.5 8.5 0 0 1 20.5 12" stroke="currentColor" strokeLinecap="round" strokeWidth="2.5" />
    </svg>
  )
}

function Pill({
  status,
  onPress,
  label,
}: {
  status: "running" | "done"
  onPress?: () => void
  label?: string
}) {
  const inner = (
    <>
      {/* Both marks, one over the other: the tick comes in as the spinner leaves */}
      <span className="fs-pill__mark">
        <span data-for="running">
          <Spinner />
        </span>
        <span data-for="done">
          <Check strokeWidth={2.6} aria-hidden="true" />
        </span>
      </span>
      {status === "running" ? "Running" : "Done"}
    </>
  )
  return onPress ? (
    <button type="button" className="fs-btn fs-pill" data-status={status} onClick={onPress} aria-label={label ?? `Status: ${status}`}>
      {inner}
    </button>
  ) : (
    <span className="fs-pill" data-status={status}>
      {inner}
    </span>
  )
}

/* ------------------------------------------------------------------------ */
/* The stage                                                                 */
/* ------------------------------------------------------------------------ */

export type Tilt = "left" | "right" | "none"

export interface SceneProps {
  /** Which way the close-up leans. `none` is flat and frontal. */
  tilt?: Tilt
  /** The design-tool overlay, on the scenes that have one. */
  inspect?: boolean
  /** Width over height of the stage. 4 / 3 unless set here or as aspect-ratio in CSS. */
  ratio?: string
  /** Size of one design unit, in hundredths of the stage's width: 3.4 fills a
      4 / 3 stage, less leaves room beside the close-up on a wide one. Can also
      be set in CSS as --fs-u. */
  unit?: number
  className?: string
}

/** Counts up while the scene is on screen; stays at 0 under reduced motion. */
function useBeat(ref: RefObject<HTMLElement | null>, ms: number, paused = false) {
  const [beat, setBeat] = useState(0)
  const stopped = useRef(paused)
  stopped.current = paused
  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let seen = false
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting
    })
    watch.observe(el)
    const timer = window.setInterval(() => {
      if (seen && !document.hidden && !stopped.current) setBeat((value) => value + 1)
    }, ms)
    return () => {
      watch.disconnect()
      window.clearInterval(timer)
    }
  }, [ref, ms])
  return beat
}

/** True for a while after the visitor does something, so the scene's own
    playing waits for them. */
function useHold(ms: number): [boolean, () => void] {
  const [held, setHeld] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const hold = () => {
    setHeld(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setHeld(false), ms)
  }
  return [held, hold]
}

export function Scene({
  children,
  label,
  sceneRef,
  tilt = "left",
  ratio,
  unit,
  className,
}: SceneProps & { children: ReactNode; label: string; sceneRef?: Ref<HTMLDivElement> }) {
  return (
    <div
      ref={sceneRef}
      className={className ? `fs ${className}` : "fs"}
      role="group"
      aria-label={label}
      style={{ aspectRatio: ratio, ...(unit ? { "--fs-u": unit } : null) } as CSSProperties}
    >
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div className="fs__view">
        <div className="fs__plane" data-tilt={tilt}>
          {children}
        </div>
      </div>
    </div>
  )
}

/** A features-grid tile: the scene edge to edge, a title and a line under it. */
export function FeatureTile({
  title,
  description,
  children,
  className,
}: {
  title: string
  description: string
  children: ReactNode
  className?: string
}) {
  return (
    <article className={className ? `fs-card ${className}` : "fs-card"}>
      {children}
      <div className="fs-card__copy">
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
    </article>
  )
}

/* ------------------------------------------------------------------------ */
/* The inspector                                                             */
/* ------------------------------------------------------------------------ */

interface Box {
  name: string
  x: number
  y: number
  w: number
  h: number
  pad: number
  side: number
  padLabel: number
  sideLabel: number
  fill: number
  host: number
}

/** Selects the parent's `[data-row]` children one at a time, the way a design
    tool shows a layer: frame, handles, padding, the width it fills. */
function Marks({ step, side = "left" }: { step: number; side?: "left" | "right" }) {
  const ref = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState<Box | null>(null)

  useEffect(() => {
    const host = ref.current?.parentElement
    if (!host) return
    const measure = () => {
      const rows = Array.from(host.querySelectorAll<HTMLElement>("[data-row]"))
      if (rows.length === 0) return
      const row = rows[step % rows.length]
      const unit = parseFloat(getComputedStyle(host).fontSize) / 16 || 1
      const style = getComputedStyle(row)
      const pad = parseFloat(style.paddingTop)
      const inset = parseFloat(style.paddingLeft)
      setBox({
        name: row.dataset.row ?? "",
        x: row.offsetLeft,
        y: row.offsetTop,
        w: row.offsetWidth,
        h: row.offsetHeight,
        pad,
        side: inset,
        padLabel: Math.round(pad / unit),
        sideLabel: Math.round(inset / unit),
        fill: Math.round((row.offsetWidth - inset * 2) / unit),
        host: host.offsetHeight,
      })
    }
    measure()
    const resize = new ResizeObserver(measure)
    resize.observe(host)
    return () => resize.disconnect()
  }, [step])

  const place = box
    ? ({
        "--x": `${box.x}px`,
        "--y": `${box.y}px`,
        "--w": `${box.w}px`,
        "--h": `${box.h}px`,
        "--pad": `${box.pad}px`,
        "--side": `${box.side}px`,
        "--ph": `${box.host}px`,
      } as CSSProperties)
    : undefined

  return (
    <div ref={ref} className="fs-marks" data-on={box ? "" : undefined} data-side={side} style={place}>
      <span className="fs-marks__guide" />
      <span className="fs-marks__zero">0</span>
      <span className="fs-marks__frame">
        <span className="fs-marks__band fs-marks__band--t" />
        <span className="fs-marks__band fs-marks__band--b" />
        <span className="fs-marks__band fs-marks__band--l" />
        <span className="fs-marks__band fs-marks__band--r" />
        <span className="fs-marks__inner" />
        <span className="fs-marks__handle fs-marks__handle--tl" />
        <span className="fs-marks__handle fs-marks__handle--tr" />
        <span className="fs-marks__handle fs-marks__handle--br" />
        <span className="fs-marks__handle fs-marks__handle--bl" />
        <span className="fs-marks__tag">
          <Rows2 strokeWidth={2.4} />
          {box?.name}
        </span>
        <span className="fs-marks__badge fs-marks__badge--top">{box?.padLabel}</span>
        <span className="fs-marks__badge fs-marks__badge--side">{box?.sideLabel}</span>
        <span className="fs-marks__size">
          W Fill <b>{box?.fill}px</b>
        </span>
        <Pointer className="fs-marks__hand" strokeWidth={1.4} />
      </span>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* 1. Agents                                                                 */
/* ------------------------------------------------------------------------ */

const AGENT_ROWS = ["Header", "Task", "Meta"]

function AgentPanel({
  mark,
  name,
  model,
  status,
  tools,
  task,
  cost,
  time,
  dim,
  style,
  onRow,
  onStatus,
  children,
}: {
  mark: ReactNode
  name: string
  model: string
  status: "running" | "done"
  tools: ReactNode
  task: string
  cost: string
  time: string
  dim?: boolean
  style?: CSSProperties
  /** The pointer is on one of the three rows. */
  onRow?: (index: number) => void
  onStatus?: () => void
  children?: ReactNode
}) {
  const row = (index: number) => ({
    "data-row": AGENT_ROWS[index],
    onPointerEnter: onRow ? () => onRow(index) : undefined,
    onPointerDown: onRow ? () => onRow(index) : undefined,
  })
  return (
    <div className="fs-panel fs-agent" data-dim={dim ? "" : undefined} style={style}>
      <div className="fs-agent__top" {...row(0)}>
        {mark}
        <span className="fs-agent__who">
          <b>{name}</b>
          <i>{model}</i>
        </span>
        <Pill status={status} onPress={onStatus} />
      </div>
      <div className="fs-agent__task" {...row(1)}>
        <span className="fs-tools">{tools}</span>
        {task}
      </div>
      <div className="fs-agent__meta" {...row(2)}>
        <b>{cost}</b> · {time}
      </div>
      {children}
    </div>
  )
}

/** Two agents, one finished and one mid-task, under a design tool's selection.
    Point at a row to select it; press the status to flip it. */
export function AgentScene({ inspect = true, tilt = "left", ...rest }: SceneProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [held, hold] = useHold(3200)
  const beat = useBeat(ref, 2600, held)
  const [picked, setPicked] = useState(0)
  const [forced, setForced] = useState<"running" | "done" | null>(null)
  const at = beat % 6
  const status = (held && forced) || (at < 4 ? "running" : "done")
  const running = status === "running"
  const tick = Math.min(at, 3)

  return (
    <Scene sceneRef={ref} tilt={tilt} label="Two agents: a researcher that has finished and a coder still running" {...rest}>
      <div className="fs-col" style={{ left: "3.4em", top: "-3em", width: "27em" }}>
        <AgentPanel
          dim
          mark={<ModelMark name="claude" />}
          name="Researcher"
          model="Sonnet 5.5"
          status="done"
          tools={
            <>
              <AppMark name="notion" />
              <AppMark name="slack" />
            </>
          }
          task="Compare the pricing of five competitors"
          cost="$0.18"
          time="55s"
        />
        <AgentPanel
          style={{ marginLeft: "1.4em" }}
          mark={<ModelMark name="openai" />}
          name="Coder"
          model="GPT-5"
          status={status}
          tools={
            <>
              <AppMark name="github" />
              <AppMark name="stripe" />
            </>
          }
          task="Build the page and wire up checkout"
          cost={running ? `$0.${18 + tick * 6}` : "$0.42"}
          time={running ? `${12 + tick * 9}s` : "48s"}
          onRow={(index) => {
            setPicked(index)
            setForced(null)
            hold()
          }}
          onStatus={() => {
            setForced(running ? "done" : "running")
            hold()
          }}
        >
          {inspect ? <Marks step={held ? picked : beat} /> : null}
        </AgentPanel>
      </div>
    </Scene>
  )
}

/* ------------------------------------------------------------------------ */
/* 2. Composer                                                               */
/* ------------------------------------------------------------------------ */

const COMPOSER_ROWS = ["Prompt", "Toolbar", "Footer"]
const PROMPTS = [
  "Ask the agents to ship the pricing page",
  "Draft the launch email from the notes",
  "Find why checkout fails on Safari",
]
const MODES = ["Auto", "Ask", "Plan"]

function ComposerPanel({
  prompt,
  mode = "Auto",
  dim,
  onRow,
  onMode,
  onSend,
  children,
}: {
  prompt: string
  mode?: string
  dim?: boolean
  onRow?: (index: number) => void
  onMode?: () => void
  onSend?: () => void
  children?: ReactNode
}) {
  const row = (index: number) => ({
    "data-row": COMPOSER_ROWS[index],
    onPointerEnter: onRow ? () => onRow(index) : undefined,
    onPointerDown: onRow ? () => onRow(index) : undefined,
  })
  return (
    <div className="fs-panel fs-composer" data-dim={dim ? "" : undefined}>
      <div className="fs-composer__prompt" {...row(0)}>
        <span key={prompt} className="fs-composer__words">
          {prompt}
        </span>
        {dim ? null : <span className="fs-caret" />}
      </div>
      <div className="fs-composer__bar" {...row(1)}>
        <Plus />
        {onMode ? (
          <button type="button" className="fs-btn fs-composer__mode" onClick={onMode} aria-label={`Mode: ${mode}`}>
            <Hand />
            {mode}
            <ChevronDown />
          </button>
        ) : (
          <span className="fs-composer__mode">
            <Hand />
            {mode}
            <ChevronDown />
          </span>
        )}
        <Mic className="fs-composer__mic" />
        {onSend ? (
          <button type="button" className="fs-btn fs-composer__send" onClick={onSend} aria-label="Send">
            <ArrowUp strokeWidth={2.4} />
          </button>
        ) : (
          <span className="fs-composer__send">
            <ArrowUp strokeWidth={2.4} />
          </span>
        )}
      </div>
      <div className="fs-composer__foot" {...row(2)}>
        <span className="fs-composer__well">
          <Folder className="fs-composer__folder" />
          Work in a folder
          <span className="fs-composer__apps">
            Connect apps
            <AppMark name="gmail" bare />
            <AppMark name="slack" bare />
            <AppMark name="linear" bare />
          </span>
        </span>
      </div>
      {children}
    </div>
  )
}

/** A prompt box with its folder and apps row, selected row by row.
    Send swaps in the next prompt; the mode button steps through its modes. */
export function ComposerScene({ inspect = true, tilt = "right", ...rest }: SceneProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [held, hold] = useHold(3200)
  const beat = useBeat(ref, 2800, held)
  const [picked, setPicked] = useState(1)
  const [sent, setSent] = useState(0)
  const [mode, setMode] = useState(0)

  return (
    <Scene sceneRef={ref} tilt={tilt} label="A prompt box that can work in a folder and connect to Gmail, Slack and Linear" {...rest}>
      <div className="fs-col" style={{ left: "1.5em", top: "-5.6em", width: "25.4em" }}>
        <ComposerPanel dim prompt="Summarise what changed since Monday" />
        <ComposerPanel
          prompt={PROMPTS[sent % PROMPTS.length]}
          mode={MODES[mode % MODES.length]}
          onRow={(index) => {
            setPicked(index)
            hold()
          }}
          onMode={() => setMode((value) => value + 1)}
          onSend={() => setSent((value) => value + 1)}
        >
          {inspect ? <Marks step={held ? picked : beat + 2} side="right" /> : null}
        </ComposerPanel>
      </div>
    </Scene>
  )
}

/* ------------------------------------------------------------------------ */
/* 3. Voice                                                                  */
/* ------------------------------------------------------------------------ */

const BARS = 72

function hash(k: number) {
  const s = Math.sin(k * 12.9898) * 43758.5453
  return s - Math.floor(s)
}

/** A phrase of speech, then a pause: loud in the middle of each phrase. */
function level(k: number) {
  const phrase = Math.max(0, Math.sin(k * 0.19))
  const swell = 0.62 + 0.38 * Math.sin(k * 0.047 + 1)
  return Math.pow(phrase, 1.3) * swell * (0.4 + 0.6 * hash(k))
}

/** Dictation: a waveform that scrolls as the timer runs.
    Done stops and resumes it; Cancel starts the take again. */
export function VoiceScene({ tilt = "none", ...rest }: SceneProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [paused, setPaused] = useState(false)
  const beat = useBeat(ref, 110, paused)
  const [from, setFrom] = useState({ beat: 0, seconds: 11 })
  const seconds = (from.seconds + Math.floor((beat - from.beat) / 9)) % 60

  return (
    <Scene sceneRef={ref} tilt={tilt} label="A voice note being recorded, with keys to finish or cancel" {...rest}>
      <span className="fs-voice__glow" style={{ left: "5em", top: "15.2em" }} />
      <div className="fs-panel fs-voice" data-paused={paused ? "" : undefined} style={{ left: "3.2em", top: "4.4em", width: "31em" }}>
        <div className="fs-voice__well">
          {Array.from({ length: BARS }, (_, index) => (
            <span key={index} style={{ height: `${(0.2 + level(index + beat) * 4.6).toFixed(2)}em` }} />
          ))}
        </div>
        <div className="fs-voice__foot">
          <span className="fs-voice__time">
            <span className="fs-voice__dot" />
            0:{String(seconds).padStart(2, "0")}
          </span>
          <span className="fs-voice__sep" />
          <button type="button" className="fs-btn fs-voice__act" onClick={() => setPaused((value) => !value)}>
            {paused ? "Resume" : "Done"} <kbd className="fs-kbd">⌥</kbd>
            <kbd className="fs-kbd">Space</kbd>
          </button>
          <button
            type="button"
            className="fs-btn fs-voice__act"
            data-quiet=""
            onClick={() => {
              setFrom({ beat, seconds: 0 })
              setPaused(false)
            }}
          >
            Cancel <kbd className="fs-kbd">Esc</kbd>
          </button>
        </div>
      </div>
    </Scene>
  )
}

/* ------------------------------------------------------------------------ */
/* 4. Run log                                                                */
/* ------------------------------------------------------------------------ */

const STEPS: { mark: ReactNode; text: string; took: string }[] = [
  { mark: <AppMark name="notion" />, text: "Read the pricing notes", took: "3s" },
  { mark: <span className="fs-mark"><Globe /></span>, text: "Searched five competitor sites", took: "14s" },
  { mark: <AppMark name="drive" />, text: "Saved comparison.csv", took: "2s" },
  { mark: <AppMark name="slack" />, text: "Posted a summary to #pricing", took: "1s" },
  { mark: <AppMark name="linear" />, text: "Opened PRC-214 to follow up", took: "1s" },
]

/** A plan the agent works down: each step spins, then shows how long it took.
    Press the status to run it again from the top. */
export function RunScene({ tilt = "left", ...rest }: SceneProps) {
  const ref = useRef<HTMLDivElement>(null)
  const beat = useBeat(ref, 1500)
  // It opens part-way through, which is also the frame reduced motion holds
  const [zero, setZero] = useState(-2)
  const at = (beat - zero) % 9

  return (
    <Scene sceneRef={ref} tilt={tilt} label="An agent working through five steps across Notion, the web, Drive, Slack and Linear" {...rest}>
      <div className="fs-panel fs-run" style={{ left: "2.8em", top: "2.8em", width: "24.2em" }}>
        <div className="fs-agent__top">
          <ModelMark name="claude" />
          <span className="fs-agent__who">
            <b>Researcher</b>
            <i>Sonnet 5.5</i>
          </span>
          <Pill status={at < STEPS.length ? "running" : "done"} onPress={() => setZero(beat)} label="Run again" />
        </div>
        <ul className="fs-run__list">
          {STEPS.map((step, index) => {
            const state = index < at ? "done" : index === at ? "running" : "pending"
            return (
              <li key={step.text} data-state={state}>
                {step.mark}
                <span className="fs-run__text">{step.text}</span>
                <span className="fs-run__end">
                  {state === "running" ? <Spinner /> : state === "done" ? step.took : null}
                </span>
              </li>
            )
          })}
        </ul>
      </div>
    </Scene>
  )
}

/* ------------------------------------------------------------------------ */
/* 5. Approval                                                               */
/* ------------------------------------------------------------------------ */

/** The agent stops and asks before it runs something. Allow or deny it. */
export function ApprovalScene({ tilt = "right", ...rest }: SceneProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [held, hold] = useHold(2800)
  const beat = useBeat(ref, 1300, held)
  const [choice, setChoice] = useState<"allowed" | "denied">("allowed")
  const at = beat % 7
  const state = held ? choice : at < 3 ? "asking" : at === 3 ? "pressing" : "allowed"
  const choose = (next: "allowed" | "denied") => {
    setChoice(next)
    hold()
  }

  return (
    <Scene sceneRef={ref} tilt={tilt} label="An agent asking permission to run a deploy command" {...rest}>
      <div className="fs-col" style={{ left: "2em", top: "3.2em", width: "25.6em" }}>
        <div className="fs-panel fs-ask" data-dim="">
          <div className="fs-ask__past">
            <Check strokeWidth={2.6} />
            Allowed
            <code>git push origin pricing</code>
          </div>
        </div>
        <div className="fs-panel fs-ask" data-state={state}>
          <div className="fs-agent__top">
            <ModelMark name="openai" />
            <span className="fs-ask__who">
              <b>Coder wants to run a command</b>
              <i>in acme/web</i>
            </span>
          </div>
          <div className="fs-ask__code">
            <code>
              <span>$</span> pnpm build &amp;&amp; pnpm deploy --prod
            </code>
          </div>
          <div className="fs-ask__acts">
            <button type="button" className="fs-btn fs-ask__allow" onClick={() => choose("allowed")}>
              {state === "allowed" ? <Check strokeWidth={2.6} /> : null}
              {state === "allowed" ? "Allowed" : "Allow once"}
              {state === "allowed" ? null : <kbd className="fs-kbd">↵</kbd>}
            </button>
            <button type="button" className="fs-btn fs-ask__deny" onClick={() => choose("denied")}>
              {state === "denied" ? "Denied" : "Deny"}
              {state === "denied" ? null : <kbd className="fs-kbd">Esc</kbd>}
            </button>
          </div>
        </div>
      </div>
    </Scene>
  )
}

/* ------------------------------------------------------------------------ */
/* 6. Diff                                                                   */
/* ------------------------------------------------------------------------ */

const DIFF: [kind: " " | "+" | "-", line: number, code: string][] = [
  [" ", 8, "export function quote(cart, region) {"],
  [" ", 9, "  const subtotal = sum(cart.items)"],
  ["-", 10, "  const tax = subtotal * 0.2"],
  ["+", 10, "  const tax = subtotal * rate(region)"],
  ["+", 11, "  const ship = shipping(cart, region)"],
  [" ", 12, "  return {"],
  [" ", 13, "    subtotal,"],
  ["-", 14, "    total: subtotal + tax,"],
  ["+", 14, "    total: subtotal + tax + ship,"],
  [" ", 15, "  }"],
  [" ", 16, "}"],
  [" ", 17, ""],
  [" ", 18, "export function rate(region) {"],
  [" ", 19, "  return RATES[region] ?? 0"],
]
const ADDED = DIFF.filter(([kind]) => kind === "+").length

/** An edit being written: the added lines arrive one at a time.
    Press the file's name to watch it written again. */
export function DiffScene({ tilt = "left", ...rest }: SceneProps) {
  const ref = useRef<HTMLDivElement>(null)
  const beat = useBeat(ref, 1100)
  // It opens with every line written, which is the frame reduced motion holds
  const [zero, setZero] = useState(-ADDED)
  const shown = Math.min(ADDED, (beat - zero) % (ADDED + 4))
  let seen = 0

  return (
    <Scene sceneRef={ref} tilt={tilt} label="A code change to checkout pricing, three lines added and two removed" {...rest}>
      <div className="fs-panel fs-diff" style={{ left: "3.6em", top: "3em", width: "31em" }}>
        <button type="button" className="fs-btn fs-diff__head" onClick={() => setZero(beat)} aria-label="Write the change again">
          <AppMark name="github" />
          <b>quote.ts</b>
          <span className="fs-diff__count">
            <i data-kind="+">+{shown}</i>
            <i data-kind="-">−2</i>
          </span>
        </button>
        <div className="fs-diff__body">
          {DIFF.map(([kind, line, code], index) => {
            const order = kind === "+" ? ++seen : 0
            return (
              <div key={index} className="fs-diff__line" data-kind={kind} data-hidden={order > shown ? "" : undefined}>
                <span>{line}</span>
                <span>{kind}</span>
                <code>{code}</code>
              </div>
            )
          })}
        </div>
      </div>
    </Scene>
  )
}

/* ------------------------------------------------------------------------ */
/* 7. Apps                                                                   */
/* ------------------------------------------------------------------------ */

const CONNECT: { name: AppName; label: string; on: boolean | "live" }[] = [
  { name: "gmail", label: "Gmail", on: true },
  { name: "slack", label: "Slack", on: true },
  { name: "linear", label: "Linear", on: "live" },
  { name: "github", label: "GitHub", on: true },
  { name: "figma", label: "Figma", on: false },
  { name: "notion", label: "Notion", on: false },
  { name: "drive", label: "Google Drive", on: false },
]

/** A list of apps to connect. One switches by itself until you switch any. */
export function AppsScene({ tilt = "left", ...rest }: SceneProps) {
  const ref = useRef<HTMLDivElement>(null)
  const beat = useBeat(ref, 1700)
  const [chosen, setChosen] = useState<Partial<Record<AppName, boolean>>>({})
  const touched = Object.keys(chosen).length > 0
  const live = touched ? false : beat % 4 >= 2
  const apps = CONNECT.map((app) => ({ ...app, on: chosen[app.name] ?? (app.on === "live" ? live : app.on) }))

  return (
    <Scene sceneRef={ref} tilt={tilt} label="A list of apps to connect, with Gmail, Slack and GitHub switched on" {...rest}>
      <div className="fs-panel fs-apps" style={{ left: "3.4em", top: "3.2em", width: "23.4em" }}>
        <div className="fs-apps__head">
          <b>Connect apps</b>
          <i>{apps.filter((app) => app.on).length} connected</i>
        </div>
        <ul>
          {apps.map((app) => (
            <li key={app.name}>
              <button
                type="button"
                role="switch"
                aria-checked={app.on}
                className="fs-btn fs-apps__row"
                onClick={() => setChosen((value) => ({ ...value, [app.name]: !app.on }))}
              >
                <AppMark name={app.name} />
                <span>{app.label}</span>
                <span className="fs-toggle" data-on={app.on ? "" : undefined} />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Scene>
  )
}

/* ------------------------------------------------------------------------ */
/* 8. Fleet                                                                  */
/* ------------------------------------------------------------------------ */

const WIDTHS = [62, 44, 70, 52, 58, 40, 66, 48]
const CREW = ["Coder", "Researcher", "Reviewer", "Writer", "Tester"]

/** Many agents at once, one of them in focus. Point at another to bring it up. */
export function FleetScene({ tilt = "left", ...rest }: SceneProps) {
  const ref = useRef<HTMLDivElement>(null)
  const beat = useBeat(ref, 2600)
  const [focus, setFocus] = useState(11)
  const running = (beat + focus) % 4 < 3

  return (
    <Scene sceneRef={ref} tilt={tilt} label="A wall of agents running side by side, one of them in focus" {...rest}>
      <div className="fs-fleet" style={{ left: "-2.2em", top: "-4em" }}>
        {Array.from({ length: 20 }, (_, index) => {
          const model: ModelName = index % 3 === 0 ? "claude" : "openai"
          const name = CREW[index % CREW.length]
          return index === focus ? (
            <div key={index} className="fs-panel fs-fleet__tile" data-focus="">
              <div className="fs-fleet__row">
                <ModelMark name={model} />
                <b>{name}</b>
              </div>
              <div className="fs-fleet__row">
                <Pill status={running ? "running" : "done"} />
                <i>{running ? `${20 + ((beat + focus) % 4) * 9}s` : "48s"}</i>
              </div>
            </div>
          ) : (
            <button
              key={index}
              type="button"
              className="fs-btn fs-panel fs-fleet__tile"
              aria-label={`Show ${name}`}
              onPointerEnter={() => setFocus(index)}
              onClick={() => setFocus(index)}
            >
              <span className="fs-fleet__row">
                <ModelMark name={model} />
                <span className="fs-bar" style={{ width: `${WIDTHS[index % WIDTHS.length]}%` }} />
              </span>
              <span className="fs-fleet__row">
                <span className="fs-bar" style={{ width: `${WIDTHS[(index + 3) % WIDTHS.length] - 14}%` }} />
              </span>
            </button>
          )
        })}
      </div>
    </Scene>
  )
}

/* ------------------------------------------------------------------------ */
/* Styles                                                                    */
/* ------------------------------------------------------------------------ */

const css = `
.fs{
  --fs-ground:#f3f3f2;--fs-card:#fff;--fs-well:#f0f0ef;--fs-line:rgb(0 0 0/.1);
  --fs-ink:#1a1a1c;--fs-dim:#68686d;--fs-faint:#a9a9ae;
  --fs-blue:#2f6fed;--fs-blue-ink:#1c55c7;--fs-red:#e5484d;--fs-green:#1a8a45;
  --fs-add:rgb(26 138 69/.12);--fs-del:rgb(229 72 77/.1);--fs-mark:#fff;
  --fs-shadow:0 .06em .12em rgb(0 0 0/.05),0 1em 2em -1.1em rgb(0 0 0/.2);
  position:relative;width:100%;aspect-ratio:4/3;overflow:hidden;container-type:inline-size;
  background:var(--fs-ground);color:var(--fs-ink);font-family:var(--fs-font,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif);font-variant-numeric:tabular-nums;
}
.dark .fs,.fs[data-theme="dark"]{
  --fs-ground:#1d1d1f;--fs-card:#18181a;--fs-well:#232326;--fs-line:rgb(255 255 255/.09);
  --fs-ink:#ececee;--fs-dim:#9c9ca1;--fs-faint:#5d5d62;
  --fs-blue:#3b82f6;--fs-blue-ink:#8db8ff;--fs-green:#4cc47a;
  --fs-add:rgb(76 196 122/.13);--fs-del:rgb(229 72 77/.14);--fs-mark:#252528;
  --fs-shadow:0 1.2em 2.4em -1.2em rgb(0 0 0/.7);
}
.fs__view{
  position:absolute;left:50%;top:50%;width:29.412em;height:22.059em;transform:translate(-50%,-50%);font-size:calc(var(--fs-u,3.4)*1cqw);line-height:1.3;
  -webkit-mask-image:linear-gradient(to right,transparent,#000 6%,#000 90%,transparent),linear-gradient(to bottom,transparent,#000 14%,#000 78%,transparent);
  mask-image:linear-gradient(to right,transparent,#000 6%,#000 90%,transparent),linear-gradient(to bottom,transparent,#000 14%,#000 78%,transparent);
  -webkit-mask-composite:source-in;mask-composite:intersect;
}
.fs__plane{position:absolute;inset:0;transform-origin:50% 50%}
.fs__plane[data-tilt="left"]{transform:rotate(-1.5deg) skewX(-9deg)}
.fs__plane[data-tilt="right"]{transform:rotate(2deg) skewX(8deg)}
.fs b{font-weight:600}
.fs i{font-style:normal;color:var(--fs-dim)}
.fs ul{list-style:none;margin:0;padding:0}
.fs svg{flex:none}
.fs-btn{appearance:none;box-sizing:border-box;margin:0;padding:0;border:0;background:none;font:inherit;color:inherit;text-align:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .15s}
.fs-btn:active{transform:scale(.96)}
.fs-btn:focus-visible{outline:.12em solid var(--fs-blue);outline-offset:.15em}

.fs-col{position:absolute;display:flex;flex-direction:column;gap:1.1em}
.fs-col>.fs-panel{position:relative}
.fs-panel{position:absolute;box-sizing:border-box;background:var(--fs-card);border:1px solid var(--fs-line);border-radius:1em;box-shadow:var(--fs-shadow)}
.fs-panel[data-dim]{opacity:.42;box-shadow:none}

.fs-mark{display:inline-flex;align-items:center;justify-content:center;flex:none;box-sizing:border-box;width:2.4em;height:2.4em;padding:.55em;border-radius:.65em;background:var(--fs-mark);border:1px solid var(--fs-line);color:var(--fs-ink)}
.fs-mark img,.fs-mark svg{display:block;width:100%;height:100%;object-fit:contain}
.fs-mark[data-bare]{width:1.25em;height:1.25em;padding:0;border:0;background:none;border-radius:0}
.fs-mark img[data-for="dark"]{display:none}
.dark .fs .fs-mark img[data-for="dark"],.fs[data-theme="dark"] .fs-mark img[data-for="dark"]{display:block}
.dark .fs .fs-mark img[data-for="light"],.fs[data-theme="dark"] .fs-mark img[data-for="light"]{display:none}

.fs-pill{display:inline-flex;align-items:center;gap:.4em;flex:none;padding:.3em .65em;border-radius:.55em;font-size:.88em;font-weight:500;white-space:nowrap;background:var(--fs-well);color:var(--fs-dim);transition:background-color .3s,color .3s}
.fs-pill[data-status="running"]{background:color-mix(in srgb,var(--fs-blue) 16%,transparent);color:var(--fs-blue-ink)}
.fs-pill[data-status="done"]{color:var(--fs-green)}
.fs-pill svg{width:1em;height:1em}
.fs-pill__mark{display:inline-grid;place-items:center;flex:none}
.fs-pill__mark>span{grid-area:1/1;display:flex;opacity:0;transform:scale(.25);filter:blur(4px);will-change:transform;transition:opacity .2s cubic-bezier(.23,1,.32,1),transform .2s cubic-bezier(.23,1,.32,1),filter .2s cubic-bezier(.23,1,.32,1)}
.fs-pill[data-status="running"] [data-for="running"],.fs-pill[data-status="done"] [data-for="done"]{opacity:1;transform:none;filter:none}
.fs-pill[data-status="done"] .fs-spin{animation-play-state:paused}
button.fs-pill:hover{filter:brightness(1.12)}
.fs-spin{width:1em;height:1em;animation:fs-spin .9s linear infinite}
.fs-kbd{display:inline-flex;align-items:center;justify-content:center;min-width:1.75em;box-sizing:border-box;padding:.12em .45em;border-radius:.4em;background:var(--fs-well);color:var(--fs-dim);font:inherit;font-size:.82em}
.fs-bar{display:block;height:.5em;border-radius:.25em;background:var(--fs-well)}
.fs-caret{display:inline-block;width:.09em;height:1.05em;margin-left:.1em;vertical-align:-.15em;background:var(--fs-blue);animation:fs-blink 1.1s steps(1) infinite}

/* agents */
.fs-agent__top{display:flex;align-items:center;gap:.7em;padding:.625em}
.fs-agent__who{display:flex;flex-direction:column;width:6.6em;white-space:nowrap}
.fs-agent__who b{font-size:1.05em}
.fs-agent__who i{font-size:.9em}
.fs-agent__task{padding:.625em 13.4em .625em .625em;color:var(--fs-dim);line-height:1.45}
.fs-tools{display:inline-flex;margin-right:.55em;vertical-align:middle}
.fs-tools .fs-mark{width:1.55em;height:1.55em;padding:.3em;border-radius:.45em}
.fs-tools .fs-mark+.fs-mark{margin-left:-.3em}
.fs-agent__meta{padding:.625em;color:var(--fs-dim)}
.fs-agent__meta b{color:var(--fs-ink)}

/* inspector */
.fs-marks{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .3s}
.fs-marks[data-on]{opacity:1}
.fs-marks__frame{position:absolute;left:var(--x);top:var(--y);width:var(--w);height:var(--h);box-shadow:0 0 0 .09em var(--fs-blue);transition:top .5s cubic-bezier(.22,1,.36,1),height .5s cubic-bezier(.22,1,.36,1)}
.fs-marks__band{position:absolute;background:repeating-linear-gradient(-45deg,color-mix(in srgb,var(--fs-blue) 55%,transparent) 0 .05em,transparent .05em .3em)}
.fs-marks__band--t{left:0;right:0;top:0;height:var(--pad)}
.fs-marks__band--b{left:0;right:0;bottom:0;height:var(--pad)}
.fs-marks__band--l{left:0;top:var(--pad);bottom:var(--pad);width:var(--side)}
.fs-marks__band--r{right:0;top:var(--pad);bottom:var(--pad);width:var(--side)}
.fs-marks__inner{position:absolute;inset:var(--pad) var(--side);border:.05em dashed color-mix(in srgb,var(--fs-blue) 70%,transparent)}
.fs-marks__handle{position:absolute;width:.5em;height:.5em;margin:-.25em;box-sizing:border-box;background:var(--fs-card);border:.09em solid var(--fs-blue)}
.fs-marks__handle--tl{left:0;top:0}.fs-marks__handle--tr{left:100%;top:0}
.fs-marks__handle--br{left:100%;top:100%}.fs-marks__handle--bl{left:0;top:100%}
.fs-marks__tag{position:absolute;left:0;bottom:100%;margin-bottom:.4em;display:inline-flex;align-items:center;gap:.35em;padding:.2em .55em;border-radius:.4em;background:var(--fs-blue);color:#fff;font-size:.82em;font-weight:600;white-space:nowrap}
.fs-marks__tag svg{width:1em;height:1em}
.fs-marks__badge{position:absolute;min-width:1.9em;box-sizing:border-box;padding:.1em .35em;border-radius:.4em;background:var(--fs-blue);color:#fff;font-size:.72em;font-weight:600;line-height:1.45;text-align:center}
.fs-marks__badge--top{left:52%;top:0;transform:translate(-50%,-40%)}
.fs-marks__badge--side{left:0;top:50%;transform:translate(-40%,-50%)}
.fs-marks__size{position:absolute;left:50%;top:100%;margin-top:.9em;padding:.2em .6em;border-radius:.4em;background:color-mix(in srgb,var(--fs-blue) 78%,#000);color:#e6eeff;font-size:.82em;white-space:nowrap}
.fs-marks__hand{position:absolute;left:56%;top:58%;width:1.5em;height:1.5em;fill:#fff;stroke:#111}
.fs-marks__guide{position:absolute;left:calc(var(--x) + var(--side));top:calc(var(--y) - .3em);height:24em;border-left:.1em dashed var(--fs-red);transition:top .5s cubic-bezier(.22,1,.36,1)}
.fs-marks__zero{position:absolute;left:calc(var(--x) + var(--side));top:calc(var(--y) + var(--h) + .55em);transform:translateX(-118%);min-width:1.9em;box-sizing:border-box;padding:.1em .35em;border-radius:.4em;background:var(--fs-red);color:#fff;font-size:.72em;font-weight:600;line-height:1.45;text-align:center;transition:top .5s cubic-bezier(.22,1,.36,1)}
.fs-marks[data-side="right"] .fs-marks__tag{left:auto;right:-1.6em}
.fs-marks[data-side="right"] .fs-marks__badge--side{left:100%;transform:translate(-60%,-50%)}
.fs-marks[data-side="right"] .fs-marks__badge--top{left:26%}
.fs-marks[data-side="right"] .fs-marks__guide{left:calc(var(--x) + var(--w) - var(--side))}
.fs-marks[data-side="right"] .fs-marks__zero{display:none}
.fs-marks[data-side="right"] .fs-marks__size{left:auto;right:2.6em;top:calc(var(--ph) - var(--y) + .7em);margin:0;transition:top .5s cubic-bezier(.22,1,.36,1)}
.fs-marks[data-side="right"] .fs-marks__hand{left:74%}

/* composer */
.fs-composer__prompt{padding:.8em .9em .5em;font-size:1.05em;color:var(--fs-ink)}
.fs-composer[data-dim] .fs-composer__prompt{color:var(--fs-dim)}
.fs-composer__bar{display:flex;align-items:center;gap:.9em;padding:.5em .9em;color:var(--fs-dim)}
.fs-composer__bar svg{width:1.25em;height:1.25em}
.fs-composer__mode{display:inline-flex;align-items:center;gap:.4em}
button.fs-composer__mode{margin:-.3em -.5em;padding:.3em .5em;border-radius:.5em}
button.fs-composer__mode:hover{background:var(--fs-well);color:var(--fs-ink)}
button.fs-composer__send:hover{opacity:.85}
.fs-composer__words{display:inline-block;animation:fs-in .35s cubic-bezier(.22,1,.36,1)}
.fs-composer__mode svg:last-child{width:.95em;height:.95em}
.fs-composer__mic{margin-left:auto}
.fs-composer__send{display:inline-flex;align-items:center;justify-content:center;width:2.1em;height:2.1em;border-radius:50%;background:var(--fs-ink);color:var(--fs-card)}
.fs-composer__send svg{width:1.1em;height:1.1em}
.fs-composer__foot{padding:.625em}
.fs-composer__well{display:flex;align-items:center;gap:.6em;padding:.55em .8em;border-radius:.7em;background:var(--fs-well);color:var(--fs-dim);font-size:.92em;white-space:nowrap}
.fs-composer__folder{width:1.2em;height:1.2em;color:var(--fs-blue);fill:color-mix(in srgb,var(--fs-blue) 35%,transparent)}
.fs-composer__apps{display:inline-flex;align-items:center;gap:.5em;margin-left:auto}

/* voice */
.fs-voice{padding:.5em}
.fs-voice__well{display:flex;align-items:center;gap:.28em;height:7.4em;padding-left:1.6em;overflow:hidden;border-radius:.7em;background:var(--fs-well)}
.fs-voice__well span{flex:none;width:.2em;border-radius:.1em;background:var(--fs-ink);transition:height .11s linear}
.fs-voice__foot{display:flex;align-items:center;gap:1em;padding:.8em .6em .4em;white-space:nowrap}
.fs-voice__time{display:inline-flex;align-items:center;gap:.6em;font-size:1.05em}
.fs-voice__dot{width:.55em;height:.55em;border-radius:50%;background:var(--fs-red)}
.fs-voice__sep{width:1px;height:1.2em;background:var(--fs-line)}
.fs-voice__act{display:inline-flex;align-items:center;gap:.35em;font-size:1.05em}
.fs-voice__act[data-quiet]{color:var(--fs-dim)}
.fs-voice__act{margin:-.3em -.4em;padding:.3em .4em;border-radius:.5em}
.fs-voice__act:hover{background:var(--fs-well)}
.fs-voice__dot{transition:background-color .2s}
.fs-voice[data-paused] .fs-voice__dot{background:var(--fs-faint)}
.fs-voice__act .fs-kbd{font-size:.8em}
.fs-voice__glow{position:absolute;width:22em;height:5em;border-radius:50%;background:linear-gradient(90deg,#3b82f6,#a855f7 55%,#ef4444);filter:blur(2.4em);opacity:.28}

/* run log */
.fs-run .fs-agent__top{padding:.85em 1em .55em}
.fs-run .fs-run__list{padding:0 1em .85em 1.35em}
.fs-run__list li{display:flex;align-items:center;gap:.7em;padding:.42em 0;white-space:nowrap;transition:opacity .4s}
.fs-run__list .fs-mark{width:1.7em;height:1.7em;padding:.32em;border-radius:.5em}
.fs-run__list li[data-state="pending"]{opacity:.38}
.fs-run__text{color:var(--fs-dim);transition:color .4s}
.fs-run__list li[data-state="running"] .fs-run__text{color:var(--fs-ink)}
.fs-run__end{margin-left:auto;color:var(--fs-faint);font-size:.88em}
.fs-run__end .fs-spin{display:block;color:var(--fs-blue-ink)}

/* approval */
.fs-ask__past{display:flex;align-items:center;gap:.5em;padding:.75em .8em;color:var(--fs-dim);white-space:nowrap}
.fs-ask__past svg{width:1em;height:1em;color:var(--fs-green)}
.fs-ask code,.fs-diff code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.84em}
.fs-ask__who{display:flex;flex-direction:column;white-space:nowrap}
.fs-ask__who i{font-size:.9em}
.fs-ask__code{margin:0 .625em;padding:.7em .8em;border-radius:.6em;background:var(--fs-well);white-space:nowrap}
.fs-ask__code span{color:var(--fs-faint)}
.fs-ask__acts{display:flex;align-items:center;gap:.6em;padding:.625em}
.fs-ask__allow,.fs-ask__deny{display:inline-flex;align-items:center;gap:.5em;height:2.2em;padding:0 .75em;border-radius:.6em;font-weight:500;white-space:nowrap;transition:transform .15s,background-color .25s,opacity .25s}
.fs-ask__allow{background:var(--fs-ink);color:var(--fs-card)}
.fs-ask__allow .fs-kbd{background:color-mix(in srgb,var(--fs-card) 18%,transparent);color:inherit}
.fs-ask__allow svg{width:1em;height:1em}
.fs-ask__deny{color:var(--fs-dim)}
.fs-ask[data-state="pressing"] .fs-ask__allow{transform:scale(.96)}
.fs-ask[data-state="allowed"] .fs-ask__allow{background:color-mix(in srgb,var(--fs-green) 16%,transparent);color:var(--fs-green)}
.fs-ask[data-state="allowed"] .fs-ask__deny{opacity:.35}
.fs-ask[data-state="denied"] .fs-ask__deny{background:color-mix(in srgb,var(--fs-red) 16%,transparent);color:var(--fs-red)}
.fs-ask[data-state="denied"] .fs-ask__allow{opacity:.35}
.fs-ask[data-state="asking"] .fs-ask__deny:hover{background:var(--fs-well);color:var(--fs-ink)}
.fs-ask[data-state="asking"] .fs-ask__allow:hover{opacity:.88}

/* diff */
.fs-diff{overflow:hidden}
.fs-diff__head{display:flex;align-items:center;gap:.7em;width:100%;padding:.625em;border-bottom:1px solid var(--fs-line)}
.fs-diff__head:hover{background:var(--fs-well)}
.fs-diff__head:active{transform:none}
.fs-diff__head .fs-mark{width:1.9em;height:1.9em;padding:.38em;border-radius:.55em}
.fs-diff__count{display:inline-flex;gap:.5em;font-size:.88em}
.fs-diff__count i[data-kind="+"]{color:var(--fs-green)}
.fs-diff__count i[data-kind="-"]{color:var(--fs-red)}
.fs-diff__body{padding:.4em 0 1em}
.fs-diff__line{display:grid;grid-template-columns:2.4em 1.2em 1fr;align-items:center;height:1.75em;white-space:pre;color:var(--fs-dim);overflow:hidden;transition:height .35s cubic-bezier(.22,1,.36,1),clip-path .5s cubic-bezier(.22,1,.36,1);clip-path:inset(0)}
.fs-diff__line>span{font-size:.78em;color:var(--fs-faint);text-align:right}
.fs-diff__line>span+span{text-align:center}
.fs-diff__line[data-kind="+"]{background:var(--fs-add);color:var(--fs-ink)}
.fs-diff__line[data-kind="+"]>span+span{color:var(--fs-green)}
.fs-diff__line[data-kind="-"]{background:var(--fs-del)}
.fs-diff__line[data-kind="-"]>span+span{color:var(--fs-red)}
.fs-diff__line[data-kind="-"] code{text-decoration:line-through;text-decoration-color:color-mix(in srgb,var(--fs-red) 55%,transparent)}
.fs-diff__line[data-hidden]{height:0;clip-path:inset(0 100% 0 0)}

/* apps */
.fs-apps__head{display:flex;align-items:baseline;justify-content:space-between;padding:.8em .9em .5em}
.fs-apps__head i{font-size:.88em}
.fs-apps__row{display:flex;align-items:center;gap:.75em;width:100%;padding:.5em .9em;white-space:nowrap}
.fs-apps__row:hover{background:color-mix(in srgb,var(--fs-well) 60%,transparent)}
.fs-apps__row:active{transform:none}
.fs-apps li+li{border-top:1px solid var(--fs-line)}
.fs-apps .fs-mark{width:2em;height:2em;padding:.42em;border-radius:.55em}
.fs-toggle{position:relative;flex:none;width:2.2em;height:1.3em;margin-left:auto;border-radius:1em;background:var(--fs-well);box-shadow:inset 0 0 0 1px var(--fs-line);transition:background-color .25s}
.fs-toggle::after{content:"";position:absolute;left:.15em;top:.15em;width:1em;height:1em;border-radius:50%;background:#fff;box-shadow:0 .05em .15em rgb(0 0 0/.3);transition:transform .3s cubic-bezier(.34,1.36,.64,1)}
.fs-toggle[data-on]{background:var(--fs-blue);box-shadow:none}
.fs-toggle[data-on]::after{transform:translateX(.9em)}

/* fleet */
.fs-fleet{position:absolute;display:grid;grid-template-columns:repeat(5,9.6em);gap:.8em}
.fs-fleet__tile{position:relative;display:flex;flex-direction:column;justify-content:space-between;gap:.7em;height:5.4em;padding:.625em;box-shadow:none;opacity:.5}
.fs-fleet__tile{transition:opacity .25s}
.fs-fleet__tile[data-focus]{opacity:1;box-shadow:var(--fs-shadow)}
button.fs-fleet__tile{background:var(--fs-card);border:1px solid var(--fs-line);padding:.625em}
.fs-fleet__row{display:flex;align-items:center;gap:.6em;white-space:nowrap}
.fs-fleet .fs-mark{width:1.7em;height:1.7em;padding:.36em;border-radius:.5em}
.fs-fleet__tile:not([data-focus]) .fs-mark{filter:grayscale(1);opacity:.7}
.fs-fleet i{font-size:.88em}

/* tile */
.fs-card{display:flex;flex-direction:column;overflow:hidden;border:1px solid var(--fs-card-edge,rgb(128 128 128/.25));border-radius:1rem}
.fs-card__copy{padding:1.1rem 1.25rem 1.25rem;border-top:1px solid var(--fs-card-edge,rgb(128 128 128/.25))}
.fs-card__copy h3{margin:0;font-size:1rem;font-weight:600;line-height:1.4}
.fs-card__copy p{margin:.25rem 0 0;font-size:.9375rem;line-height:1.5;opacity:.65}

@keyframes fs-spin{to{transform:rotate(360deg)}}
@keyframes fs-blink{50%{opacity:0}}
@keyframes fs-in{from{opacity:0;transform:translateY(.4em);filter:blur(.2em)}}
@media (prefers-reduced-motion:reduce){
  .fs-spin,.fs-caret,.fs-composer__words{animation:none}
  .fs *{transition:none!important}
}
`
