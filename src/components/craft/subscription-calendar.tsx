// subscription-calendar.tsx
"use client";

import { AnimatePresence, LayoutGroup, MotionConfig, animate, motion, useIsPresent, useReducedMotion } from "motion/react";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  createDates,
  sampleSubscriptions,
  useSubscriptions,
  type Charge,
  type Dates,
  type Subscription,
  type SubscriptionEvent,
} from "./subscription-calendar-model";
import { sampleServices, type Service } from "./subscription-calendar-services";
import { play, type Cue } from "./subscription-calendar-sounds";

export type { Service, Subscription, SubscriptionEvent };

export interface SubscriptionCalendarProps {
  /** Today, as "2026-12-12". The calendar opens on its month, and that is as far back as it goes. Read once: for a new one, give it a new `key`. */
  today?: string;
  /** What is subscribed to at the start. The calendar keeps its own copy from then on. */
  subscriptions?: readonly Subscription[];
  /** Everything that can be subscribed to. */
  services?: readonly Service[];
  /** Something was added, paid, cancelled or kept. */
  onChange?: (event: SubscriptionEvent) => void;
  /** The last change was taken back. */
  onUndo?: (event: SubscriptionEvent) => void;
  currency?: string;
  locale?: string;
  /** `side` puts the month and the total beside the days, for a wide, low box. A narrow one stacks them anyway. */
  layout?: "stacked" | "side";
  /** No sound. A function is asked before each one, for a switch that lives elsewhere. */
  muted?: boolean | (() => boolean);
  /** `auto` is dark under a `.dark` class and light otherwise. */
  theme?: "auto" | "light" | "dark";
  /** The element of the month's name. */
  as?: "h2" | "h3" | "h4" | "p";
  className?: string;
  style?: CSSProperties;
}

const EASE = [0.22, 1, 0.36, 1] as const;
/** How a tile or a mark travels from one place to another. It arrives, and does not go past. */
const GLIDE = { type: "spring", duration: 0.4, bounce: 0 } as const;
/** How far ahead it turns, in months. */
const AHEAD = 11;
const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const coloursOf = ({ colour, ink, dark }: Service) =>
  ({ "--c": colour, "--i": ink, "--c-dark": dark?.colour ?? colour, "--i-dark": dark?.ink ?? ink }) as CSSProperties;

/**
 * A month of subscriptions. A day opens into its bill, to pay or to cancel, or into what can be
 * added. Only the empty shape stretches from the tile to the card and only the mark flies with it:
 * words are never scaled, they appear where they belong once the card is there.
 */
export function SubscriptionCalendar({
  today = "2026-12-12",
  subscriptions = sampleSubscriptions,
  services = sampleServices,
  onChange,
  onUndo,
  currency = "EUR",
  locale = "en-GB",
  layout = "stacked",
  muted = false,
  theme = "auto",
  as: Title = "h2",
  className = "",
  style,
}: SubscriptionCalendarProps) {
  // Months are counted from it, so it stays what it was
  const [start] = useState(today);
  const dates = useMemo(() => createDates(start, currency, locale), [start, currency, locale]);
  const subs = useSubscriptions(subscriptions, services, dates);
  /** Two calendars on one page must not send their tiles to each other. */
  const group = useId();
  const [month, setMonth] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [said, setSaid] = useState<{ text: string; undo?: boolean; key: number } | null>(null);
  /** The month that was turned to, for screen readers. */
  const [turned, setTurned] = useState("");
  const opener = useRef<HTMLElement | null>(null);
  /** Each opening is a new card: one still on its way out is never brought back half done. */
  const opening = useRef(0);
  const last = useRef<SubscriptionEvent | null>(null);
  const charges = subs.charges(month);
  const lead = dates.lead(month);
  const days = dates.days(month);
  const cells = Math.ceil((lead + days) / 7) * 7;

  const cue = (name: Cue) => {
    if (!(typeof muted === "function" ? muted() : muted)) play(name);
  };
  const say = (text: string, undo?: boolean) => setSaid({ text, undo, key: Date.now() });
  /** What to say once the dialog has gone: behind one, a message is not read out. */
  const later = useRef<string | null>(null);
  const tell = (type: SubscriptionEvent["type"], id: string, day: number) => {
    last.current = { type, id, date: dates.iso(month, day) };
    onChange?.(last.current);
  };
  const close = () => setOpen(null);
  const turn = (way: number) => {
    cue("whoosh");
    setSaid(null);
    const next = Math.min(AHEAD, Math.max(0, month + way));
    setMonth(next);
    setTurned(`${dates.name(next)} ${dates.year(next)}, ${dates.money(subs.total(next))}`);
  };

  return (
    <MotionConfig reducedMotion="user">
      <LayoutGroup id={group}>
        <style dangerouslySetInnerHTML={{ __html: css }} />
        <div className={`rc ${className}`} data-theme={theme} data-layout={layout} style={style}>
          <div className="rc__sheet">
            <div className="rc__head">
              <Title className="rc__month">
                {dates.name(month, "short")} <span>{dates.year(month)}</span>
              </Title>
              <button type="button" data-sound="none" className="rc__turn" aria-label="Previous month" disabled={month === 0} onClick={() => turn(-1)}>
                <Glyph name="left" size={20} />
              </button>
              <button type="button" data-sound="none" className="rc__turn" aria-label="Next month" disabled={month === AHEAD} onClick={() => turn(1)}>
                <Glyph name="right" size={20} />
              </button>
              <p className="rc__spend">
                Monthly spend
                <Money value={subs.total(month)} dates={dates} />
              </p>
            </div>
            <p className="rc__hush" role="status">
              {turned}
            </p>
            <ol className="rc__week" aria-hidden="true">
              {dates.week.map((day, i) => (
                <li key={i}>{day}</li>
              ))}
            </ol>
            <ul className="rc__days">
              {Array.from({ length: cells }, (_, i) => {
                const day = i - lead + 1;
                if (day < 1 || day > days) return <li key={`x${i}`} className="rc__none" />;
                const charge = charges.find((one) => one.day === day);
                // By its day, not its place: the same tile goes to where the day is next month
                return (
                  <li key={day}>
                    <motion.button
                      type="button"
                      data-sound="none"
                      layout="position"
                      whileTap={{ scale: 0.96 }}
                      transition={GLIDE}
                      className="rc__day"
                      aria-haspopup="dialog"
                      aria-current={month === 0 && day === dates.today ? "date" : undefined}
                      data-today={(month === 0 && day === dates.today) || undefined}
                      data-ending={charge?.ending || undefined}
                      aria-label={`${day} ${dates.name(month)}${charge ? `, ${charge.service.name}, ${dates.money(charge.service.price)}, ${charge.ending ? "cancelled, last month" : charge.paid ? "paid" : "to pay"}` : ", add a subscription"}`}
                      onClick={(event) => {
                        opener.current = event.currentTarget;
                        opening.current++;
                        cue("pop");
                        setSaid(null);
                        setOpen(day);
                      }}
                    >
                      <motion.span layoutId={`day-${day}`} transition={GLIDE} className="rc__shell" style={{ borderRadius: 16 }} />
                      {charge && (
                        <>
                          <motion.span layoutId={`mark-${charge.id}`} transition={GLIDE} className="rc__mark" style={coloursOf(charge.service)}>
                            <Mark service={charge.service} />
                          </motion.span>
                          <span className="rc__dot" data-paid={charge.paid || undefined} style={coloursOf(charge.service)}>
                            {charge.paid && <Glyph name={charge.ending ? "close" : "check"} size={10} weight={2.75} />}
                          </span>
                        </>
                      )}
                      {!charge && (
                        <span className="rc__add">
                          <Glyph name="plus" size={18} />
                        </span>
                      )}
                      <span className="rc__number">{String(day).padStart(2, "0")}</span>
                    </motion.button>
                  </li>
                );
              })}
            </ul>
            <div className="rc__said" role="status">
              <AnimatePresence mode="popLayout" initial={false}>
                {said ? (
                  <motion.p key={said.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25, ease: EASE }}>
                    {said.text}
                    {said.undo && (
                      <button
                        type="button"
                        data-sound="none"
                        onClick={() => {
                          const event = last.current;
                          if (!event) return;
                          last.current = null;
                          subs.undo();
                          cue("pop");
                          say("Undone");
                          onUndo?.(event);
                        }}
                      >
                        Undo
                      </button>
                    )}
                  </motion.p>
                ) : (
                  <motion.p key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25, ease: EASE }}>
                    Select a day to see its bill, or to add a subscription
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Told, as it closes, which marks have a tile to fly back to */}
          <AnimatePresence custom={charges.map(({ id }) => id)}>
            {open !== null && (
              <Sheet
                key={opening.current}
                day={open}
                month={month}
                charge={charges.find((one) => one.day === open)}
                shop={subs.shop(month)}
                dates={dates}
                cue={cue}
                onClose={close}
                onGone={() => {
                  opener.current?.focus({ preventScroll: true });
                  if (later.current) say(later.current, true);
                  later.current = null;
                }}
                onPay={(charge) => {
                  subs.pay(charge.id, month);
                  tell("pay", charge.id, charge.day);
                  cue("tear");
                }}
                onCancel={(charge) => {
                  subs.cancel(charge.id, month);
                  tell("cancel", charge.id, charge.day);
                  cue("whoosh");
                  later.current = charge.paid
                      ? `${charge.service.name} runs until ${charge.nextDay ?? charge.day} ${dates.name(month + 1)}, then stops`
                      : `${charge.service.name} cancelled. You save ${dates.money(charge.service.price * 12)} a year`;
                  close();
                }}
                onKeep={(charge) => {
                  subs.keep(charge.id, month);
                  tell("keep", charge.id, charge.day);
                  cue("coin");
                  later.current = `${charge.service.name} stays`;
                  close();
                }}
                onBuy={(service) => {
                  subs.add(service.id, open, month);
                  tell("add", service.id, open);
                  cue("coin");
                  later.current = `${service.name} added. ${dates.money(service.price)} paid, and again on ${subs.again(service.id, open, month)} ${dates.name(month + 1)}`;
                  close();
                }}
              />
            )}
          </AnimatePresence>
        </div>
      </LayoutGroup>
    </MotionConfig>
  );
}

function Mark({ service, size = 24 }: { service: Service; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d={service.path} />
    </svg>
  );
}

/** An amount that counts to its next value. */
function Money({ value, dates }: { value: number; dates: Dates }) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(value);
  const reduced = useReducedMotion();
  useEffect(() => {
    const write = (now: number) => {
      shown.current = now;
      if (ref.current) ref.current.textContent = dates.money(Math.abs(now));
    };
    if (reduced) return write(value);
    const run = animate(shown.current, value, { duration: 0.55, ease: EASE, onUpdate: write });
    return () => run.stop();
  }, [value, reduced, dates]);
  return <span ref={ref}>{dates.money(shown.current)}</span>;
}

const paths = {
  left: "M10 3 5 8l5 5",
  right: "m6 3 5 5-5 5",
  close: "m4 4 8 8m0-8-8 8",
  check: "m3.5 8.5 3 3 6-7",
  plus: "M8 3v10M3 8h10",
} as const;
function Glyph({ name, size = 16, weight = 1.75 }: { name: keyof typeof paths; size?: number; weight?: number }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}

/** Everything on the card but the mark: there once the card is, and gone before it goes. */
const words = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { delay: 0.18, duration: 0.2, ease: "easeOut" } },
  exit: { opacity: 0, transition: { duration: 0.04 } },
} as const;

/** A mark that goes back to its tile, or fades where it is when it has none. */
function FlyingMark({ service, size }: { service: Service; size: number }) {
  return (
    <motion.span
      layoutId={`mark-${service.id}`}
      transition={GLIDE}
      className="rc__mark"
      style={coloursOf(service)}
      variants={{ leave: (home: readonly string[] = []) => (home.includes(service.id) ? {} : { opacity: 0, transition: { duration: 0.1 } }) }}
      exit="leave"
    >
      <Mark service={service} size={size} />
    </motion.span>
  );
}

/** A day, opened. */
function Sheet({
  day,
  month,
  charge,
  shop,
  dates,
  cue,
  onClose,
  onGone,
  onPay,
  onCancel,
  onKeep,
  onBuy,
}: {
  day: number;
  month: number;
  charge?: Charge;
  shop: readonly Service[];
  dates: Dates;
  cue: (name: Cue) => void;
  onClose: () => void;
  onGone: () => void;
  onPay: (charge: Charge) => void;
  onCancel: (charge: Charge) => void;
  onKeep: (charge: Charge) => void;
  onBuy: (service: Service) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [justPaid, setJustPaid] = useState(false);
  const present = useIsPresent();
  // Asked when a hold is over, which may be after the card was closed
  const leaving = useRef(false);
  useBrowserLayoutEffect(() => {
    leaving.current = !present;
  }, [present]);
  /** It closes after one decision; a second press on its way out must not make another. */
  const decided = useRef(false);
  const once = (act: () => void) => {
    if (decided.current || leaving.current) return;
    decided.current = true;
    act();
  };
  // A modal dialog: over everything whatever box the calendar is in, the focus kept inside
  useBrowserLayoutEffect(() => {
    const element = dialog.current;
    if (!element?.open) element?.showModal();
    card.current?.focus({ preventScroll: true });
    // The page stays where it is behind it, and does not move over when its scrollbar goes
    const { style } = document.documentElement;
    const { overflow, paddingRight } = style;
    const lock = overflow !== "hidden";
    const bar = window.innerWidth - document.documentElement.clientWidth;
    if (lock) {
      style.overflow = "hidden";
      if (bar > 0) style.paddingRight = `${bar}px`;
    }
    return () => {
      if (lock) {
        style.overflow = overflow;
        style.paddingRight = paddingRight;
      }
      // Closed first: until then nothing outside it can take the focus
      element?.close();
      onGone();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, for as long as it is there
  }, []);
  useEffect(() => {
    if (!justPaid) return;
    const landed = window.setTimeout(() => cue("stamp"), 740);
    return () => window.clearTimeout(landed);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, as the receipt lands
  }, [justPaid]);
  const date = `${day} ${dates.name(month)}`;

  return (
    <dialog
      ref={dialog}
      className="rc__over"
      aria-label={charge ? `${charge.service.name}, ${date}` : `Add a subscription on ${date}`}
      // React passes both on to a dialog this one may be inside of, which would close too
      onCancel={(event) => {
        event.stopPropagation();
        event.preventDefault();
        onClose();
      }}
      onClose={(event) => {
        event.stopPropagation();
        // The event comes late: React's development checks close it and open it again before that
        if (!event.currentTarget.open) onClose();
      }}
    >
      <motion.div className="rc__dim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={onClose} />
      <div ref={card} tabIndex={-1} className="rc__card">
        <p className="rc__hush" role="status">
          {charge && justPaid && `${charge.service.name} paid. ${charge.nextDay ? `Next charge ${charge.nextDay} ${dates.name(month + 1)}` : "This was the last charge"}`}
        </p>
        {/* The receipt comes out from under the foot of the card */}
        {charge && justPaid && (
          <div className="rc__slot">
            <motion.div className="rc__paper" initial={{ y: "-100%" }} animate={{ y: 0 }} exit={{ y: "-100%", transition: { duration: 0.12, ease: "easeOut" } }} transition={{ duration: 0.6, ease: [0.3, 0.6, 0.4, 1] }}>
              <dl>
                <dt>
                  {charge.service.name} {charge.service.plan}
                </dt>
                <dd>{dates.money(charge.service.price)}</dd>
                <dt>{charge.nextDay ? "Next charge" : "Last charge"}</dt>
                <dd>{charge.nextDay ? `${charge.nextDay} ${dates.name(month + 1, "short")}` : `${day} ${dates.name(month, "short")}`}</dd>
              </dl>
              <motion.em initial={{ scale: 1.8, opacity: 0, rotate: -4 }} animate={{ scale: 1, opacity: 1, rotate: -9 }} transition={{ delay: 0.58, duration: 0.16, ease: [0.4, 0, 0.6, 1] }}>
                Paid
              </motion.em>
            </motion.div>
          </div>
        )}
        <motion.div layoutId={`day-${day}`} transition={GLIDE} className="rc__shell" style={{ borderRadius: 28 }} data-open="" />
        <div className="rc__in">
          <motion.div {...words} className="rc__top">
            <span>{date}</span>
            <button type="button" data-sound="none" className="rc__turn" aria-label="Close" onClick={onClose}>
              <Glyph name="close" size={18} />
            </button>
          </motion.div>
          {charge ? (
            <>
              <div className="rc__who">
                <FlyingMark service={charge.service} size={56} />
                <motion.div {...words} className="rc__name">
                  <div>
                    <p className="rc__title">{charge.service.name}</p>
                    <p>{charge.service.plan}</p>
                  </div>
                  <strong>{dates.money(charge.service.price)}</strong>
                </motion.div>
              </div>
              <motion.div {...words}>
                <History charge={charge} month={month} dates={dates} />
                <div className="rc__do">
                  {charge.ending ? (
                    <button type="button" data-sound="none" className="rc__pay" onClick={() => once(() => onKeep(charge))}>
                      Keep {charge.service.name}
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        data-sound="none"
                        className="rc__pay"
                        disabled={charge.paid}
                        onClick={() => {
                          if (!present) return;
                          setJustPaid(true);
                          onPay(charge);
                          // The button goes quiet, and would drop the focus outside the dialog
                          card.current?.focus({ preventScroll: true });
                        }}
                      >
                        {charge.paid ? "Paid" : `Pay ${dates.money(charge.service.price)}`}
                      </button>
                      <HoldButton cue={cue} onDone={() => once(() => onCancel(charge))}>Hold to cancel</HoldButton>
                    </>
                  )}
                </div>
              </motion.div>
            </>
          ) : (
            <>
              <motion.p {...words} className="rc__title">
                {shop.length ? "Add a subscription" : "Nothing left to add"}
              </motion.p>
              <ul className="rc__shop">
                {shop.map((service) => (
                  <li key={service.id}>
                    <button type="button" data-sound="none" aria-label={`${service.name}, ${dates.money(service.price)} a month`} onClick={() => once(() => onBuy(service))}>
                      <motion.i {...words} />
                      <FlyingMark service={service} size={28} />
                      <motion.span {...words}>
                        <b>{service.name}</b>
                        {dates.money(service.price)}
                      </motion.span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}

/** The last six months, and what they came to. */
function History({ charge, month, dates }: { charge: Charge; month: number; dates: Dates }) {
  const months = Array.from({ length: 6 }, (_, i) => month - 5 + i);
  const since = Math.max(0, month - charge.from + (charge.paid ? 1 : 0));
  return (
    <div className="rc__past">
      <ol aria-hidden="true">
        {months.map((m) => (
          <li key={m} data-on={(m >= charge.from && (m < month || charge.paid)) || undefined} style={coloursOf(charge.service)}>
            <i />
            {dates.name(m, "short")[0]}
          </li>
        ))}
      </ol>
      <p>{since ? `${dates.money(since * charge.service.price)} so far, over ${since} ${since === 1 ? "month" : "months"}` : "Nothing paid yet"}</p>
    </div>
  );
}

/** The key is still down when the dialog closes, and would press whatever gets the focus next. */
function swallowKey() {
  const stop = (event: KeyboardEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.type !== "keyup") return;
    window.removeEventListener("keydown", stop, true);
    window.removeEventListener("keyup", stop, true);
  };
  window.addEventListener("keydown", stop, true);
  window.addEventListener("keyup", stop, true);
}

/**
 * Cancelling takes a moment's holding, so it cannot be a slip. A short press asks for a second one
 * instead: a screen reader, a switch or a voice can press a button, but not hold it.
 */
function HoldButton({ children, cue, onDone }: { children: string; cue: (name: Cue) => void; onDone: () => void }) {
  const [held, setHeld] = useState(false);
  const [asked, setAsked] = useState(false);
  const askedAt = useRef(0);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (!asked) return;
    const over = window.setTimeout(() => setAsked(false), 5000);
    return () => window.clearTimeout(over);
  }, [asked]);
  const down = (byKey: boolean) => {
    if (held) return;
    setHeld(true);
    cue("tick");
    timer.current = window.setTimeout(() => {
      if (byKey) swallowKey();
      onDone();
    }, 900);
  };
  const up = () => {
    setHeld(false);
    window.clearTimeout(timer.current);
  };
  const tap = () => {
    if (!asked) {
      askedAt.current = performance.now();
      setAsked(true);
      // Not the second half of a double click
    } else if (performance.now() - askedAt.current > 400) onDone();
  };
  const isPress = (key: string) => key === "Enter" || key === " ";
  const words = asked ? "Press again" : children;
  return (
    <button
      type="button"
      data-sound="none"
      className="rc__hold"
      data-held={held || undefined}
      onPointerDown={(event) => event.button === 0 && down(false)}
      onPointerUp={up}
      onPointerLeave={up}
      onPointerCancel={up}
      onBlur={up}
      onContextMenu={(event) => event.preventDefault()}
      onClick={tap}
      // A key would press the button as well, and over and over while it is held
      onKeyDown={(event) => {
        if (!isPress(event.key)) return;
        event.preventDefault();
        if (!event.repeat) down(true);
      }}
      onKeyUp={(event) => {
        if (!isPress(event.key)) return;
        event.preventDefault();
        if (held) tap();
        up();
      }}
    >
      <span aria-hidden="true">{words}</span>
      <b aria-live="polite">{words}</b>
    </button>
  );
}

const css = `
.rc{--rc-ink:#0a0a0a;--rc-muted:#626262;--rc-faint:#8a8a8a;--rc-year:#767676;--rc-chip:#e7e7e7;--rc-line:#d4d4d4;--rc-tile:#fff;--rc-soft:#f4f4f4;--rc-softer:#ebebeb;--rc-off:#e6e6e6;--rc-hover:rgb(0 0 0 / .06);--rc-dim:rgb(235 235 235 / .78);--rc-edge:oklch(0 0 0 / .08);--rc-edge-lit:oklch(0 0 0 / .14);--rc-lift:0 1px 2px -1px oklch(0 0 0 / .06),0 2px 4px 0 oklch(0 0 0 / .04);--rc-high:0 24px 60px -16px oklch(0 0 0 / .28);--rc-stop:#b42318;--rc-stop-bg:#fdecec;--rc-stop-lit:#fbdcda;
  position:relative;container-type:inline-size;width:100%;color:var(--rc-ink);line-height:1.5;-webkit-font-smoothing:antialiased;-webkit-tap-highlight-color:transparent}
.rc[data-theme=dark],.dark .rc[data-theme=auto]{--rc-ink:#f4f4f5;--rc-muted:#a1a1a8;--rc-faint:#85858c;--rc-year:#8b8b92;--rc-chip:#26262a;--rc-line:#38383d;--rc-tile:#1c1c1f;--rc-soft:#29292d;--rc-softer:#333338;--rc-off:#36363b;--rc-hover:rgb(255 255 255 / .09);--rc-dim:rgb(8 8 10 / .72);--rc-edge:oklch(1 0 0 / .1);--rc-edge-lit:oklch(1 0 0 / .2);--rc-lift:0 0 0 0 transparent;--rc-high:0 24px 60px -16px oklch(0 0 0 / .7);--rc-stop:#ff9d94;--rc-stop-bg:#3a1d1c;--rc-stop-lit:#482321}
.rc *{box-sizing:border-box}
.rc button{font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer;touch-action:manipulation}
.rc button:focus-visible{outline:2px solid var(--rc-ink);outline-offset:2px}
.rc__sheet{max-width:38rem;margin:0 auto}
.rc__head{display:flex;align-items:center;margin-bottom:1.25rem}
.rc .rc__month{margin:0 .75rem 0 0;font-size:clamp(1.75rem,8cqi,2.75rem);font-weight:700;letter-spacing:-.04em;line-height:1;text-transform:uppercase;white-space:nowrap}
.rc__month span{color:var(--rc-year)}
.rc .rc__turn{display:grid;place-items:center;width:2.5rem;height:2.5rem;border-radius:50%;color:var(--rc-muted);transition:background-color .15s,opacity .15s,scale .15s ease-out}
.rc .rc__turn:disabled{opacity:.3;cursor:default}
.rc button:not(.rc__day):active:not(:disabled){scale:.96}
.rc .rc__spend{margin:0 0 0 auto;text-align:right;font-size:.9375rem;color:var(--rc-muted);line-height:1.3;white-space:nowrap}
.rc__spend span{display:block;font-size:1.625rem;font-weight:600;letter-spacing:-.03em;color:var(--rc-ink);font-variant-numeric:tabular-nums}
.rc ol,.rc ul{margin:0;padding:0;list-style:none}
.rc__week,.rc__days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:.5rem}
.rc .rc__week{margin-bottom:.625rem}
.rc__week li{padding:.3125rem 0;border-radius:99px;background:var(--rc-chip);color:var(--rc-muted);text-align:center;font-size:.75rem;font-weight:600;letter-spacing:.06em;text-transform:uppercase}
.rc__days>li{aspect-ratio:1;border-radius:16px}
.rc__none{border:1px dashed var(--rc-line)}
.rc .rc__day{position:relative;display:block;width:100%;height:100%;border-radius:16px}
.rc__shell{position:absolute;inset:0;border:1px solid transparent;background:var(--rc-tile);box-shadow:0 0 0 1px var(--rc-edge),var(--rc-lift);transition:box-shadow .15s ease-out}
.rc__shell[data-open]{box-shadow:0 0 0 1px var(--rc-edge),var(--rc-high)}
.rc__day .rc__mark{position:absolute;left:50%;top:18%;margin-left:-12px}
.rc__mark{position:relative;display:block;flex:none;line-height:0;color:var(--k,var(--c))}
.rc__mark svg{display:block}
.rc__dot{background:var(--k,var(--c));color:var(--n,var(--i))}
.rc[data-theme=dark] :is(.rc__mark,.rc__dot,.rc__past li),.dark .rc[data-theme=auto] :is(.rc__mark,.rc__dot,.rc__past li){--k:var(--c-dark);--n:var(--i-dark)}
.rc__number{position:absolute;left:0;right:0;bottom:12%;text-align:center;font-size:clamp(.75rem,2.6cqi,1rem);color:var(--rc-muted);font-variant-numeric:tabular-nums}
.rc__day[data-today] .rc__number{color:var(--rc-ink);font-weight:700}
.rc__dot{position:absolute;top:8%;right:8%;display:grid;place-items:center;width:.5rem;height:.5rem;border-radius:50%}
.rc__dot[data-paid]{width:1rem;height:1rem;top:5%;right:5%}
.rc__day[data-ending] .rc__mark{filter:grayscale(1);opacity:.45}
.rc__day[data-ending] .rc__dot{background:#6b6b6b;color:#fff}
.rc__add{position:absolute;left:0;right:0;top:20%;display:grid;place-items:center;color:var(--rc-faint);opacity:0;scale:.7;transition:opacity .15s ease-out,scale .2s ease-out}
.rc__day:focus-visible .rc__add{opacity:1;scale:1}
.rc .rc__hush{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.rc__said{min-height:3.25rem;padding-top:1rem;font-size:.875rem;text-align:center;color:var(--rc-muted)}
.rc__said p{margin:0;text-wrap:balance}
.rc .rc__said button{margin-left:.5rem;padding:.375rem .75rem;border-radius:99px;background:var(--rc-ink);color:var(--rc-tile);font-weight:500;transition:scale .15s ease-out}
.rc__over{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:1rem;border:0;background:none;color:inherit;overflow:hidden auto;overscroll-behavior:contain}
.rc__over[open]{display:flex}
.rc__over::backdrop{background:none}
.rc__dim{position:fixed;inset:0;background:var(--rc-dim);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.rc__card{position:relative;z-index:2;flex:none;width:min(100%,25rem);margin:auto}
.rc__card:focus{outline:none}
.rc__in{position:relative;padding:1.25rem 1.5rem 1.5rem}
.rc__top{display:flex;align-items:center;justify-content:space-between;margin:-.25rem -.625rem 1rem 0;font-size:.9375rem;color:var(--rc-muted)}
.rc .rc__title{margin:0;font-size:1.375rem;font-weight:600;letter-spacing:-.025em;line-height:1.2;color:var(--rc-ink);overflow-wrap:anywhere}
.rc__who,.rc__name{display:flex;align-items:center;gap:1rem}
.rc__name{flex:1;min-width:0}
.rc__who p{margin:.125rem 0 0;color:var(--rc-muted);font-size:.9375rem}
.rc__who strong{margin-left:auto;font-size:1.5rem;font-weight:600;letter-spacing:-.03em;font-variant-numeric:tabular-nums}
.rc__past{margin:1.5rem 0;font-size:.875rem;color:var(--rc-muted)}
.rc__past ol{display:grid;grid-template-columns:repeat(6,1fr);gap:.375rem;margin-bottom:.625rem;text-align:center;font-size:.75rem}
.rc__past i{display:block;height:.5rem;margin-bottom:.375rem;border-radius:99px;background:var(--rc-off);transition:background-color .3s}
.rc__past li[data-on] i{background:var(--k,var(--c))}
.rc__past p{margin:0}
.rc__do{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:.5rem}
.rc .rc__pay,.rc .rc__hold{position:relative;height:3rem;border-radius:14px;overflow:hidden;font-size:.9375rem;font-weight:500;transition:background-color .15s,scale .15s ease-out;user-select:none;-webkit-user-select:none}
.rc .rc__pay{background:linear-gradient(#333,#111);color:#fff;box-shadow:inset 0 1px 0 rgb(255 255 255 / .18),0 1px 2px rgb(0 0 0 / .3)}
.rc .rc__pay:disabled{background:var(--rc-softer);color:var(--rc-muted);box-shadow:none;cursor:default}
.rc .rc__hold{background:var(--rc-stop-bg);color:var(--rc-stop)}
.rc__hold b{font-weight:inherit}
.rc__hold span{position:absolute;inset:0;display:grid;place-items:center;background:#d92d20;color:#fff;clip-path:inset(0 100% 0 0);transition:clip-path .2s ease-out}
.rc__hold[data-held] span{clip-path:inset(0);transition:clip-path .9s linear}
.rc .rc__shop{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.5rem;margin:1rem -.5rem -.5rem}
.rc .rc__shop button{position:relative;display:grid;justify-items:center;width:100%;padding:.875rem 0 .75rem;border-radius:16px;font-size:.8125rem;transition:scale .15s ease-out}
.rc__shop i{position:absolute;inset:0;border-radius:inherit;background:var(--rc-soft);transition:background-color .15s}
.rc__shop span:last-child{position:relative;margin-top:.625rem;color:var(--rc-muted);line-height:1.35;font-variant-numeric:tabular-nums}
.rc__shop b{display:block;color:var(--rc-ink);font-weight:500}
.rc__slot{position:absolute;left:1.5rem;right:1.5rem;top:calc(100% - 1px);overflow:hidden}
.rc__paper{position:relative;color:#1a1a1a;padding:1.25rem 1.25rem 1.75rem;background:#fffdf7;font-family:var(--rc-mono,ui-monospace),Menlo,monospace;font-size:.8125rem;box-shadow:inset 0 14px 12px -12px rgb(0 0 0 / .22);--z:conic-gradient(from -45deg at bottom,#0000,#000 1deg 89deg,#0000 90deg) 50%/12px 100%;-webkit-mask:var(--z);mask:var(--z)}
.rc__paper dl{display:grid;grid-template-columns:1fr auto;gap:.375rem 1rem;margin:0}
.rc__paper dd{margin:0;text-align:right}
.rc__paper em{position:absolute;left:62%;top:50%;margin:-1.375rem 0 0 -2.75rem;padding:.25rem .625rem;border:3px solid #15803d;border-radius:8px;color:#15803d;font-style:normal;font-weight:700;font-size:1.25rem;letter-spacing:.08em;text-transform:uppercase;mix-blend-mode:multiply}
.rc[data-theme=dark] .rc__pay:not(:disabled),.dark .rc[data-theme=auto] .rc__pay:not(:disabled){background:linear-gradient(#fff,#dcdce0);color:#0a0a0a;box-shadow:inset 0 1px 0 #fff,0 1px 2px rgb(0 0 0 / .5)}
@media (hover:hover){.rc .rc__turn:hover:not(:disabled){background:var(--rc-hover)}.rc__day:hover .rc__add{opacity:1;scale:1}.rc__shop button:hover i{background:var(--rc-softer)}.rc__day:hover .rc__shell{box-shadow:0 0 0 1px var(--rc-edge-lit),var(--rc-lift)}.rc .rc__hold:hover{background:var(--rc-stop-lit)}}
@container (max-width:30rem){.rc__day .rc__mark{margin-left:-9px;top:14%}.rc__day .rc__mark svg{width:18px;height:18px}.rc__number{bottom:8%}.rc__dot{width:.375rem;height:.375rem}.rc__dot[data-paid]{width:.75rem;height:.75rem;top:3%;right:3%}.rc__week,.rc__days{gap:.3125rem}.rc__week li{font-size:.625rem}.rc .rc__spend{font-size:.8125rem}.rc__spend span{font-size:1.25rem}.rc .rc__month{margin-right:.25rem}}
@container (max-width:20.5rem){.rc .rc__month{font-size:1.5rem}.rc .rc__sheet .rc__turn{width:2.25rem}.rc__day .rc__mark{margin-left:-7px;top:12%}.rc__day .rc__mark svg{width:14px;height:14px}.rc__number{bottom:3%}}
/* Beside the days: the month and the total in a column of their own, what was said under them */
@container (min-width:34rem){
.rc[data-layout=side] .rc__sheet{display:grid;grid-template-columns:minmax(10.5rem,1fr) minmax(0,29rem);grid-template-rows:auto auto 1fr;column-gap:1.5rem;max-width:46rem}
.rc[data-layout=side] .rc__head{grid-row:2;flex-wrap:wrap;align-content:start;margin:0}
.rc[data-layout=side] .rc__month{width:100%;margin:0 0 .5rem;font-size:2.25rem}
.rc[data-layout=side] .rc__turn:first-of-type{margin-left:-.625rem}
.rc[data-layout=side] .rc__spend{width:100%;margin:1.5rem 0 0;text-align:left}
.rc[data-layout=side] .rc__week{grid-column:2}
.rc[data-layout=side] .rc__days{grid-column:2;grid-row:2/4;gap:.375rem}
.rc[data-layout=side] .rc__day .rc__mark{margin-left:-10px;top:13%}
.rc[data-layout=side] .rc__day .rc__mark svg{width:20px;height:20px}
.rc[data-layout=side] .rc__number{bottom:8%;font-size:.8125rem}
.rc[data-layout=side] .rc__said{grid-column:1;grid-row:3;align-self:end;padding:0;text-align:left}
.rc[data-layout=side] .rc__said button{display:block;margin:.5rem 0 0}}
@media (max-width:30rem){.rc__who .rc__mark svg{width:44px;height:44px}.rc__paper em{left:66%;font-size:1rem}}
@media (max-width:22.5rem){.rc .rc__shop{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (prefers-reduced-motion:reduce){.rc *{transition-duration:.01s!important}}
`;
