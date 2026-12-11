// Offline support. Registered by src/components/offline-support.tsx, in production only.
//
// Pages         network first; the copy saved on the last visit when the network fails,
//               and /offline when there is no copy.
// /_next/static saved on first use and served from the cache after that (the file names
//               carry a hash, so a file never changes).
// Images, fonts served from the cache at once and refreshed in the background.
// Read-only API network first, the last answer when the network fails.
// Video        the whole clip is saved the first time it plays, then served from the cache,
//               in the byte ranges the player asks for. Each saved clip is checked against
//               the server once per visit, and saved again if the file was replaced.
// Everything else (audio, POST, other origins) is left to the browser.
//
// Bump VERSION to throw away every cache on the next visit.
const VERSION = "v2";
const PAGES = `pages-${VERSION}`;
const STATIC = `static-${VERSION}`;
const ASSETS = `assets-${VERSION}`;
const DATA = `data-${VERSION}`;
const MEDIA = `media-${VERSION}`;
const CACHES = [PAGES, STATIC, ASSETS, DATA, MEDIA];

const OFFLINE = "/offline";
const LIMITS = { [PAGES]: 60, [STATIC]: 400, [ASSETS]: 200, [DATA]: 20, [MEDIA]: 16 };

// GET endpoints whose last answer is still worth showing. "Now playing" is left out:
// an old answer would name a song that stopped long ago.
const SAVED_API = ["/api/github/contributions", "/api/visitors", "/api/insights"];

/** Drops the oldest entries once a cache is over its limit. */
async function trim(name) {
  const cache = await caches.open(name);
  const keys = await cache.keys();
  const extra = keys.length - LIMITS[name];
  for (let index = 0; index < extra; index++) await cache.delete(keys[index]);
}

async function save(name, key, response) {
  const cache = await caches.open(name);
  await cache.put(key, response);
  await trim(name);
}

/** A page's own address in the cache: its path, without the query string. */
const pageKey = (url) => url.origin + url.pathname;

/** The hashed files (scripts, styles, fonts) a page's HTML asks for. */
const staticFiles = (html) => [...new Set(html.match(/\/_next\/static\/[^"'\\\s)<>]+/g) ?? [])];

/**
 * Saves a page and the hashed files it needs, so it opens offline even when the
 * browser loaded those files before this worker was in control.
 */
async function savePage(path) {
  const url = new URL(path, self.location.origin);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  const response = await fetch(url.pathname, { credentials: "same-origin" });
  const type = response.headers.get("content-type") ?? "";
  if (!response.ok || response.redirected || !type.includes("text/html")) return;

  const html = await response.clone().text();
  await save(PAGES, pageKey(url), response);

  const cache = await caches.open(STATIC);
  await Promise.all(
    staticFiles(html).map(async (file) => {
      if (await cache.match(file)) return;
      try {
        const asset = await fetch(file);
        if (asset.ok) await cache.put(file, asset);
      } catch {
        // One missing file must not stop the rest
      }
    })
  );
  await trim(STATIC);
}

self.addEventListener("install", (event) => {
  event.waitUntil(savePage(OFFLINE).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => !CACHES.includes(name)).map((name) => caches.delete(name))))
      .then(() => self.clients.claim())
  );
});

// The page tells the worker which route is on screen. Moving between routes inside the
// app never makes a page request, so without this only the first page would be saved.
self.addEventListener("message", (event) => {
  if (event.data?.type !== "save-page" || typeof event.data.path !== "string") return;
  event.waitUntil(savePage(event.data.path).catch(() => {}));
});

async function page(request) {
  const url = new URL(request.url);
  try {
    const response = await fetch(request);
    if (response.ok && !response.redirected) await save(PAGES, pageKey(url), response.clone());
    return response;
  } catch {
    const cache = await caches.open(PAGES);
    const saved = (await cache.match(pageKey(url), { ignoreVary: true })) ?? (await cache.match(OFFLINE, { ignoreVary: true }));
    return saved ?? Response.error();
  }
}

async function cacheFirst(request) {
  const saved = await caches.match(request, { ignoreVary: true });
  if (saved) return saved;
  const response = await fetch(request);
  if (response.ok) await save(STATIC, request, response.clone());
  return response;
}

async function staleWhileRevalidate(event) {
  const { request } = event;
  const saved = await caches.match(request, { ignoreVary: true });
  const fresh = fetch(request).then(async (response) => {
    if (response.ok) await save(ASSETS, request, response.clone());
    return response;
  });
  if (!saved) return fresh;
  event.waitUntil(fresh.catch(() => {}));
  return saved;
}

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response.ok) await save(DATA, request, response.clone());
    return response;
  } catch {
    return (await caches.match(request, { ignoreVary: true })) ?? Response.error();
  }
}

/** Clips being saved right now, so one clip is not downloaded twice at once. */
const saving = new Set();

function saveClip(url) {
  if (saving.has(url)) return Promise.resolve();
  saving.add(url);
  // Past the browser's own cache, which may still hold the file this one replaced
  return fetch(url, { cache: "no-cache" })
    .then((response) => (response.status === 200 ? save(MEDIA, url, response) : undefined))
    .catch(() => {})
    .finally(() => saving.delete(url));
}

/** Clips already compared with the server since this worker started. */
const checked = new Set();

/** What tells one version of a file from the next: its tag, or failing that its length. */
const stamp = (headers) => headers.get("etag") ?? headers.get("content-length");

/**
 * A clip can be replaced at the same address (a new recording under the old
 * name). Without this the saved copy would be served for good, and a player
 * holding parts of both files shows nothing.
 */
async function checkClip(url, saved) {
  if (checked.has(url)) return;
  checked.add(url);
  try {
    const head = await fetch(url, { method: "HEAD", cache: "no-store" });
    if (!head.ok || stamp(head.headers) === stamp(saved.headers)) return;
    const cache = await caches.open(MEDIA);
    await cache.delete(url);
    await saveClip(url);
  } catch {
    // Offline: the saved copy is all there is
  }
}

/** The part of a saved clip that a `Range: bytes=…` header asks for, as a 206 answer. */
async function slice(saved, range) {
  const blob = await saved.blob();
  const [, from, to] = /bytes=(\d*)-(\d*)/.exec(range) ?? [];
  if (from === undefined || (from === "" && to === "")) return new Response(blob, { headers: saved.headers });

  const start = from === "" ? Math.max(0, blob.size - Number(to)) : Number(from);
  const end = from !== "" && to !== "" ? Math.min(Number(to), blob.size - 1) : blob.size - 1;
  if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${blob.size}` } });

  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: {
      "Content-Type": saved.headers.get("content-type") ?? "video/mp4",
      "Content-Range": `bytes ${start}-${end}/${blob.size}`,
      "Content-Length": String(end - start + 1),
      "Accept-Ranges": "bytes",
    },
  });
}

async function clip(event) {
  const { request } = event;
  const range = request.headers.get("range");
  const saved = await caches.match(request.url, { ignoreVary: true });
  if (saved) {
    event.waitUntil(checkClip(request.url, saved));
    return range ? slice(saved, range) : saved;
  }

  // Not saved yet: let the player's own request through, and fetch the whole clip beside it
  event.waitUntil(saveClip(request.url));
  return fetch(request);
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(page(request));
    return;
  }

  if (url.pathname.startsWith("/videos/")) {
    event.respondWith(clip(event));
    return;
  }

  // Other media asks for byte ranges; the browser handles those
  if (request.headers.has("range") || request.destination === "video" || request.destination === "audio") return;

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(request));
    return;
  }

  if (SAVED_API.includes(url.pathname)) {
    event.respondWith(networkFirst(request));
    return;
  }

  if (request.destination === "image" || request.destination === "font") {
    event.respondWith(staleWhileRevalidate(event));
  }
});
