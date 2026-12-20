"use client";

import { useEffect } from "react";
import { withUtm } from "@/lib/utm";

/**
 * Tags every link that leaves the site with `utm_source=bearerop.in`, at the
 * moment it is used: a click, a middle click, or the context menu (so "Open in
 * new tab" and "Copy link" carry it too). One listener on the document, so a
 * link anywhere (a craft, a post, a card) is covered without being written
 * differently. Links opened from script use `withUtm` from `@/lib/utm`.
 */
export function OutboundUtm() {
  useEffect(() => {
    const tag = (event: Event) => {
      const link = (event.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement)) return;
      const next = withUtm(link.href);
      if (next !== link.href) link.href = next;
    };
    const events = ["pointerdown", "click", "auxclick", "contextmenu", "keydown"] as const;
    events.forEach((name) => document.addEventListener(name, tag, true));
    return () => events.forEach((name) => document.removeEventListener(name, tag, true));
  }, []);
  return null;
}
