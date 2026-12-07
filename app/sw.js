/* Cliks en el celular: guarda la app misma (sus pantallas, no tus datos) para que abra sin internet.
 * Tus clientes NO pasan por aquí: llegan cifrados del servidor de Cliks y se guardan cifrados aparte.
 * Siempre intenta traer la versión más nueva; si no hay internet, usa la que ya tenía. */
const CAJA = 'cliks-app-v10';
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


// ───────────── Avisos (1.44) ─────────────
// Al servidor de Cliks sólo le llega un «toque» vacío (Web Push sin contenido). Aquí, en este celular, se baja el resumen
// cifrado, se abre con la llave que ya está guardada y se arma el texto: «Ferretería San José salió negativa».
// Siempre se muestra un aviso (así lo piden Apple y Google); si algo falla, uno general.
const LOCAL = self.location.hostname === '127.0.0.1' || self.location.hostname === 'localhost';
const SERVIDOR = LOCAL ? 'http://127.0.0.1:8799' : 'https://servidor-licencias-37nv.onrender.com';
const ICONO = '/app/iconos/icono-192.png';

function cosa(clave, valor) {
  return new Promise((ok, no) => {
    const r = indexedDB.open('cliks', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('cosas');
    r.onerror = () => no(r.error);
    r.onsuccess = () => {
      const t = r.result.transaction('cosas', valor === undefined ? 'readonly' : 'readwrite'), s = t.objectStore('cosas');
      const q = valor === undefined ? s.get(clave) : s.put(valor, clave);
      t.oncomplete = () => { r.result.close(); ok(q.result); };
      t.onerror = () => { r.result.close(); no(t.error); };
    };
  });
}
const deB64 = (x) => Uint8Array.from(atob(x), (c) => c.charCodeAt(0));
async function abrirResumen(c, p) {
  const llave = c.llave instanceof CryptoKey ? c.llave : await crypto.subtle.importKey('raw', deB64(c.llaveCruda), { name: 'AES-GCM' }, false, ['decrypt']);
  const aad = new TextEncoder().encode(`cliks-resumen-v1|${c.correo}|${p.version}`);
  const claro = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deB64(p.nonce), additionalData: aad, tagLength: 128 }, llave, deB64(p.cifrado));
  return JSON.parse(new TextDecoder().decode(claro));
}
const nombre = (x) => String(x.nombre || x.rfc).slice(0, 60);
function estadoDe(r) {
  const neg = [], efirma = [];
  for (const x of r.clientes || []) {
    if ((x.opinion || {}).resultado === 'Negativo') neg.push(x.rfc);
    if (Number.isInteger(x.efirma_dias)) for (const u of [15, 0]) if (x.efirma_dias <= u) efirma.push(`${x.rfc}|${u}`);
  }
  return { neg, efirma, generado: r.generado || null };
}
function mensaje(r, antes, tipos) {
  const clientes = (r.clientes || []).filter((x) => x && x.rfc), ahora = estadoDe(r);
  const nuevas = clientes.filter((x) => (x.opinion || {}).resultado === 'Negativo' && !(antes && antes.neg.includes(x.rfc)))
    .sort((a, b) => String(b.opinion.fecha || '').localeCompare(String(a.opinion.fecha || '')));
  if (tipos.includes('negativa') && nuevas.length) {
    const x = nuevas[0];
    return { titulo: nuevas.length === 1 ? 'Opinión negativa' : `${nuevas.length} opiniones negativas`, rfc: x.rfc,
      cuerpo: nuevas.length === 1 ? `${nombre(x)} salió negativa. Toca para verla.` : `${nombre(x)} y ${nuevas.length - 1} más salieron negativas.` };
  }
  const porVencer = clientes.filter((x) => Number.isInteger(x.efirma_dias) && [15, 0].some((u) => x.efirma_dias <= u && !(antes && antes.efirma.includes(`${x.rfc}|${u}`))))
    .sort((a, b) => a.efirma_dias - b.efirma_dias);
  if (tipos.includes('efirma') && porVencer.length) {
    const x = porVencer[0], d = x.efirma_dias;
    return { titulo: d < 0 ? 'e.firma vencida' : 'e.firma por vencer', rfc: x.rfc,
      cuerpo: d < 0 ? `La e.firma de ${nombre(x)} ya venció.` : d === 0 ? `La e.firma de ${nombre(x)} vence hoy.` : `La e.firma de ${nombre(x)} vence en ${d} ${d === 1 ? 'día' : 'días'}.` };
  }
  if (tipos.includes('descarga') && (!antes || antes.generado !== ahora.generado)) {
    const n = clientes.length, neg = clientes.filter((x) => (x.opinion || {}).resultado === 'Negativo').length;
    return { titulo: 'Descarga del día lista', rfc: '',
      cuerpo: `${n} ${n === 1 ? 'cliente revisado' : 'clientes revisados'}${neg ? `, ${neg} con opinión negativa` : ', todo en orden'}. Toca para verlos.` };
  }
  return null;
}
async function avisar() {
  let m = null;
  try {
    const c = await cosa('cuenta'), pref = (await cosa('avisos')) || { tipos: [] };
    if (c && c.correo && c.secreto) {
      const r = await fetch(SERVIDOR + '/sincronizacion/resumen/bajar', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ correo: c.correo, token_celular: c.secreto }), cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (r.ok) {
        const p = await r.json();
        if (!p.vacio) {
          const res = await abrirResumen(c, p);
          m = mensaje(res, await cosa('aviso-base'), Array.isArray(pref.tipos) ? pref.tipos : []);
          await cosa('aviso-base', estadoDe(res));
        }
      }
    }
  } catch (e) { m = null; }
  m = m || { titulo: 'Cliks', cuerpo: 'Hay novedades de tus clientes. Toca para verlas.', rfc: '' };
  return self.registration.showNotification(m.titulo, { body: m.cuerpo, icon: ICONO, badge: '/app/iconos/favicon-64.png', lang: 'es-MX',
    tag: 'cliks-' + (m.rfc || 'novedades'), data: { rfc: m.rfc } });
}
self.addEventListener('push', (e) => { e.waitUntil(avisar()); });
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const rfc = String((e.notification.data || {}).rfc || '');
  const ok = /^[A-Za-z0-9&Ññ]{10,14}$/.test(rfc);
  e.waitUntil((async () => {
    const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of ventanas) {
      if (new URL(w.url).pathname.startsWith('/app/')) { if (ok) w.postMessage({ abrir: rfc }); return w.focus(); }
    }
    return self.clients.openWindow('/app/' + (ok ? '#cliente=' + encodeURIComponent(rfc) : ''));
  })());
});
