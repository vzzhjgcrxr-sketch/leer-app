/* =========================================================
   Service worker: zorgt dat de app ook zonder internet werkt.

   Werkwijze ("eerst netwerk"):
   - Is er internet? Dan wordt de nieuwste versie opgehaald en bewaard.
   - Geen internet? Dan wordt de laatst bewaarde versie gebruikt.
   Zo krijgen de kinderen updates vanzelf, en werkt de app ook in de auto.
   ========================================================= */

const CACHE = 'leer-app';
const BESTANDEN = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './rekenen.js',
  './procenten.js',
  './topo-data.js',
  './topo.js',
  './logica.js',
  './spellen.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BESTANDEN)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (e) => {
  const verzoek = e.request;
  if (verzoek.method !== 'GET' || new URL(verzoek.url).origin !== location.origin) return;

  e.respondWith(
    fetch(verzoek)
      .then((antwoord) => {
        const kopie = antwoord.clone();
        caches.open(CACHE).then((c) => c.put(verzoek, kopie));
        return antwoord;
      })
      .catch(() => caches.match(verzoek, { ignoreSearch: true }))
  );
});
