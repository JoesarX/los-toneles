// Service worker source template. The real /sw.js is generated at build
// time by scripts/generate-sw.mjs, which substitutes __SW_VERSION__ with a
// per-deploy version (commit SHA or build timestamp) so every deploy gets
// a fresh cache namespace and installed PWAs actually update.
const CACHE_NAME = "los-toneles-__SW_VERSION__";
const OFFLINE_URL = "/offline";
// Network-only: never serve these from cache (auth, personal, or data-bearing).
const PRIVATE_PATHS = [
  "/admin",
  "/api",
  "/cart",
  "/login",
  "/orders",
  "/favorites",
  "/feedback",
];
const PRECACHE_URLS = [
  OFFLINE_URL,
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
];
// Cached public navigations older than this are not served offline.
const NAVIGATION_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const CACHED_AT_HEADER = "x-sw-cached-at";

const isPrivatePath = (pathname) =>
  PRIVATE_PATHS.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

const isStaticAsset = (pathname) =>
  pathname.startsWith("/_next/static/") ||
  /\.(?:css|js|png|jpg|jpeg|webp|svg|ico|woff2?)$/i.test(pathname);

const offlineResponse = async () =>
  (await caches.match(OFFLINE_URL)) ||
  new Response("Sin conexión. Revisa tu internet e intenta de nuevo.", {
    status: 503,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });

const withCachedAt = (response) => {
  const headers = new Headers(response.headers);
  headers.set(CACHED_AT_HEADER, String(Date.now()));
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
};

const isFreshNavigation = (response) => {
  const cachedAt = Number(response.headers.get(CACHED_AT_HEADER));
  return (
    Number.isFinite(cachedAt) && Date.now() - cachedAt <= NAVIGATION_MAX_AGE_MS
  );
};

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        // Precache best-effort: one missing URL must not fail installation.
        Promise.all(
          PRECACHE_URLS.map((url) =>
            cache.add(url).catch(() => undefined)
          )
        )
      )
    // NOTE: no skipWaiting() here. The updated worker waits until the
    // client confirms the update (SKIP_WAITING message from PwaRegister),
    // or immediately on first install (no controller to disrupt).
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  const isRscRequest =
    request.headers.get("RSC") === "1" ||
    request.headers.get("Next-Router-Prefetch") === "1" ||
    url.searchParams.has("_rsc");

  if (isRscRequest || isPrivatePath(url.pathname)) {
    if (request.mode === "navigate") {
      event.respondWith(fetch(request).catch(offlineResponse));
    }
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = withCachedAt(response.clone());
            caches
              .open(CACHE_NAME)
              .then((cache) => cache.put(request, copy))
              .catch(() => undefined);
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          // Serve the cached page only while fresh; stale pages (old
          // prices/menu) fall back to the offline page instead.
          return cached && isFreshNavigation(cached)
            ? cached
            : offlineResponse();
        })
    );
    return;
  }

  if (isStaticAsset(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) {
          return cached;
        }

        return fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches
              .open(CACHE_NAME)
              .then((cache) => cache.put(request, copy))
              .catch(() => undefined);
          }
          return response;
        });
      })
    );
  }
});
