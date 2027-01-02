// Keeps a copy of the app so it opens without internet. Online, the newest files always win.
const CACHE = "log-book-maker-2";
const FILES = ["./", "manifest.webmanifest", "assets/css/neu.css", "assets/css/style.css", "assets/css/book.css", "assets/js/dataset.js", "assets/js/store.js", "assets/js/book.js", "assets/js/main.js", "assets/fonts/manrope.woff2", "assets/fonts/varela-round.woff2", "assets/fonts/remixicon.woff2", "assets/images/icon.svg", "assets/images/icon-192.png"];

self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy))); }
        return r;
      })
      .catch(async () => (await caches.match(e.request)) || (e.request.mode === "navigate" ? caches.match("./") : Response.error())),
  );
});
