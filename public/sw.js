/* Meals · service worker: la app abre sin conexión y las recetas vistas siguen disponibles.
   - Código (HTML/JS/CSS): red primero (siempre lo último) con copia de respaldo.
   - Fotos: copia primero, se refresca en segundo plano.
   - /api/recipes (solo lectura): red primero con copia de respaldo. El resto de la API nunca se guarda. */
const V = 'meals-v3', SHELL = V + '-shell', IMG = V + '-img', API = V + '-api';
const PRECACHE = ['/', '/css/app.css', '/js/theme.js', '/js/app.js', '/js/features.js', '/js/tour.js', '/manifest.webmanifest', '/img/logo-wordmark.png', '/img/icon-192.png'];

self.addEventListener('install', (e) => { e.waitUntil(caches.open(SHELL).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => !k.startsWith(V)).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', (e) => { if (e.data === 'clear-api') caches.delete(API); }); // al cerrar sesión no dejamos datos personales

const trim = async (name, max) => { const c = await caches.open(name), ks = await c.keys(); if (ks.length > max) await Promise.all(ks.slice(0, ks.length - max).map((k) => c.delete(k))); };
async function networkFirst(req, cacheName, fallbackUrl) {
  const c = await caches.open(cacheName);
  try { const r = await fetch(req); if (r.ok) c.put(req, r.clone()); return r; }
  catch { return (await c.match(req)) || (fallbackUrl && (await c.match(fallbackUrl))) || new Response(JSON.stringify({ error: 'Sin conexión' }), { status: 503, headers: { 'content-type': 'application/json' } }); }
}
async function staleWhileRevalidate(req, cacheName, max) {
  const c = await caches.open(cacheName), hit = await c.match(req);
  const net = fetch(req).then((r) => { if (r.ok) { c.put(req, r.clone()); trim(cacheName, max); } return r; }).catch(() => hit);
  return hit || net;
}
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.startsWith('/api/')) {
    if (/^\/api\/recipes(\/\d+)?$/.test(url.pathname)) e.respondWith(networkFirst(req, API));
    return;
  }
  if (/^\/(receta|recetas|robots\.txt|sitemap\.xml)(\/|$)/.test(url.pathname)) return; // páginas públicas para SEO: siempre del servidor
  if (req.mode === 'navigate') { e.respondWith(networkFirst(new Request('/'), SHELL, '/')); return; }
  if (/^\/(img\/recipes|uploads)\//.test(url.pathname)) { e.respondWith(staleWhileRevalidate(req, IMG, 400)); return; }
  if (/\.(js|css|png|webmanifest|svg|ico)$/.test(url.pathname)) e.respondWith(networkFirst(req, SHELL));
});
