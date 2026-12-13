const CACHE_NAME = "roxy-v8-glass-study-cache-v1";
const ASSETS = [
  "./",
  "./index.html",
  "./glass.css",
  "./app.js",
  "./engine.js",
  "./curriculum.js",
  "./study-library.js",
  "./mindmaps.js",
  "./coverage-audit.json",
  "./manifest.json",
  "./icon.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
