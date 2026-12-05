/* Cliks (cliks.mx): sólo para cuando NO hay internet.
 * Con internet no hace nada: todas las páginas llegan normal desde la red.
 * Sin internet, en vez del error de Safari («no estás conectado»), enseña una página de Cliks que lleva a la app del celular,
 * que sí abre sin internet con tus clientes guardados (esa tiene su propio guardián en /app/sw.js).
 * No guarda nada tuyo: sólo esa página y su ícono. */
const CAJA = 'cliks-sitio-v1';
const PIEZAS = ['/sin-internet.html', '/sin-internet.js', '/imagenes/favicon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CAJA).then((c) => c.addAll(PIEZAS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('cliks-sitio-') && k !== CAJA).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const r = e.request;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;
  if (u.pathname.startsWith('/app/')) return;                       // la app del celular se cuida sola
  if (u.pathname === '/sin-internet.js' || u.pathname === '/imagenes/favicon.png') {
    e.respondWith(fetch(r).catch(() => caches.match(u.pathname)));
    return;
  }
  if (r.mode !== 'navigate') return;
  e.respondWith(fetch(r).catch(async () => (await caches.match('/sin-internet.html')) || Response.error()));
});
