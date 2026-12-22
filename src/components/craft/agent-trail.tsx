// agent-trail.tsx
"use client"

/* eslint-disable @next/next/no-img-element -- the trail works outside Next.js too */

import { useEffect, useReducer, useRef, useState, type CSSProperties, type ReactNode } from "react"

export interface TrailSub {
  /** What the agent just did inside the step. */
  text: string
  /** A quiet word at the end of the line: a file, a count. */
  detail?: string
}

export interface TrailStep {
  label: string
  /** A small picture for the step: the app it touches. */
  mark?: ReactNode
  /** How long it took, already formatted. Shown once the step is done. */
  took: string
  /** The word shown while it runs: "Writing", "Reading". */
  doing?: string
  /** What happens inside the step, shown one at a time while it runs. */
  subs?: TrailSub[]
  /** The trail stops here until the visitor approves. */
  approval?: boolean
}

export interface AgentTrailProps {
  title: string
  /** The agent's name, in the chip beside the title. */
  agent?: string
  agentMark?: ReactNode
  steps: TrailStep[]
  /** How many steps are already done when it first shows. */
  start?: number
  /** Work through the steps by itself. */
  live?: boolean
  /** Start again a few beats after the last step. */
  loop?: boolean
  /** Milliseconds per beat: one sub-step, or one tick of the timer. */
  pace?: number
  onApprove?: (index: number) => void
  className?: string
  style?: CSSProperties
}

/** A round mark for a step, from an image; `darkSrc` is used inside `.dark`. */
export function TrailMark({ src, darkSrc, alt = "" }: { src: string; darkSrc?: string; alt?: string }) {
  return (
    <span className="at-mark">
      <img src={src} alt={alt} data-for={darkSrc ? "light" : undefined} />
      {darkSrc ? <img src={darkSrc} alt={alt} data-for="dark" /> : null}
    </span>
  )
}

interface Run {
  /** The step being worked on; past the end once everything is done. */
  at: number
  /** Beats spent on it. */
  beats: number
  approved: number[]
}

type Action =
  | { type: "tick"; steps: TrailStep[]; loop: boolean; start: number }
  | { type: "approve"; index: number }

const REST = 5

function reduce(run: Run, action: Action): Run {
  if (action.type === "approve") {
    return run.approved.includes(action.index) ? run : { ...run, approved: [...run.approved, action.index] }
  }
  const { steps, loop } = action
  if (run.at >= steps.length) {
    if (!loop) return run
    return run.beats >= REST ? { at: 0, beats: 0, approved: [] } : { ...run, beats: run.beats + 1 }
  }
  const step = steps[run.at]
  if (step.approval && !run.approved.includes(run.at)) return run
  const length = (step.subs?.length ?? 0) + 2
  return run.beats + 1 >= length ? { ...run, at: run.at + 1, beats: 0 } : { ...run, beats: run.beats + 1 }
}

function Tick() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M4 8.4 6.8 11 12 5.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Ring() {
  return (
    <svg className="at-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.22" strokeWidth="2.6" />
      <path d="M12 3a9 9 0 0 1 9 9" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  )
}

/** The steps an agent works through, as one trail: done steps with their time,
    the current one branching into what it is doing, approvals waiting to be
    pressed. Press a step to open or close what happened inside it. */
export function AgentTrail({
  title,
  agent,
  agentMark,
  steps,
  start = 0,
  live = true,
  loop = true,
  pace = 900,
  onApprove,
  className,
  style,
}: AgentTrailProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [run, dispatch] = useReducer(reduce, { at: start, beats: 1, approved: [] })
  // What the visitor opened or closed by hand; the running step is open by default
  const [opened, setOpened] = useState<Record<number, boolean>>({})

  useEffect(() => {
    const el = ref.current
    if (!live || !el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let seen = false
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting
    })
    watch.observe(el)
    const timer = window.setInterval(() => {
      if (seen && !document.hidden) dispatch({ type: "tick", steps, loop, start })
    }, pace)
    return () => {
      watch.disconnect()
      window.clearInterval(timer)
    }
  }, [live, loop, pace, start, steps])

  // A new round starts with every step closed again
  useEffect(() => {
    if (run.at === 0 && run.beats === 0) setOpened({})
  }, [run.at, run.beats])

  const done = Math.min(run.at, steps.length)

  return (
    <div ref={ref} className={className ? `at ${className}` : "at"} style={style} role="group" aria-label={title}>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div className="at__head">
        <div className="at__title">{title}</div>
        {agent ? (
          <span className="at__agent">
            {agentMark}
            {agent}
          </span>
        ) : null}
        <span className="at__count">
          {done}/{steps.length}
        </span>
      </div>
      <ol className="at__list">
        {steps.map((step, index) => {
          const approved = run.approved.includes(index)
          const waits = Boolean(step.approval) && !approved
          const state = index < run.at ? "done" : index > run.at ? "pending" : waits ? "waiting" : "running"
          const subs = step.subs ?? []
          const reached = state === "done" || state === "running"
          const open = reached && subs.length > 0 && (opened[index] ?? state === "running")
          const shown = !open ? [] : state === "running" ? subs.slice(0, run.beats) : subs
          const last = index === steps.length - 1
          const label = (
            <>
              {step.mark}
              <span className="at__label">{step.label}</span>
            </>
          )
          return (
            <li key={index} className="at__step" data-state={state}>
              <div className="at__row">
                <span
                  className="at__rail"
                  data-up={index === 0 ? undefined : index <= run.at ? "on" : "off"}
                  data-down={last && shown.length === 0 ? undefined : index < run.at || shown.length > 0 ? "on" : "off"}
                >
                  <span className="at__node" data-ask={waits ? "" : undefined}>
                    {/* Both marks, one over the other: the tick comes in as the ring leaves */}
                    <span className="at__mark" data-on={state === "running" ? "" : undefined}>
                      <Ring />
                    </span>
                    <span className="at__mark" data-on={state === "done" ? "" : undefined}>
                      <Tick />
                    </span>
                  </span>
                </span>
                {reached && subs.length > 0 ? (
                  <button
                    type="button"
                    className="at__what"
                    aria-expanded={open}
                    onClick={() => setOpened((value) => ({ ...value, [index]: !open }))}
                  >
                    {label}
                  </button>
                ) : (
                  <span className="at__what">{label}</span>
                )}
                {state === "running" && step.doing ? <span className="at__doing">{step.doing}</span> : null}
                {step.approval && state !== "done" ? (
                  <button
                    type="button"
                    className="at__ask"
                    data-approved={approved ? "" : undefined}
                    disabled={approved}
                    onClick={() => {
                      dispatch({ type: "approve", index })
                      onApprove?.(index)
                    }}
                  >
                    {approved ? "Approved" : state === "waiting" ? "Approve" : "Approval"}
                  </button>
                ) : null}
                {state === "done" ? <span className="at__time">{step.took}</span> : null}
                {state === "running" ? <span className="at__time">{(run.beats + 1) * 2}s</span> : null}
              </div>
              {shown.map((sub, order) => {
                const first = order === 0
                const final = order === shown.length - 1
                // The work has passed this line: its dot is ticked and the rail below it is filled
                const passed = state === "done" || !final
                return (
                  <div key={sub.text} className="at__sub" data-latest={passed ? undefined : ""} data-passed={passed ? "" : undefined}>
                    <span className="at__branch">
                      <svg viewBox="0 0 36 26" fill="none" aria-hidden="true">
                        <path className="at__reached" d={first ? "M11 0C11 9 27 3 27 13" : "M27 0V13"} />
                        {final ? (
                          last ? null : (
                            <path className={passed ? "at__reached" : undefined} d="M27 13C27 23 11 17 11 26" />
                          )
                        ) : (
                          <path className="at__reached" d="M27 13V26" />
                        )}
                      </svg>
                      <span className="at__dot">{passed ? <Tick /> : null}</span>
                    </span>
                    <span className="at__subtext">{sub.text}</span>
                    {sub.detail ? <span className="at__detail">{sub.detail}</span> : null}
                  </div>
                )
              })}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

const css = `
.at{
  --at-card:#fff;--at-edge:rgb(0 0 0/.1);--at-chip:#f1f1f0;
  --at-ink:#18181a;--at-dim:#5f5f64;--at-faint:#a3a3a8;--at-rail:#d6d6d9;
  --at-blue:#1f7ae0;--at-amber:#b3621a;--at-size:15px;
  box-sizing:border-box;width:100%;max-width:27em;padding:1.1em 1.25em .9em;
  border:1px solid var(--at-edge);border-radius:1.3em;background:var(--at-card);color:var(--at-ink);
  font-family:var(--at-font,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif);
  font-size:min(var(--at-size),3.5vw);line-height:1.3;font-variant-numeric:tabular-nums;text-align:left;
}
.dark .at,.at[data-theme="dark"]{
  --at-card:#1e1e20;--at-edge:rgb(255 255 255/.09);--at-chip:#2a2a2d;
  --at-ink:#f2f2f3;--at-dim:#a1a1a6;--at-faint:#6b6b70;--at-rail:#3a3a3e;
  --at-blue:#4aa3f0;--at-amber:#f2a154;
}
.at svg{display:block;flex:none}
.at button{appearance:none;margin:0;border:0;background:none;font:inherit;color:inherit;text-align:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.at button:focus-visible{outline:.12em solid var(--at-blue);outline-offset:.12em}

.at__head{display:flex;align-items:center;gap:.9em;padding-bottom:.55em}
.at__title{flex:1;min-width:0;font-size:1.08em;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.at__agent{display:inline-flex;align-items:center;gap:.5em;flex:none;padding:.35em .7em;border-radius:.6em;background:var(--at-chip);color:var(--at-dim);white-space:nowrap}
.at__agent .at-mark{width:1.1em;height:1.1em;border:0;background:none}
.at__agent .at-mark img{width:100%;height:100%}
.at__count{flex:none;color:var(--at-faint)}

.at__list{list-style:none;margin:0;padding:0}
.at__row{display:flex;align-items:center;gap:.75em;min-height:2.9em}
.at__rail{position:relative;align-self:stretch;flex:none;width:2.2em;display:flex;align-items:center;justify-content:center}
.at__rail::before,.at__rail::after{content:"";position:absolute;left:50%;width:.12em;margin-left:-.06em;background:var(--at-rail);transition:background-color .4s}
.at__rail::before{top:0;bottom:calc(50% + .78em)}
.at__rail::after{top:calc(50% + .78em);bottom:0}
.at__rail:not([data-up])::before,.at__rail:not([data-down])::after{display:none}
.at__rail[data-up="on"]::before,.at__rail[data-down="on"]::after{background:var(--at-blue)}

.at__node{display:grid;place-items:center;box-sizing:border-box;width:1.55em;height:1.55em;border-radius:50%;color:var(--at-blue);transition:background-color .3s}
.at__node svg{width:1em;height:1em}
.at__node .at-spin{width:1.55em;height:1.55em}
.at__mark{grid-area:1/1;display:flex;opacity:0;transform:scale(.25);filter:blur(4px);will-change:transform;transition:opacity .2s cubic-bezier(.23,1,.32,1),transform .2s cubic-bezier(.23,1,.32,1),filter .2s cubic-bezier(.23,1,.32,1)}
.at__mark[data-on]{opacity:1;transform:none;filter:none}
.at__mark:not([data-on]) .at-spin{animation-play-state:paused}
.at__step[data-state="done"] .at__node{background:color-mix(in srgb,var(--at-blue) 24%,var(--at-card))}
.at__step[data-state="pending"] .at__node,.at__step[data-state="waiting"] .at__node{width:1em;height:1em;border:.12em solid var(--at-rail)}
.at__node[data-ask]{width:1.45em!important;height:1.45em!important;border:.13em dashed var(--at-amber)!important}
.at__step[data-state="waiting"] .at__node[data-ask]{animation:at-turn 6s linear infinite}
.at-spin{animation:at-turn .9s linear infinite}

.at__what{display:flex;align-items:center;gap:.75em;flex:1;min-width:0;padding:.3em .4em .3em 0;border-radius:.6em}
button.at__what:hover .at__label{color:var(--at-ink)}
.at__label{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--at-dim);transition:color .3s}
.at__step[data-state="running"] .at__label,.at__step[data-state="waiting"] .at__label{color:var(--at-ink)}
.at__step[data-state="pending"] .at__label{color:var(--at-faint)}
.at-mark{display:inline-flex;align-items:center;justify-content:center;flex:none;box-sizing:border-box;width:2.1em;height:2.1em;border-radius:50%;border:1px solid var(--at-edge);background:var(--at-card);transition:opacity .3s}
.at-mark img{display:block;width:1.05em;height:1.05em;object-fit:contain}
.at-mark img[data-for="dark"]{display:none}
.dark .at .at-mark img[data-for="dark"],.at[data-theme="dark"] .at-mark img[data-for="dark"]{display:block}
.dark .at .at-mark img[data-for="light"],.at[data-theme="dark"] .at-mark img[data-for="light"]{display:none}
.at__step[data-state="pending"] .at-mark{opacity:.55}

.at__doing{flex:none;color:var(--at-blue);animation:at-in .3s ease-out}
.at__time{flex:none;min-width:2.2em;color:var(--at-faint);text-align:right}
.at__ask{flex:none;padding:.3em .75em!important;border-radius:.55em;background:color-mix(in srgb,var(--at-amber) 18%,transparent)!important;color:var(--at-amber)!important;white-space:nowrap;transition:transform .15s,background-color .2s,opacity .2s}
.at__ask:hover{background:color-mix(in srgb,var(--at-amber) 28%,transparent)!important}
.at__ask:active{transform:scale(.95)}
.at__ask[data-approved]{background:none!important;color:var(--at-faint)!important;cursor:default}

.at__sub{display:flex;align-items:center;gap:.5em;height:2.6em;overflow:hidden;animation:at-sub .4s cubic-bezier(.22,1,.36,1)}
.at__branch{position:relative;flex:none;width:3.6em;height:2.6em}
.at__branch svg{width:3.6em;height:2.6em;overflow:visible}
.at__branch path{stroke:var(--at-rail);stroke-width:1.2;stroke-linecap:round;transition:stroke .4s}
.at__branch path.at__reached{stroke:var(--at-blue)}
.at__dot{position:absolute;left:2.7em;top:50%;box-sizing:border-box;width:.95em;height:.95em;margin:-.475em;border-radius:50%;border:.12em solid var(--at-rail);background:var(--at-card)}
.at__dot::after{content:"";position:absolute;inset:.17em;border-radius:50%;background:var(--at-rail)}
.at__sub[data-latest] .at__dot{border-color:var(--at-blue)}
.at__sub[data-passed] .at__dot{display:flex;align-items:center;justify-content:center;border:0;background:color-mix(in srgb,var(--at-blue) 24%,var(--at-card));color:var(--at-blue)}
.at__sub[data-passed] .at__dot::after{display:none}
.at__dot svg{width:.7em;height:.7em}
.at__sub[data-latest] .at__dot::after{background:var(--at-blue)}
.at__subtext{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--at-dim)}
.at__detail{flex:none;color:var(--at-faint);white-space:nowrap}

@keyframes at-turn{to{transform:rotate(360deg)}}
@keyframes at-in{from{opacity:0;transform:translateY(.3em)}}
@keyframes at-sub{from{height:0;opacity:0}}
@media (prefers-reduced-motion:reduce){
  .at-spin,.at__node[data-ask],.at__doing,.at__sub{animation:none!important}
  .at *{transition:none!important}
}
`
