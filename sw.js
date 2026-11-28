// Offline support: precache the app shell and all card images; stale-while-revalidate for the rest.
const V = 'tarot-v2';
const CORE = ["./", "index.html", "manifest.webmanifest", "css/style.css", "js/app.js", "js/astro.js", "js/config.js", "js/couple.js", "js/data.js", "js/engine.js", "js/fx.js", "js/learn.js", "js/lessons.js", "js/look.js", "js/photo.js", "js/share.js", "js/spreads.js", "js/tts.js", "img/back.svg", "img/favicon.png", "img/icon-192.png", "img/icon-512.png", "img/icon-maskable.png", "img/logo-full.webp", "img/logo-mark.png"];
const CARDS = ["cards/c01.webp", "cards/c02.webp", "cards/c03.webp", "cards/c04.webp", "cards/c05.webp", "cards/c06.webp", "cards/c07.webp", "cards/c08.webp", "cards/c09.webp", "cards/c10.webp", "cards/c11.webp", "cards/c12.webp", "cards/c13.webp", "cards/c14.webp", "cards/m00.webp", "cards/m01.webp", "cards/m02.webp", "cards/m03.webp", "cards/m04.webp", "cards/m05.webp", "cards/m06.webp", "cards/m07.webp", "cards/m08.webp", "cards/m09.webp", "cards/m10.webp", "cards/m11.webp", "cards/m12.webp", "cards/m13.webp", "cards/m14.webp", "cards/m15.webp", "cards/m16.webp", "cards/m17.webp", "cards/m18.webp", "cards/m19.webp", "cards/m20.webp", "cards/m21.webp", "cards/p01.webp", "cards/p02.webp", "cards/p03.webp", "cards/p04.webp", "cards/p05.webp", "cards/p06.webp", "cards/p07.webp", "cards/p08.webp", "cards/p09.webp", "cards/p10.webp", "cards/p11.webp", "cards/p12.webp", "cards/p13.webp", "cards/p14.webp", "cards/s01.webp", "cards/s02.webp", "cards/s03.webp", "cards/s04.webp", "cards/s05.webp", "cards/s06.webp", "cards/s07.webp", "cards/s08.webp", "cards/s09.webp", "cards/s10.webp", "cards/s11.webp", "cards/s12.webp", "cards/s13.webp", "cards/s14.webp", "cards/w01.webp", "cards/w02.webp", "cards/w03.webp", "cards/w04.webp", "cards/w05.webp", "cards/w06.webp", "cards/w07.webp", "cards/w08.webp", "cards/w09.webp", "cards/w10.webp", "cards/w11.webp", "cards/w12.webp", "cards/w13.webp", "cards/w14.webp"];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE).then(() => c.addAll(CARDS).catch(() => {}))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const font = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (u.origin !== location.origin && !font) return;
  const img = font || /\/(cards|img)\//.test(u.pathname);
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    if (img && hit) return hit; // images and fonts: cache first
    try { // app code: network first, so a new version shows up right away
      const r = await fetch(e.request);
      if (r.ok || r.type === 'opaque') c.put(e.request, r.clone());
      return r;
    } catch { return hit || (e.request.mode === 'navigate' ? c.match('index.html') : Response.error()); }
  }));
});
