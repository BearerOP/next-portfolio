"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";

const TOAST_ID = "offline";

/**
 * Registers the service worker (public/sw.js) and tells it which route is on
 * screen, so every page a visitor opens can be opened again without a network.
 * Production only: in development a worker would serve stale files over hot reload.
 */
export function OfflineSupport() {
  const pathname = usePathname();

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;

    // After the page has settled: saving it is a second request for the same HTML
    const timer = window.setTimeout(() => {
      if (!navigator.onLine) return;
      navigator.serviceWorker.ready
        .then((registration) => registration.active?.postMessage({ type: "save-page", path: pathname }))
        .catch(() => {});
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  useEffect(() => {
    const offline = () =>
      toast("You are offline", {
        id: TOAST_ID,
        description: "Pages you have already opened still work.",
        duration: Infinity,
      });
    const online = () => toast.dismiss(TOAST_ID);

    if (!navigator.onLine) offline();
    window.addEventListener("offline", offline);
    window.addEventListener("online", online);
    return () => {
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", online);
    };
  }, []);

  return null;
}
