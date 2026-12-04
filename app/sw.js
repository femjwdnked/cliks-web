/* Cliks en el celular: guarda la app misma (sus pantallas, no tus datos) para que abra sin internet.
 * Tus clientes NO pasan por aquí: llegan cifrados del servidor de Cliks y se guardan cifrados aparte.
 * Siempre intenta traer la versión más nueva; si no hay internet, usa la que ya tenía. */
const CAJA = 'cliks-app-v6';
const PIEZAS = ['/app/', '/app/app.css', '/app/app.js', '/app/manifest.webmanifest',
  '/app/iconos/icono-192.png', '/app/iconos/apple-touch-icon.png', '/app/iconos/favicon-64.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CAJA).then((c) => c.addAll(PIEZAS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CAJA).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== self.location.origin || !u.pathname.startsWith('/app/')) return;
  // Sólo la página de la app se guarda como «la app»; abrir otro archivo de /app/ (p. ej. la licencia) no la reemplaza.
  if (r.mode === 'navigate' && u.pathname !== '/app/' && u.pathname !== '/app/index.html') return;
  const clave = r.mode === 'navigate' ? '/app/' : u.pathname;          // el código del QR (después del «#») nunca llega aquí
  e.respondWith((async () => {
    const caja = await caches.open(CAJA);
    try {
      // Una navegación no se puede volver a pedir con opciones extra (el navegador lo rechaza): se pide por su dirección.
      const red = await fetch(r.mode === 'navigate' ? r.url : r, { cache: 'no-cache' });
      if (red.ok) caja.put(clave, red.clone());
      return red;
    } catch (err) {
      return (await caja.match(clave)) || Response.error();
    }
  })());
});
