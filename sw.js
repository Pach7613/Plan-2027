const CACHE = 'plan2027-v1';
const CHART = 'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js';
const SHELL = ['./', './manifest.json', './icon-192.png', './icon-512.png', CHART];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Solo borra cachés antiguas de esta app (github.io comparte origen entre repositorios)
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('plan2027-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function save(key, res) {
  if (res.ok || res.type === 'opaque') (await caches.open(CACHE)).put(key, res.clone());
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const page = req.mode === 'navigate';
  const key = page ? './' : req;

  if (url.origin === location.origin) {
    // Network-first: siempre lo último de GitHub, con la copia guardada como respaldo
    e.respondWith(
      fetch(req.url, { cache: 'no-cache' })
        .then(res => res.ok ? save(key, res) : caches.match(key).then(c => c || res))
        .catch(() => caches.match(key).then(c => c || Response.error()))
    );
  } else if (/cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)\.com/.test(url.host)) {
    // Librería y fuentes: primero caché
    e.respondWith(caches.match(req).then(c => c || fetch(req).then(res => save(req, res))));
  }
});
