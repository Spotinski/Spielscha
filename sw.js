/* Rechenrakete als Web-App: hält das Spiel auf dem Gerät bereit, damit es ohne Internet startet.
 * build.py setzt die Versionskennung ein. Ändert sich das Spiel, entsteht ein neuer Speicher
 * und der alte wird beim nächsten Start aufgeräumt. */

const CACHE = "rechenrakete-c4e5ff4455a0";
const FILES = ["./index.html", "./manifest.webmanifest", "./apple-touch-icon.png", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(FILES.map(f => new Request(f, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith("rechenrakete-") && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Zuerst aus dem Gerätespeicher antworten, im Hintergrund nach einer neuen Fassung schauen
self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const key = req.mode === "navigate" ? new URL("./index.html", self.registration.scope).href : req;
  const network = fetch(req).then(async res => {
    if (res && res.ok && res.type === "basic") {
      const cache = await caches.open(CACHE);
      await cache.put(key, res.clone());
    }
    return res;
  }).catch(() => null);
  event.waitUntil(network);
  event.respondWith(
    caches.match(key, { ignoreSearch: true }).then(hit => hit || network.then(res => res ||
      new Response("Die Rechenrakete ist gerade offline und noch nicht auf diesem Gerät gespeichert.",
        { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } })))
  );
});
