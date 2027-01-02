const VERSION = "dawnblades-v3.9.1";
const assets = [
  "./",
  "index.html",
  "game.js",
  "engine.js",
  "icons.js",
  "stage.js",
  "spell-effects.js",
  "style.css",
  "manifest.webmanifest",
  "bestiary.js",
  "boss-art.js",
  "battle-art.js",
  "backdrop.js",
  "monster-art.js",
  "combat-presentation.js",
  "pwa.js",
  "icon.png",
  "icon512.webp",
  "art/lora.woff",
  "art/dawn.webp",
  "art/nunito.woff",
];
for (const [type, n] of Object.entries({
  action: 3,
  sky: 12,
  h: 3,
  face: 3,
  m: 6,
}))
  for (let i = 0; i < n; i++) assets.push("art/" + type + i + ".webp");
for(let i=2;i<30;i++)if(i<5||i>=6)assets.push("art/beast"+i+".webp");
for(let id=0;id<30;id++)assets.push("art/anim"+id+".webp");
for(let id=0;id<3;id++)assets.push("art/ko"+id+".webp");
for(const id of [5,11,22,25,27,28,29])assets.push("art/boss"+id+".webp","art/bossface"+id+".webp");
const effects=["sword","star","claw","parry","vanish","coin","surge","roar"].map(n=>"audio/"+n+".mp3");
assets.push(...effects,...["parry","sword","star","claw","coin"].map(n=>"audio/"+n+".wav"));
const music=["title","journey","battle","rebirth"].map(n=>"audio/"+n+".mp3");
// v1 has no update control. Bootstrap those clients once. Future builds
// stay in the waiting state until the player chooses Update.
self.oninstall = (e) =>
  e.waitUntil(
    (async () => {
      const bootstrap = await caches.has("dawnblades-v1.0.0");
      const cache = await caches.open(VERSION);
      await cache.addAll(
        assets.map(
          (path) =>
            new Request(new URL(path, self.registration.scope), {
              cache: "reload",
            }),
        ),
      );
      // Optional music downloads must not prevent a playable offline update.
      await Promise.allSettled(music.map(path=>cache.add(new Request(new URL(path,self.registration.scope),{cache:"reload"}))));
      if (bootstrap) await self.skipWaiting();
    })(),
  );
self.onmessage = (e) => {
  if (e.data?.type === "ACTIVATE") e.waitUntil(self.skipWaiting());
};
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
      let file = await cache.match(e.request, { ignoreSearch: true });
      const range = e.request.headers.get("range");
      const relative=new URL(e.request.url).pathname.slice(new URL(self.registration.scope).pathname.length);
      if(!file && music.includes(relative)){
        try {
          const resp=await fetch(new Request(new URL(relative,self.registration.scope)));
          if(resp.ok){await cache.put(new URL(relative,self.registration.scope),resp.clone());file=resp;}
        }catch{}
      }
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
