const VERSION = "dawnblades-v1.0.0";
const assets = [
  "./",
  "index.html",
  "game.js",
  "engine.js",
  "icons.js",
  "stage.js",
  "style.css",
  "manifest.webmanifest",
  "morning.mp3",
  "icon.png",
  "icon512.webp",
  "art/lora.woff",
  "art/nunito.woff",
];
for (const [type, n] of Object.entries({ sky: 4, h: 3, face: 3, m: 6 }))
  for (let i = 0; i < n; i++) assets.push("art/" + type + i + ".webp");
self.oninstall = (e) =>
  e.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => cache.addAll(assets))
      .then(() => self.skipWaiting()),
  );
self.onactivate = (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("dawnblades-") && k !== VERSION)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
self.onfetch = (e) => {
  if (
    e.request.method !== "GET" ||
    !e.request.url.startsWith(self.registration.scope)
  )
    return;
  e.respondWith(
    caches.open(VERSION).then(async (cache) => {
      const file = await cache.match(e.request, { ignoreSearch: true });
      const range = e.request.headers.get("range");
      if (file && range) {
        const parts = /^bytes=(\d+)-(\d*)$/.exec(range);
        if (parts) {
          const bytes = await file.arrayBuffer(),
            a = Number(parts[1]),
            b = parts[2]
              ? Math.min(+parts[2], bytes.byteLength - 1)
              : bytes.byteLength - 1;
          return new Response(bytes.slice(a, b + 1), {
            status: 206,
            headers: {
              "Content-Range": "bytes " + a + "-" + b + "/" + bytes.byteLength,
              "Content-Length": String(b - a + 1),
              "Content-Type": file.headers.get("content-type"),
              "Accept-Ranges": "bytes",
            },
          });
        }
      }
      return file || fetch(e.request);
    }),
  );
};
