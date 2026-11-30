"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const STORAGE_KEY = "visitor-id";
const ENDPOINT = "/api/insights";

/**
 * Reports each page view to /api/insights (see src/lib/insights.ts).
 *
 * What it sends: the path, and a random id kept in localStorage so a
 * returning browser counts as one visitor. Nothing else, and nothing at all
 * in development, on localhost, or when the browser sends Do Not Track.
 */
export function InsightsBeacon() {
  const pathname = usePathname();

  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (navigator.doNotTrack === "1" || /^(localhost|127\.)/.test(location.hostname)) return;

    let visitor: string;
    try {
      visitor = localStorage.getItem(STORAGE_KEY) ?? crypto.randomUUID();
      localStorage.setItem(STORAGE_KEY, visitor);
    } catch {
      // No storage (private mode, blocked): count nothing rather than a new visitor per page
      return;
    }

    const body = JSON.stringify({ visitor, path: pathname });
    const queued = navigator.sendBeacon?.(ENDPOINT, new Blob([body], { type: "application/json" }));
    if (!queued) {
      fetch(ENDPOINT, { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } }).catch(
        () => {}
      );
    }
  }, [pathname]);

  return null;
}
