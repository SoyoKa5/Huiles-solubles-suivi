/* Service worker : l'appli fonctionne sans connexion et se met à jour quand le réseau revient. */
const VERSION = 'huiles-solubles-v6';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('huiles-solubles-') && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const putInCache = (req, res) => {
  if (res && (res.ok || res.type === 'opaque')) {
    const copy = res.clone();
    caches.open(VERSION).then((c) => c.put(req, copy));
  }
  return res;
};

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Les sous-dossiers (ex. usicalc/) sont d'autres applis, avec leur propre service worker.
  const base = new URL('./', self.location).pathname;
  if (url.origin === self.location.origin && url.pathname.startsWith(base) && url.pathname.slice(base.length).includes('/')) return;

  // Page de l'appli : réseau d'abord (pour les mises à jour), copie locale hors connexion.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req, { cache: 'no-cache' }) // toujours redemandée au serveur : pas de page périmée du cache navigateur
        .then((res) => putInCache('./index.html', res))
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Fichiers de l'appli et polices : copie locale d'abord, réseau sinon.
  const sameOrigin = url.origin === self.location.origin;
  const font = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (sameOrigin || font) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => putInCache(req, res)).catch(() => hit))
    );
  }
});
