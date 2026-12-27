// V меняй при каждом выпуске. Заменённой картинке давай новое имя: картинки хранятся постоянно
const V = 'apt-5', IMG = 'apt-img';
importScripts('plants.js', 'plants2.js', 'grow.js');
const FILES = ['./', 'index.html', 'style.css', 'plants.js', 'plants2.js', 'geo.js', 'grow.js', 'recipes.js', 'logic.js', 'app.js', 'manifest.json', 'vendor/leaflet.js', 'vendor/leaflet.css', 'icons/180.png', 'icons/192.png', 'icons/512.png', 'art/shop.webp', 'art/lin.webp', 'art/calm.webp', 'art/poison.webp', 'art/worry.webp', 'art/grump.webp'];
const PICS = [...POISON, ...PLANTS].flatMap(p => Array.from({ length: p.n }, (_, i) => `img/${p.id}-${i + 1}.jpg`)).concat(CROPS.filter(c => !c.ph).map(c => `img/c-${c.id}.jpg`));
async function pics() { const c = await caches.open(IMG); const a = PICS.slice(); await Promise.all(Array.from({ length: 6 }, async () => { let p; while (p = a.shift()) if (!await c.match(p)) await c.add(p).catch(() => {}); })); }
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('apt-') && n !== V && n !== IMG).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'pics') e.waitUntil(pics()); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const pic = u.pathname.includes('/img/');
  e.respondWith(caches.open(pic ? IMG : V).then(async c => {
    const r = await c.match(e.request, { ignoreSearch: true }); if (r) return r;
    const n = await fetch(e.request); if (pic && n.status === 200) c.put(e.request, n.clone()); return n;
  }));
});
