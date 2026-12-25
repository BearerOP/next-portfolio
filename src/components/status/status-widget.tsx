"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

const ORIGIN = "https://avadhi.bearerop.in";

/** Close to the widget's real height with one service, so the panel does not jump when it reports in. */
const RESERVED_HEIGHT = 197;

/**
 * Avadhi's status widget for one status page, in a frame.
 *
 * It is the same frame Avadhi's own `embed.js` would insert. It is written out
 * here instead because that script places itself once, where its tag is, and
 * this one has to follow the site's theme and survive navigation: the theme is
 * passed in the address, and the frame's height comes from the message the
 * widget posts about itself (only that message, only from Avadhi).
 */
export function StatusWidget({ slug, title }: { slug: string; title: string }) {
  const { resolvedTheme } = useTheme();
  // The theme is only known in the browser; until then the box is held open, empty.
  const [mounted, setMounted] = useState(false);
  const [height, setHeight] = useState(RESERVED_HEIGHT);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== ORIGIN) return;
      const data = event.data as { type?: unknown; slug?: unknown; height?: unknown } | null;
      if (data?.type !== "avadhi:status-height" || data.slug !== slug) return;
      const next = Number(data.height);
      if (next > 0 && next < 5000) {
        setHeight(next);
        setLoaded(true);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [slug]);

  const theme = resolvedTheme === "light" ? "light" : "dark";

  return (
    <div className="relative" style={{ height }}>
      <div
        aria-hidden="true"
        className={`absolute inset-0 bg-fill-strong transition-opacity duration-300 ${
          loaded ? "opacity-0" : "animate-pulse"
        }`}
      />
      {mounted && (
        <iframe
          // A new theme is a new document, so the frame is replaced, not navigated.
          key={theme}
          src={`${ORIGIN}/embed/${slug}?theme=${theme}`}
          title={title}
          scrolling="no"
          // The widget's document declares no colour scheme. A frame whose scheme
          // differs from its document's gets an opaque backdrop from the browser,
          // which would show as white corners around the card on the dark sheet.
          style={{ colorScheme: "light" }}
          className={`absolute inset-0 block size-full transition-opacity duration-300 ${
            loaded ? "opacity-100" : "opacity-0"
          }`}
        />
      )}
    </div>
  );
}
