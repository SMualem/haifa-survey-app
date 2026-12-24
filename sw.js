// Service worker: keeps the app working without reception.
// When changing files, bump the cache name (v2, v3, ...).
const CACHE = 'haifa-early-v15';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;               // sending to the office always goes to the network
  const url = new URL(req.url);
  if (url.origin !== location.origin) {           // fonts + pdf.js: cache first
    if (/fonts\.(googleapis|gstatic)\.com$|^cdn\.jsdelivr\.net$|^cdnjs\.cloudflare\.com$/.test(url.hostname)) { // + pdf.js (הצגת דוחות) + Leaflet (מפת הגשרים)
      e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
        const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); return res;
      })));
    }
    return;
  }
  // the app itself: network first (to get updates), cache when there is no reception
  e.respondWith(
    Promise.race([
      fetch(req).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); return res; }),
      new Promise((_, rej) => setTimeout(rej, 4000))
    ]).catch(() => caches.match(req).then(r => r || caches.match('index.html')))
  );
});
