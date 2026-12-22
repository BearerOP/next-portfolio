"use client";

import { useCallback, useLayoutEffect, useState, type ReactNode } from "react";

/**
 * A choice the visitor made and the browser kept (the Projects view, the Craft index layout).
 *
 * The server cannot know it, so a choice read after React arrives changes the page under the
 * reader: on a slow connection the default layout is on screen for seconds, then swaps. Instead:
 *
 * 1. The script in `src/app/layout.tsx` copies the value from storage to `<html data-{key}>`
 *    before the first paint. Add the key to its list.
 * 2. `Saved` puts every version of the part that depends on the choice into the server's HTML,
 *    each in a `saved-{key}-{option}` wrapper.
 * 3. The rules under "Saved choices" in `globals.css` hide all but the saved one. Add a pair of
 *    selectors there for each option that is not the default.
 *
 * Once React is here the hook knows the value (read in a layout effect, so before the next
 * paint) and `Saved` renders that version alone.
 */
export interface SavedChoice<Value extends string> {
  key: string;
  options: readonly Value[];
  value: Value;
  /** False on the server and for the first render in the browser, while the value is still only in the HTML. */
  known: boolean;
  /** Changes the value without storing it, for a caller that wraps the change in a transition of its own. */
  set: (next: Value) => void;
  /** Stores the value, for the next visit and for the script's attribute. */
  store: (next: Value) => void;
  /** `set` and `store` together. */
  choose: (next: Value) => void;
}

/** `options[0]` is the default: what the page shows when nothing was saved. */
export function useSavedChoice<Value extends string>(key: string, options: readonly Value[]): SavedChoice<Value> {
  const [value, set] = useState<Value>(options[0]);
  const [known, setKnown] = useState(false);

  // A layout effect: the saved value is in place before the browser paints what React rendered
  useLayoutEffect(() => {
    try {
      const saved = window.localStorage.getItem(key);
      if (saved !== null && (options as readonly string[]).includes(saved)) set(saved as Value);
    } catch {
      // Storage blocked: the default is fine
    }
    setKnown(true);
    // The key and its options are fixed for the life of the component
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const store = useCallback(
    (next: Value) => {
      // Kept in step, so a version rendered again before React knows the value (a client-side visit) starts right
      document.documentElement.setAttribute(`data-${key}`, next);
      try {
        window.localStorage.setItem(key, next);
      } catch {
        // Storage blocked: the choice lasts for this visit only
      }
    },
    [key]
  );

  const choose = useCallback(
    (next: Value) => {
      set(next);
      store(next);
    },
    [store]
  );

  return { key, options, value, known, set, store, choose };
}

export interface SavedProps<Value extends string> {
  choice: SavedChoice<Value>;
  /** The part of the page for one value of the choice. */
  children: (value: Value) => ReactNode;
  /**
   * `swap` (default) is for content: each version keeps its own place in the tree, so the one on
   * screen is not rebuilt when React takes over (its pictures do not load twice), and choosing
   * another replaces it. `keep` is for a control that shows the choice (a `Segmented`): once
   * React knows the value there is one control that stays mounted, so its marker can slide.
   */
  mode?: "swap" | "keep";
}

/**
 * Renders the part of the page that depends on a saved choice. Until the value is known it
 * renders one version per option and CSS shows the saved one; after that, only that one.
 * The wrappers are `display: contents`, so they do not exist for layout.
 */
export function Saved<Value extends string>({ choice, children, mode = "swap" }: SavedProps<Value>) {
  if (choice.known && mode === "keep") {
    return (
      <div key="known" className="contents">
        {children(choice.value)}
      </div>
    );
  }
  return (
    <>
      {choice.options
        .filter((option) => !choice.known || option === choice.value)
        .map((option) => (
          <div key={option} className={choice.known ? "contents" : `contents saved-${choice.key}-${option}`}>
            {children(option)}
          </div>
        ))}
    </>
  );
}
