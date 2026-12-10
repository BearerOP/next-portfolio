/**
 * A default icon that follows the calendar without undoing a choice the user
 * made. Nothing here imports React or React Native, so it runs in a plain
 * Node script: step it through the days that matter before you ship it.
 *
 * The app may change the icon by itself, but only while the icon is still
 * the one the app put there. That needs three things remembered, and no more.
 */
export interface SeasonIconMemory<Id extends string> {
  /** The season the default was last applied for (the year it started in). */
  autoYear: number | null;
  /** The icon the app set itself. */
  autoSet: Id | null;
  /** The icon to put back when the season ends. */
  before: Id | null;
}

export const NO_SEASON_MEMORY = { autoYear: null, autoSet: null, before: null } as const;

export interface SeasonIconPlan<Id extends string> {
  /** The icon to switch to. Absent when only the memory changes. */
  icon?: Id;
  /** Save this in place of the old memory. */
  memory: SeasonIconMemory<Id>;
}

/**
 * An example calendar, in the phone's local time: a winter icon from
 * December 1 to the end of February, and a festive one from December 18 to
 * 25. Returns the icon for that day and the year its season started in, or
 * null out of season.
 */
export function winterIconFor(date: Date): { icon: "frost" | "festive"; year: number } | null {
  const month = date.getMonth();
  const day = date.getDate();
  if (month !== 11 && month > 1) return null;
  const year = month === 11 ? date.getFullYear() : date.getFullYear() - 1;
  const festive = month === 11 && day >= 18 && day <= 25;
  return { icon: festive ? "festive" : "frost", year };
}

/**
 * What to do about the icon today, or null for nothing.
 *
 * @param target     The season's icon for today, or null when out of season or switched off.
 * @param year       The year the season started in, or null with no target.
 * @param current    The icon on the device right now.
 * @param memory     What was saved the last time this returned a plan.
 * @param fallback   The icon to go back to if nothing was remembered.
 * @param isSeasonal Whether an icon is one of the seasonal ones.
 */
export function planSeasonIcon<Id extends string>(
  target: Id | null,
  year: number | null,
  current: Id,
  memory: SeasonIconMemory<Id>,
  fallback: Id,
  isSeasonal: (icon: Id) => boolean
): SeasonIconPlan<Id> | null {
  if (target === null || year === null) {
    // The season is over, or switched off: a seasonal icon gives way to the one from before
    if (!isSeasonal(current)) {
      return memory.autoYear === null ? null : { memory: { ...NO_SEASON_MEMORY } };
    }
    return { icon: memory.before ?? fallback, memory: { ...NO_SEASON_MEMORY } };
  }
  if (memory.autoYear !== year) {
    // The season's first day in this app: its icon becomes the default, once
    const before = isSeasonal(current) ? memory.before : current;
    const next = { autoYear: year, autoSet: target, before };
    return current === target ? { memory: next } : { icon: target, memory: next };
  }
  // Later in the same season: follow the calendar only while the icon is still the one the app set
  if (memory.autoSet !== null && memory.autoSet !== target && current === memory.autoSet) {
    return { icon: target, memory: { ...memory, autoSet: target } };
  }
  return null;
}
