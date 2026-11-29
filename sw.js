// Lanterne 1.2.2: only public, immutable application routes enter the offline cache.
const CACHE = "lanterne-v8";
const OLD_CACHES = new Set(["lanterne-v1", "lanterne-v2", "lanterne-v3", "lanterne-v4", "lanterne-v5", "lanterne-v6", "lanterne-v7"]);
const scope = new URL(self.registration.scope);
const routes = [
  "", "en/", "lire-sauvegarde-signal/", "en/read-signal-backup/", "sauvegarde-signal-android/",
  "en/signal-backup-android/", "sauvegarde-signal-iphone/", "en/signal-backup-iphone/",
  "sauvegarde-signal-desktop/", "en/signal-backup-desktop/", "restauration-signal-echouee/", "en/signal-restore-failed/",
  "formats-cles-sauvegarde-signal/", "en/signal-backup-formats-and-keys/",
  "lire-export-signal-jsonl/", "en/read-signal-jsonl-export/", "assets/guide-lanterne-demo.png", "assets/guide-lanterne-jsonl.png", "assets/exemple-jsonl/main.jsonl",
  "confidentialite/", "en/privacy/", "assets/style.css", "assets/lang.js", "assets/backup.js", "assets/app.js",
  "assets/icon.svg", "assets/fonts/bricolage.woff2", "manifest.webmanifest"
];
const allowed = new Map(routes.map(path => {
  const url = new URL(path, scope);
  return [url.pathname, { url: url.href, page: !path || path.endsWith("/") }];
}));
const headersAreSafe = response => response.status === 200 && !response.redirected &&
  response.headers.get("Cache-Control")?.split(",").some(item => item.trim() === "no-transform");
const typeIsSafe = (response, route) => {
  const html = response.headers.get("Content-Type")?.startsWith("text/html");
  return route.page ? Boolean(html) : !html;
};

self.addEventListener("install", event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  // A rejected install leaves the previous working service worker active.
  const staged = [];
  for (const route of allowed.values()) {
    const response = await fetch(route.url, { cache: "reload", credentials: "omit", redirect: "error" });
    if (!headersAreSafe(response) || !typeIsSafe(response, route)) throw new Error("Invalid offline response");
    staged.push([route.url, response]);
  }
  for (const [url, response] of staged) await cache.put(url, response);
  await self.skipWaiting();
})()));

self.addEventListener("activate", event => event.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(key => OLD_CACHES.has(key)).map(key => caches.delete(key)));
  await self.clients.claim();
})()));

self.addEventListener("fetch", event => {
  const request = event.request, url = new URL(request.url), route = allowed.get(url.pathname);
  if (request.method !== "GET" || request.headers.has("Range") || url.origin !== scope.origin || !route) return;
  if (!route.page && url.search) return;
  event.respondWith((async () => {
    try {
      return await fetch(request, { cache: "no-cache" });
    } catch {
      const cached = await (await caches.open(CACHE)).match(route.url);
      return cached || Response.error();
    }
  })());
});
