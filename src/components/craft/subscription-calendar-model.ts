// subscription-calendar-model.ts
import { useCallback, useMemo, useState } from "react";
import type { Service } from "./subscription-calendar-services";

/** A subscription as you hand it over. */
export interface Subscription {
  /** The id of its service. */
  id: string;
  /** The day of the month it is charged on. */
  day: number;
  /** The first month it was charged in, as "2026-03". */
  since: string;
  /** This month's charge has been paid. Those of earlier months always have. */
  paid?: boolean;
}

/** Something that was done on the calendar. */
export interface SubscriptionEvent {
  type: "add" | "pay" | "cancel" | "keep";
  /** The id of the service. */
  id: string;
  /** The day it was done to, as "2026-12-15". */
  date: string;
}

export const sampleSubscriptions: readonly Subscription[] = [
  { id: "netflix", day: 7, since: "2026-03", paid: true },
  { id: "supabase", day: 11, since: "2026-08", paid: true },
  { id: "notion", day: 12, since: "2025-10" },
  { id: "spotify", day: 15, since: "2025-04" },
  { id: "linkedin", day: 24, since: "2026-10" },
  { id: "make", day: 27, since: "2026-07" },
  { id: "openai", day: 30, since: "2026-01" },
];

/** Dates and amounts. Months are counted from the one `today` is in, which is 0. */
export function createDates(today: string, currency: string, locale: string) {
  const [year, month, day] = today.split("-").map(Number);
  const amount = new Intl.NumberFormat(locale, { style: "currency", currency });
  const first = (m: number) => new Date(Date.UTC(year, month - 1 + m, 1));
  return {
    today: day,
    days: (m: number) => new Date(Date.UTC(year, month + m, 0)).getUTCDate(),
    /** Empty places before the first, in a week that starts on Sunday. */
    lead: (m: number) => first(m).getUTCDay(),
    name: (m: number, style: "short" | "long" = "long") => first(m).toLocaleString(locale, { month: style, timeZone: "UTC", calendar: "gregory" }),
    year: (m: number) => first(m).getUTCFullYear(),
    iso: (m: number, on: number) => `${first(m).toISOString().slice(0, 8)}${String(on).padStart(2, "0")}`,
    /** The place of a month like "2026-03". */
    place: (since: string) => {
      const [y, m] = since.split("-").map(Number);
      return (y - year) * 12 + m - month;
    },
    /** 1 to 7 January 2023 was a week from Sunday to Saturday. */
    week: Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2023, 0, 1 + i)).toLocaleString(locale, { weekday: "short", timeZone: "UTC" })),
    money: (value: number) => amount.format(value),
  };
}
export type Dates = ReturnType<typeof createDates>;

interface Sub {
  id: string;
  day: number;
  /** The first month it is charged in. */
  from: number;
  /** The first month it is not, once it is cancelled. */
  until: number | null;
}

/** One charge on the calendar. */
export interface Charge {
  id: string;
  service: Service;
  day: number;
  paid: boolean;
  /** The day it comes round again next month; `null` when it is cancelled by then. */
  nextDay: number | null;
  /** Cancelled, and this is the last month that was paid for. */
  ending: boolean;
  from: number;
}

const runsIn = (sub: Sub, m: number) => sub.from <= m && (sub.until === null || m < sub.until);

/** One charge a day: where two would meet, as at the end of a short month, the later one takes the nearest free day before. */
function settle(subs: readonly Sub[], m: number, days: number) {
  const taken = new Map<number, Sub>();
  const clamped = (sub: Sub) => Number(sub.day > days);
  for (const sub of subs.filter((one) => runsIn(one, m)).sort((a, b) => clamped(a) - clamped(b))) {
    const wanted = Math.min(sub.day, days);
    let day = wanted;
    while (day > 0 && taken.has(day)) day--;
    if (!day) for (day = wanted; taken.has(day); ) day++;
    if (day <= days) taken.set(day, sub);
  }
  return [...taken].sort(([a], [b]) => a - b);
}

interface State {
  subs: readonly Sub[];
  paid: ReadonlySet<string>;
}

/**
 * The subscriptions, and what can happen to them. Cancelling follows how it really goes: a month
 * that is paid for runs out first, one that is not is never charged.
 */
export function useSubscriptions(start: readonly Subscription[], services: readonly Service[], dates: Dates) {
  const [{ state, before }, setAll] = useState<{ state: State; before: State | null }>(() => ({
    state: {
      subs: start.map(({ id, day, since }) => ({ id, day, from: dates.place(since), until: null })),
      paid: new Set(start.filter((one) => one.paid).map(({ id }) => `${id}:0`)),
    },
    before: null,
  }));

  const change = useCallback((next: (now: State) => State) => {
    setAll(({ state: now }) => ({ state: next(now), before: now }));
  }, []);

  const settled = useCallback(
    (m: number, subs = state.subs) =>
      settle(
        subs.filter((sub) => services.some(({ id }) => id === sub.id)),
        m,
        dates.days(m)
      ),
    [state, services, dates]
  );
  const charges = useCallback(
    (m: number): Charge[] => {
      const next = new Map(settled(m + 1).map(([day, sub]) => [sub.id, day]));
      return settled(m).map(([day, sub]) => {
        const paid = m < 0 || state.paid.has(`${sub.id}:${m}`);
        return {
          id: sub.id,
          service: services.find(({ id }) => id === sub.id)!,
          day,
          nextDay: next.get(sub.id) ?? null,
          paid,
          ending: paid && sub.until === m + 1,
          from: sub.from,
        };
      });
    },
    [state, services, settled]
  );

  const actions = useMemo(
    () => ({
      pay: (id: string, m: number) => change((now) => ({ ...now, paid: new Set(now.paid).add(`${id}:${m}`) })),
      cancel: (id: string, m: number) =>
        change((now) => ({
          ...now,
          subs: now.subs
            .map((sub) => (sub.id === id && runsIn(sub, m) ? { ...sub, until: now.paid.has(`${id}:${m}`) ? m + 1 : m } : sub))
            .filter((sub) => sub.until === null || sub.until > sub.from),
        })),
      keep: (id: string, m: number) =>
        change((now) => ({
          ...now,
          subs: now.subs.filter((sub) => sub.id !== id || sub.from <= m).map((sub) => (sub.id === id && runsIn(sub, m) ? { ...sub, until: null } : sub)),
        })),
      /** A purchase: the first month is charged on the spot. */
      add: (id: string, day: number, m: number) =>
        change((now) => ({
          subs: [...now.subs.filter((sub) => sub.id !== id || sub.from < m), { id, day, from: m, until: null }],
          paid: new Set(now.paid).add(`${id}:${m}`),
        })),
    }),
    [change]
  );

  /** Takes the last change back. */
  const undo = () => {
    if (before) setAll({ state: before, before: null });
  };
  const total = (m: number) => charges(m).reduce((sum, charge) => sum + charge.service.price, 0);
  /** What is not subscribed to in month `m`. */
  const shop = (m: number) => {
    const taken = new Set(charges(m).map((charge) => charge.id));
    return services.filter(({ id }) => !taken.has(id));
  };
  /** Where something added on `day` of month `m` will be the month after, which may be taken. */
  const again = (id: string, day: number, m: number) =>
    settled(m + 1, [...state.subs.filter((sub) => sub.id !== id), { id, day, from: m, until: null }]).find(([, sub]) => sub.id === id)?.[0] ?? day;
  return { charges, total, shop, again, undo, ...actions };
}
