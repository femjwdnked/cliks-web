/* Cliks en el celular (cliks.mx/app).
 *
 * Ves a tus clientes desde el celular, sin instalar nada de las tiendas: es una página que se agrega a la pantalla de
 * inicio. Sólo para VER: el celular no entra al SAT, no descarga nada y nunca tiene tu e.firma.
 *
 * Cómo se conecta con la computadora (igual que la app de celular que ya estaba planeada):
 *   - En la computadora, Cliks → Configuración → Celular muestra un código QR: «CLIKS1:<llave>.<secreto>.<correo>».
 *   - La LLAVE abre el resumen cifrado. Viaja sólo dentro del QR (después del «#» del enlace, que el navegador nunca
 *     manda a ningún servidor) y se guarda aquí, en este celular, sin poder sacarla de nuevo.
 *   - El SECRETO es con lo que este celular le pide al servidor de Cliks el resumen. El servidor sólo guarda su huella.
 *   - El servidor guarda el resumen ya cifrado por la computadora (AES-256-GCM). No puede leerlo.
 * Lo que trae el resumen: nombre y RFC de cada cliente, si su opinión salió positiva o negativa y cuándo, la fecha de
 * su constancia, cuándo vence su e.firma y si está marcado como favorito. Nunca: e.firma ni contraseñas.
 * 1.44: también la última opinión y constancia en PDF, cifradas igual (sólo la computadora y este celular las abren);
 * un candado con código de 4 números y Face ID; y avisos en el celular (Cliks sólo manda un «toque» vacío).
 */
(() => {
'use strict';

// ───────────── Constantes ─────────────
const LOCAL = location.hostname === '127.0.0.1' || location.hostname === 'localhost';
// Sólo le habla al servidor de Cliks: un código QR falso no puede mandar este celular a otro lado.
const SERVIDOR = LOCAL ? 'http://127.0.0.1:8799' : 'https://servidor-licencias-37nv.onrender.com';
const PREFIJO = 'CLIKS1:';
const CORREO_AYUDA = 'contacto@cliks.mx';
const DIA = 864e5;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const fecha = (d) => `${d.getDate()} ${MESES[d.getMonth()]} ${d.getFullYear()}`;
const fechaCorta = (d) => `${d.getDate()} ${MESES[d.getMonth()]}`;
const hora = (d) => `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
const hoy0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const soloDia = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const diasHasta = (d) => (d ? Math.round((soloDia(d) - hoy0()) / DIA) : null);
const enDias = (n) => new Date(hoy0().getTime() + n * DIA);
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const escapar = (t) => String(t).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const norm = (x) => String(x).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));

// "2026-11-28 08:24:58" o "2026-12-30" (hora de la computadora) → fecha local.
function deFecha(t) {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(String(t || ''));
  return m ? new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)) : null;
}
// "hoy a las 8:24", "ayer a las 8:24", "el 3 nov a las 8:24"
function cuandoFue(d) {
  if (!d) return '';
  const k = -diasHasta(d);
  if (k === 0) return `hoy a las ${hora(d)}`;
  if (k === 1) return `ayer a las ${hora(d)}`;
  return `el ${d.getFullYear() === new Date().getFullYear() ? fechaCorta(d) : fecha(d)}`;
}

const UA = navigator.userAgent;
const ES_IOS = /iPhone|iPad|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const ES_ANDROID = /Android/.test(UA);
const instalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

const SIMBOLO = '<svg viewBox="-104 -104 208 208" aria-hidden="true"><g fill="#2f6fed" stroke="#2f6fed" stroke-width="3" stroke-linejoin="round"><path d="M-16.6-100H16.6L9.5 0 16.6 100H-16.6L-9.5 0Z"/><path transform="rotate(60)" d="M-16.6-100H16.6L9.5 0 16.6 100H-16.6L-9.5 0Z"/><path transform="rotate(120)" d="M-16.6-100H16.6L9.5 0 16.6 100H-16.6L-9.5 0Z"/></g></svg>';
const s = (d, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const PIN = '<path d="M15 3l6 6-2.5 1-3.6 3.6.6 4.4-1.5 1.5-4-4L5 20.5 3.5 19l4.9-5L4.5 10 6 8.5l4.4.6L14 5.5z"/>';
const IC = {
  buscar: s('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>', 2.2),
  atras: s('<path d="M15 5l-7 7 7 7"/>', 2.4),
  borrarTecla: s('<path d="M9 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6-7z"/><path d="M12.5 9.5l5 5M17.5 9.5l-5 5"/>', 1.9),
  // 1.41: e.firma verificada (el SAT la aceptó y está vigente; lo calcula la computadora).
  sello: `<svg class="sello" viewBox="0 0 24 24" role="img" aria-label="e.firma verificada"><g fill="#2f6fed"><circle cx="12" cy="12" r="8.6"/>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<circle cx="${(12 + 7.6 * Math.cos(i * Math.PI / 4)).toFixed(2)}" cy="${(12 + 7.6 * Math.sin(i * Math.PI / 4)).toFixed(2)}" r="3.7"/>`).join('')}</g><path d="m7.9 12.4 2.8 2.8 5.4-6" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  ancla: `<svg class="ancla" viewBox="0 0 24 24" fill="currentColor" aria-label="Favorito">${PIN}</svg>`,
  persona: s('<circle cx="12" cy="8" r="3.6"/><path d="M5 20c.8-3.8 3.6-6 7-6s6.2 2.2 7 6"/>', 1.9),
  doc: s('<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/>'),
  compartir: s('<path d="M12 3v12M7.5 7.5L12 3l4.5 4.5"/><path d="M6 11H5v10h14V11h-1"/>', 1.9),
  alerta: s('<path d="M12 3.8L2.8 19.6h18.4z"/><path d="M12 10v4.3"/><path d="M12 17h.01"/>', 2),
  ok: s('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 2.4),
  llave: s('<circle cx="8" cy="15" r="3.8"/><path d="M10.8 12.2L19 4M15.5 7.5l2.2 2.2M13.3 9.7l2 2"/>', 2),
  candado: s('<path d="M12 3l7 3v5.5c0 4.4-3 8-7 9.5-4-1.5-7-5.1-7-9.5V6z"/><path d="M9 12l2.2 2.2L15.5 10"/>', 2),
  sobre: s('<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="M4.5 7.5l7.5 5.5 7.5-5.5"/>', 1.9),
  abajo: s('<path d="M7 10l5 5 5-5"/>', 2),
  reloj: s('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', 1.9),
  mas: s('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/>', 1.9),
  salir: s('<path d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14"/><path d="M10 16l-4-4 4-4M6 12h10"/>', 1.9),
  cerrar: s('<path d="M6 6l12 12M18 6L6 18"/>', 2.4),
  papel: s('<path d="M6 3h8l4 4v14H6z"/><path d="M9 12h6M9 16h4"/>', 1.9),
  flecha: '<svg class="flecha" viewBox="0 0 8 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 1.5L6.5 7l-5 5.5"/></svg>',
  hoy: s('<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/>', 1.8),
  clientes: s('<circle cx="9" cy="8.5" r="3.3"/><path d="M3 19.5c.7-3.3 3.2-5 6-5s5.3 1.7 6 5"/><circle cx="17" cy="9.5" r="2.6"/><path d="M16.5 14.6c2.3.2 4 1.7 4.5 4.4"/>', 1.8),
  campana: s('<path d="M6 10a6 6 0 0 1 12 0c0 4.5 1.6 6 2.2 6.6H3.8C4.4 16 6 14.5 6 10z"/><path d="M10 19.5a2.2 2.2 0 0 0 4 0"/>', 1.9),
  imss: s('<path d="M4 20.5h16M5.5 20.5V10M18.5 20.5V10M9.5 20.5V10M14.5 20.5V10"/><path d="M3.5 9.5L12 4l8.5 5.5z"/>', 1.8),
  copiar: s('<rect x="9" y="9" width="11.5" height="11.5" rx="2.5"/><path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5"/>', 1.8),
  estrella: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"/></svg>',
  cara: s('<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M9 9.5v1M15 9.5v1M12 9.5v3.5h-1M9.5 15.5c1.5 1.2 3.5 1.2 5 0"/>', 1.8),
  huella: s('<path d="M12 11v3.5c0 2-.6 3.8-1.6 5.3"/><path d="M8.5 8.8A4 4 0 0 1 16 11v2.5c0 1.6-.3 3.1-.8 4.5"/><path d="M5.6 7A7 7 0 0 1 19 11v1.5M5 11v2c0 1.6-.4 3-1 4.2"/><path d="M8.5 12.5v1.5c0 1.8-.6 3.4-1.6 4.7"/>', 1.7),
  bajar: s('<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5"/><path d="M5 19.5h14"/>', 1.9),
  ajustes: s('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2.2"/><circle cx="8" cy="17" r="2.2"/>', 1.8),
};
const COLORES = [['#5b8def', '#2f6fed'], ['#a07cf0', '#7b5ae6'], ['#f07ab0', '#e2558f'], ['#4fc58a', '#2fa66b'], ['#f59a5b', '#ef6f3c'], ['#38bfd0', '#1d9db0'], ['#7d8cf2', '#5463e6']];
const color = (rfc) => { let h = 0; for (const c of rfc) h = (h * 31 + c.charCodeAt(0)) >>> 0; return COLORES[h % COLORES.length][1]; };   // 1.41: color plano, sin degradado
const ico = (c, svg) => `<span class="ico ${c}-f">${svg}</span>`;

// ───────────── Lo guardado en este celular (IndexedDB) ─────────────
// La llave se guarda como llave del navegador «no extraíble»: sirve para abrir el resumen, pero ni esta misma página
// puede volver a sacarla en texto. Lo que se guarda del resumen es la versión CIFRADA; se abre al momento de verla.
const MEMORIA = new Map();            // por si el navegador no deja guardar (modo privado antiguo)
let bdP = null;
function bd() {
  if (!bdP) bdP = new Promise((ok, no) => {
    try {
      const r = indexedDB.open('cliks', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('cosas');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    } catch (e) { no(e); }
  });
  return bdP;
}
async function guardado(clave) {
  try {
    const b = await bd();
    return await new Promise((ok, no) => { const q = b.transaction('cosas').objectStore('cosas').get(clave); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  } catch (e) { return MEMORIA.get(clave); }
}
async function guardar(clave, valor) {
  try {
    const b = await bd();
    await new Promise((ok, no) => { const t = b.transaction('cosas', 'readwrite'); t.objectStore('cosas').put(valor, clave); t.oncomplete = ok; t.onerror = () => no(t.error); t.onabort = () => no(t.error); });
    MEMORIA.delete(clave);
    return true;
  } catch (e) { MEMORIA.set(clave, valor); return false; }
}
async function clavesGuardadas() {
  try {
    const b = await bd();
    return await new Promise((ok, no) => { const q = b.transaction('cosas').objectStore('cosas').getAllKeys(); q.onsuccess = () => ok(q.result.map(String)); q.onerror = () => no(q.error); });
  } catch (e) { return [...MEMORIA.keys()]; }
}
async function borrarGuardado(clave) {
  MEMORIA.delete(clave);
  try {
    const b = await bd();
    await new Promise((ok, no) => { const t = b.transaction('cosas', 'readwrite'); t.objectStore('cosas').delete(clave); t.oncomplete = ok; t.onerror = () => no(t.error); });
  } catch (e) { /* no estaba guardado */ }
}
async function borrarTodo() {
  MEMORIA.clear();
  try {
    const b = await bd();
    await new Promise((ok, no) => { const t = b.transaction('cosas', 'readwrite'); t.objectStore('cosas').clear(); t.oncomplete = ok; t.onerror = () => no(t.error); });
  } catch (e) { /* nada guardado: igual queda limpio */ }
}

// ───────────── El código de la computadora y el cifrado ─────────────
const deB64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
const deB64url = (t) => deB64(t.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (t.length % 4)) % 4));

class CodigoMalo extends Error {}
// El QR de la computadora es «https://cliks.mx/c#CLIKS1:…» (o el código solo). El escáner sólo acepta textos que EMPIECEN así.
const INICIOS_DEL_CODIGO = [PREFIJO, 'https://cliks.mx/c#' + PREFIJO, 'https://cliks.mx/app/#' + PREFIJO];
const empiezaConCodigo = (t) => { const x = String(t || '').trim().toUpperCase(); return INICIOS_DEL_CODIGO.some((i) => x.startsWith(i.toUpperCase())); };
// Acepta el código solo o el enlace completo del QR (https://cliks.mx/c#CLIKS1:…).
function leerCodigo(texto) {
  let t = String(texto || '').trim();
  try { t = decodeURIComponent(t); } catch (e) { /* ya venía sin códigos %xx */ }
  const i = t.toUpperCase().indexOf(PREFIJO);
  if (i < 0) throw new CodigoMalo('Ese no es un código de Cliks.');
  const resto = t.slice(i + PREFIJO.length).split(/\s/)[0];
  const p1 = resto.indexOf('.'), p2 = resto.indexOf('.', p1 + 1);
  if (p1 < 1 || p2 < 0) throw new CodigoMalo('El código está incompleto. Genera uno nuevo en tu computadora.');
  const llaveTxt = resto.slice(0, p1), secreto = resto.slice(p1 + 1, p2), correo = resto.slice(p2 + 1).trim().toLowerCase();
  let llave = null;
  try { llave = /^[A-Za-z0-9_-]+$/.test(llaveTxt) ? deB64url(llaveTxt) : null; } catch (e) { llave = null; }
  if (!llave || llave.length !== 32 || !/^[A-Za-z0-9_-]{22,64}$/.test(secreto) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    throw new CodigoMalo('El código no es válido. Genera uno nuevo en tu computadora.');
  }
  return { correo, secreto, llave };
}
const importarLlave = (bytes) => crypto.subtle.importKey('raw', bytes, { name: 'AES-GCM' }, false, ['decrypt']);
async function llaveDe(c) { return c.llave instanceof CryptoKey ? c.llave : importarLlave(deB64(c.llaveCruda)); }
// Igual que en la computadora: el resumen de una cuenta no sirve pasado a otra ni con otra versión.
async function abrirResumen(c, paquete) {
  const aad = new TextEncoder().encode(`cliks-resumen-v1|${c.correo}|${paquete.version}`);
  const claro = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deB64(paquete.nonce), additionalData: aad, tagLength: 128 }, await llaveDe(c), deB64(paquete.cifrado));
  return JSON.parse(new TextDecoder().decode(claro));
}

// ───────────── Hablar con el servidor de Cliks ─────────────
class ErrorServidor extends Error { constructor(m, codigo) { super(m); this.codigo = codigo; } }
const MENSAJES = {
  401: 'Este celular ya no está conectado. Vuelve a conectarlo con el código de tu computadora.',
  403: 'Tu suscripción de Cliks no está activa.',
  404: 'La versión para celular todavía no está encendida. Intenta más tarde.',
  429: 'Demasiados intentos. Espera unos minutos.',
};
async function pedir(ruta, cuerpo, conMensajeDelServidor = false) {
  const corta = new AbortController(), reloj = setTimeout(() => corta.abort(), 70000);  // el servidor puede tardar en despertar
  let r;
  try {
    r = await fetch(SERVIDOR + ruta, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo),
      cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: corta.signal });
  } catch (e) { throw new ErrorServidor('Sin conexión. Revisa tu internet.', 0); } finally { clearTimeout(reloj); }
  let datos = {};
  try { datos = await r.json(); } catch (e) { datos = {}; }
  if (!r.ok) {
    const delServidor = conMensajeDelServidor && r.status !== 404 && typeof datos.detail === 'string' ? datos.detail : '';
    throw new ErrorServidor(delServidor || MENSAJES[r.status] || 'Algo falló. Intenta de nuevo en un momento.', r.status);
  }
  return datos;
}
const bajarResumen = (c) => pedir('/sincronizacion/resumen/bajar', { correo: c.correo, token_celular: c.secreto });

// ───────────── Un secreto propio para este celular (WEB-2) ─────────────
// El secreto que viene en el QR pudo quedar en una foto, en el historial o en el portapapeles. Por eso, al conectarse (y en los
// celulares ya conectados, la próxima vez que se abren) el celular inventa SU PROPIO secreto y se lo da al servidor: desde ese
// momento el del QR ya no sirve. Reglas para nunca quedarse fuera:
//   1. El secreto nuevo se guarda primero como «pendiente» en este celular; si no se puede guardar, no se cambia nada.
//   2. Si la respuesta se pierde (sin internet, 409), se reintenta con el MISMO pendiente: el servidor lo acepta otra vez.
//   3. Si el servidor no tiene la función (404) o pide esperar (429), se sigue con el secreto de siempre y se intenta otro día.
//   4. Si algo falla, se sigue usando el secreto que ya funcionaba.
const SECRETO_NUEVO_OK = /^[A-Za-z0-9_-]{32,64}$/;
function inventarSecreto() {
  const b = crypto.getRandomValues(new Uint8Array(32));
  let s = ''; b.forEach((x) => { s += String.fromCharCode(x); });
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');   // 43 caracteres base64 URL
}
let rotando = null, rotacionEnPausa = false, reintentoRotar = null;
function asegurarSecretoPropio() {
  if (!cuenta || modo !== 'conectado' || cuenta.rotado || rotacionEnPausa) return Promise.resolve();
  if (rotando) return rotando;
  const c = cuenta;
  rotando = (async () => {
    try {
      if (!c.pendiente || !SECRETO_NUEVO_OK.test(c.pendiente)) {
        c.pendiente = inventarSecreto();
        if (!(await guardar('cuenta', c))) { c.pendiente = null; return; }      // no quedó guardado: mejor no cambiar nada
      }
      let r;
      try {
        r = await pedir('/sincronizacion/celular/rotar', { correo: c.correo, token_celular: c.secreto, token_nuevo: c.pendiente });
      } catch (e) {
        if (e.codigo === 400) { c.pendiente = null; await guardar('cuenta', c); return; }     // el pendiente no sirvió: se inventa otro después
        if (e.codigo === 404 || e.codigo === 429 || e.codigo === 403) { rotacionEnPausa = true; return; }   // otro día
        // 409, sin internet o el servidor falló: el mismo pendiente, un poco más tarde. (401 lo resuelve actualizar().)
        if (!reintentoRotar && e.codigo !== 401) reintentoRotar = setTimeout(() => { reintentoRotar = null; asegurarSecretoPropio(); }, 30e3);
        return;
      }
      const nuevo = r && r.token_celular;
      if (cuenta !== c || typeof nuevo !== 'string' || !SECRETO_NUEVO_OK.test(nuevo)) return;
      c.secreto = nuevo; c.pendiente = null; c.rotado = true;
      await guardar('cuenta', c);   // si esto no quedara guardado, al abrir de nuevo sigue el pendiente del paso 1 y el servidor lo acepta otra vez
    } finally { rotando = null; }
  })();
  return rotando;
}

// ───────────── Los datos ─────────────
let cuenta = null;         // lo guardado: {correo, secreto, llave | llaveCruda, ultimo}
let modo = 'cargando';     // 'conectado' | 'ejemplo' | 'sin'
let CLIENTES = [];
let generado = null;       // cuándo armó la computadora el resumen

function deResumen(r) {
  const lista = Array.isArray(r && r.clientes) ? r.clientes : [];
  return lista.filter((x) => x && x.rfc).map((x) => {
    const op = x.opinion || null, venceF = deFecha(x.efirma_vence);
    const res = op && op.resultado === 'Negativo' ? 'Negativo' : op && op.resultado === 'Positivo' ? 'Positivo' : null;
    return { rfc: String(x.rfc), nombre: String(x.nombre || x.rfc), fav: !!x.favorito, ok: x.verificado === true, venceF, vence: diasHasta(venceF),
      res, resF: op ? deFecha(op.fecha) : null, consF: x.constancia ? deFecha(x.constancia.fecha) : null,
      pdfOp: pdfDe(op), pdfCons: pdfDe(x.constancia), imss: deImss(x.imss) };
  });
}
// 1.49: la opinión del IMSS (la manda la computadora junto con la del SAT). Sólo resultado, fecha, trabajadores y su PDF.
function deImss(i) {
  if (!i || typeof i !== 'object') return null;
  const res = ['Positiva', 'Negativa', 'Sin opinión'].includes(i.resultado) ? i.resultado : null;
  if (!res) return null;
  const t = Math.floor(+i.trabajadores);
  return { res, f: deFecha(i.fecha), trab: Number.isFinite(t) && t >= 0 ? t : null, pdf: pdfDe(i) };
}
function usarResumen(r) {
  CLIENTES = deResumen(r);
  generado = deFecha(r && r.generado);
  AUTO = deAuto(r && r.descarga_auto);
}
// La descarga automática de la computadora: sólo si está prendida y a qué hora (la manda la computadora en el resumen).
let AUTO = null;
function deAuto(a) {
  if (!a || typeof a !== 'object') return null;
  const h = Math.floor(+a.hora), m = Math.floor(+a.minuto);
  if (!(h >= 0 && h <= 23 && m >= 0 && m <= 59)) return null;
  return { activa: !!a.activa, hora: h, minuto: m };
}
// Los mismos 7 clientes de ejemplo de la demostración.
function datosDeEjemplo() {
  const a630 = (d) => { const x = enDias(d); x.setHours(6, 30); return x; };
  const L = [
    ['FSJ010203AB4', 'Ferretería San José', 'Negativo', 210, 0, 40], ['TRS040506CD7', 'Transportes Rápidos del Sur', 'Positivo', 9, 0, 95],
    ['PEL070809EF1', 'Panadería La Espiga', 'Positivo', 22, 0, 40, true], ['CDV101112GH2', 'Consultores del Valle', 'Positivo', 340, 0, 12, true],
    ['TMH131415IJ3', 'Taller Mecánico Hernández', 'Positivo', 420, -1, 40], ['CDS161718KL5', 'Clínica Dental Sonrisa', 'Positivo', -4, 0, 20],
    ['ECN192021MN6', 'Estudio Creativo Norte', 'Positivo', 150, 0, 33],
  ];
  CLIENTES = L.map(([rfc, nombre, res, vence, dia, cons, fav], i) => ({ rfc, nombre, res, fav: !!fav, ok: vence >= 0, venceF: enDias(vence), vence, resF: a630(dia), consF: enDias(-cons),
    imss: { res: i === 4 ? 'Negativa' : 'Positiva', f: a630(dia), trab: [8, 23, 5, 12, 31, 4, 9][i], pdf: null } }));
  generado = a630(0);
  AUTO = { activa: true, hora: 7, minuto: 30 };
}

const porRfc = (r) => CLIENTES.find((c) => c.rfc === r);
const neg = (c) => c.res === 'Negativo';
const pos = (c) => c.res === 'Positivo';
const negImss = (c) => !!(c.imss && c.imss.res === 'Negativa');
const opinionImss = (c) => (!c.imss ? { t: 'Sin consultar', cls: 'tenue' } : c.imss.res === 'Negativa' ? { t: 'Negativa', cls: 'rojo' }
  : c.imss.res === 'Positiva' ? { t: 'Positiva', cls: 'verde' } : { t: 'Sin opinión', cls: 'tenue' });
const opinion = (c) => (neg(c) ? { t: 'Negativa', cls: 'rojo' } : pos(c) ? { t: 'Positiva', cls: 'verde' } : { t: 'Sin opinión', cls: 'tenue' });
const vencida = (c) => c.vence !== null && c.vence < 0;
const porVencer = (c) => c.vence !== null && c.vence >= 0 && c.vence <= 30;
const pendiente = (c) => neg(c) || negImss(c) || vencida(c) || porVencer(c);
function consejo(c) {
  if (neg(c)) return { t: 'Revisa sus declaraciones y adeudos', s: 'Mientras tenga pendientes con el SAT, la opinión seguirá saliendo negativa.', cls: 'rojo' };
  if (negImss(c)) return { t: 'Revisa sus cuotas del IMSS', s: 'La opinión del IMSS salió negativa: suele ser por cuotas o créditos pendientes.', cls: 'rojo' };
  if (vencida(c)) return { t: 'Renueva su e.firma en el SAT', s: 'Sin e.firma vigente, Cliks no puede descargar sus documentos.', cls: 'rojo' };
  if (porVencer(c)) return { t: 'Renueva su e.firma pronto', s: 'Al vencer, Cliks ya no podrá descargar sus documentos.', cls: '' };
  return null;
}
const av = (c, cls = '') => `<span class="av ${cls}" style="background:${color(c.rfc)}" aria-hidden="true">${escapar(c.nombre.trim()[0] || '?')}</span>`;
// 1.45 (igual que la app de la compu): la letra dentro de un anillo que dice cuánto le queda a la e.firma y los días en
// una bolita chica. Verde más de 60 días, ámbar de 60 a 31, rojo 30 o menos, morado vencida. La bolita usa el tono
// oscuro de cada color para que el número blanco se lea.
const ANILLO = { bien: ['#1E9E5A', '#157A45'], aviso: ['#C47A00', '#99600A'], mal: ['#D63B3B', '#C42F2F'], vencida: ['#8B4FD6', '#6B21A8'] };
const nivelDe = (d) => (d === null || d === undefined ? null : d < 0 ? 'vencida' : d <= 30 ? 'mal' : d <= 60 ? 'aviso' : 'bien');
function anillo(c) {
  const n = nivelDe(c.vence), r = 22.25, L = +(2 * Math.PI * r).toFixed(2);
  const fin = n ? +(L * (1 - Math.max(0.04, Math.min(1, c.vence / 365)))).toFixed(2) : L;
  const [arco, bolita] = n ? ANILLO[n] : [];
  return `<span class="anillo" aria-hidden="true"><svg viewBox="0 0 48 48"><circle class="fondo" cx="24" cy="24" r="${r}"/>${n ? `<circle class="arco" cx="24" cy="24" r="${r}" stroke="${arco}" stroke-dasharray="${L}" style="stroke-dashoffset:${fin};--L:${L}px"/>` : ''}</svg>${av(c)}${n ? `<span class="insignia" style="background:${bolita}">${c.vence < 0 ? '!' : c.vence}</span>` : ''}</span>`;
}
function estado(c) {
  if (neg(c)) return ['Opinión negativa', 'rojo'];
  if (negImss(c)) return ['IMSS negativa', 'rojo'];
  if (vencida(c)) return ['e.firma vencida', 'rojo'];
  if (porVencer(c)) return [c.vence === 0 ? 'Vence hoy' : `Vence en ${plural(c.vence, 'día', 'días')}`, 'ambar'];
  if (c.venceF) return [`Vence ${MESES[c.venceF.getMonth()]} ${c.venceF.getFullYear()}`, 'tenue'];
  return pos(c) ? ['Positiva', 'verde'] : ['Sin opinión', 'tenue'];
}
// Las marcas van pegadas a la última palabra; si ésa es muy larga se dejan bajar de renglón (si no, se cortarían).
const conMarcas = (nombre, marcas) => (/\S{12,}$/.test(nombre) ? nombre + marcas : nombre.replace(/(\S*)$/, `<span style="white-space:nowrap">$1${marcas}</span>`));
function fila(c) {
  const [t, cls] = estado(c), nombre = escapar(c.nombre);
  return `<button class="fila" data-rfc="${escapar(c.rfc)}">${anillo(c)}<span class="datos"><span class="nom">${c.fav || c.ok ? conMarcas(nombre, (c.ok ? IC.sello : '') + (c.fav ? IC.ancla : '')) : nombre}</span></span>
    <span class="der chapa ${cls}">${t}</span></button>`;
}
const urgencia = (c) => (neg(c) ? 0 : negImss(c) ? 1 : vencida(c) ? 2 : porVencer(c) ? 3 : 4);
const venceOrden = (c) => (c.vence === null ? 1e9 : c.vence);
const ordenar = (l) => [...l].sort((a, b) => urgencia(a) - urgencia(b) || venceOrden(a) - venceOrden(b) || a.nombre.localeCompare(b.nombre, 'es'));
const alfa = (l) => [...l].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
const conOpinion = () => CLIENTES.filter((c) => c.res);

// Cabecera: título chico al centro que aparece cuando el título grande sale de la vista.
const cab = (titulo, conAtras = true, der = '') => `<header class="fcab">${conAtras ? `<button class="ic-btn" data-atras aria-label="Atrás">${IC.atras}</button>` : '<span></span>'}<div class="t" aria-hidden="true">${escapar(titulo)}</div><div class="fder">${der}</div></header>`;

// ───────────── Pantallas ─────────────
const P = {};
const GRUPOS = {
  neg: ['Opinión negativa', 'rojo', neg],
  imss: ['IMSS negativa', 'rojo', (c) => !neg(c) && negImss(c)],
  vencida: ['e.firma vencida', 'rojo', (c) => !neg(c) && vencida(c)],
  porvencer: ['e.firma por vencer', 'ambar', (c) => !neg(c) && porVencer(c)],
};
let sinBanner = false;
try { sinBanner = localStorage.getItem('cliks-sin-banner') === '1'; } catch (e) {}

function banner() {
  if (modo === 'ejemplo') {
    return `<div class="banner"><button class="banner-ir" data-ir="conectar">${ico('azul', IC.llave)}<span class="txt"><b>Estos son clientes de ejemplo</b>Conecta tu computadora para ver los tuyos.</span>${IC.flecha}</button></div>`;
  }
  if (instalada() || sinBanner || !(ES_IOS || ES_ANDROID)) return '';
  return `<div class="banner"><button class="banner-ir" data-ir="instalar">${ico('azul', IC.mas)}<span class="txt"><b>Tenla como app</b>Agrégala a tu pantalla de inicio.</span></button><button class="banner-x" data-acc="sin-banner" aria-label="Ahora no">${IC.cerrar}</button></div>`;
}
function cuandoActualizado() {
  if (modo === 'ejemplo') return 'Clientes de ejemplo';
  return generado ? `Actualizado ${cuandoFue(generado)}` : 'Sin datos todavía';
}
P.hoy = () => {
  const tot = CLIENTES.length;
  const head = `${cab('Hoy', false, tot ? `<button class="ic-btn solo-compacta" data-ir="buscar" aria-label="Buscar">${IC.buscar}</button>` : '')}<div class="jalar" aria-hidden="true">${SIMBOLO}</div>
    <div class="pad"><div class="titulo-fila"><h1 data-titulo>Hoy</h1>${tot ? campana() : ''}</div><div class="cuando" data-actualizado>${cuandoActualizado()}</div>`;
  if (!tot) {
    return `${head}${banner()}<div class="vacio">Tu computadora todavía no ha mandado a tus clientes.<br>Cliks los manda solo después de cada descarga; también puedes abrir Cliks en tu computadora y descargar.</div></div>`;
  }
  const positivas = CLIENTES.filter(pos).length;
  const viejo = modo === 'conectado' && generado && -diasHasta(generado) >= 2
    ? `<div class="antiguo"><b>Tu computadora no ha mandado nada desde ${cuandoFue(generado)}.</b> Revisa que esté prendida y con Cliks instalada.</div>` : '';
  const ICG = { neg: ['rojo', IC.alerta], imss: ['rojo', IC.imss], vencida: ['rojo', IC.llave], porvencer: ['ambar', IC.reloj] };
  const grupos = Object.entries(GRUPOS).map(([k, [t, , f]]) => [k, t, CLIENTES.filter(f).length]).filter((g) => g[2]);
  const ops = conOpinion(), nHoy = ops.filter((c) => diasHasta(c.resF) === 0).length;
  const ultima = ops.reduce((m, c) => (c.resF && (!m || c.resF > m) ? c.resF : m), null);
  const subOps = nHoy ? `${plural(nHoy, 'descargada', 'descargadas')} hoy` : ultima ? `Última descarga ${cuandoFue(ultima)}` : '';
  return `${head}
      <button class="barra-busca" data-ir="buscar">${IC.buscar}<span>Buscar cliente o RFC</span></button>
      ${banner()}${viejo}
      <div class="resumen">
        <div class="lbl">Opiniones positivas</div>
        <div class="num">${positivas} <span>de ${tot}</span></div>
        <div class="tira" aria-hidden="true">${ordenar(CLIENTES).map((c, k) => `<i class="${neg(c) ? 'n' : pos(c) ? '' : 's'}" style="--k:${k}"></i>`).join('')}</div>
      </div>
      <h2 class="sec">Por atender</h2>
      ${grupos.length ? `<div class="mosaico n${grupos.length}">${grupos.map(([k, t, cu]) => `<button class="tesela ${ICG[k][0]}" data-grupo="${k}">${ico(...ICG[k])}<b class="cu">${cu}</b><span class="tt">${t}</span></button>`).join('')}</div>`
        : '<div class="vacio">Nada pendiente. Todos tus clientes están al día.</div>'}
      ${ops.length ? `<h2 class="sec">Documentos</h2>
      <button class="tarjeta-ir" data-ir="docs">${ico('azul', IC.doc)}<span class="txt"><b>Opiniones de cumplimiento</b><small>${subOps}</small></span>${IC.flecha}</button>` : ''}
      ${tarjetaAuto()}
    </div>`;
};
// «Descarga automática»: sólo la próxima; la flechita discreta enseña las dos siguientes y el reintento.
let autoAbierta = false;
const horaTxt = (h, m) => { const d = new Date(); d.setHours(h, m, 0, 0); return d.toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' }); };
function proximasAuto(n) {
  const d = new Date(), ahora = new Date(), out = [];
  d.setHours(AUTO.hora, AUTO.minuto, 0, 0);
  if (d <= ahora) d.setDate(d.getDate() + 1);
  for (let i = 0; i < n; i++) { out.push(new Date(d)); d.setDate(d.getDate() + 1); }
  return out;
}
function diaTxt(d) {
  const k = diasHasta(d);
  if (k === 0) return 'Hoy';
  if (k === 1) return 'Mañana';
  const t = d.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');
  return t.charAt(0).toUpperCase() + t.slice(1);
}
function enCuanto(d) {
  const min = Math.max(1, Math.round((d - Date.now()) / 60000));
  if (min < 60) return `en ${min} min`;
  const h = Math.round(min / 60);
  return h < 24 ? `en ${h} h` : `en ${plural(diasHasta(d), 'día', 'días')}`;
}
function tarjetaAuto() {
  if (!AUTO) return '';
  if (!AUTO.activa) return `<h2 class="sec">Descarga automática</h2><div class="auto-c">${ico('gris', IC.reloj)}<span class="txt"><b>Apagada</b><small>Préndela en Cliks, en tu computadora.</small></span></div>`;
  const [p1, ...resto] = proximasAuto(3), hora = horaTxt(AUTO.hora, AUTO.minuto), reint = horaTxt((AUTO.hora + 1) % 24, AUTO.minuto);
  return `<h2 class="sec">Descarga automática</h2>
      <div class="auto-c${autoAbierta ? ' abierta' : ''}">
        <button class="auto-fila" data-acc="auto-mas" aria-expanded="${autoAbierta}" aria-controls="auto-mas">${ico('azul', IC.reloj)}<span class="txt"><b>${diaTxt(p1)}, ${hora}</b><small>Próxima descarga · ${enCuanto(p1)}</small></span><span class="auto-flecha" aria-label="Ver más">${IC.abajo}</span></button>
        <div class="auto-mas" id="auto-mas"><div>
          ${resto.map((d) => `<div class="auto-dia"><span>${diaTxt(d)}</span><small>${enCuanto(d)}</small></div>`).join('')}
          <p class="auto-nota">Todos los días a las ${hora}; si algo falla, Cliks lo vuelve a intentar a las ${reint}</p>
        </div></div>
      </div>`;
}
// Campanita: cuenta los avisos que no has visto (negativas y e.firmas vencidas o por vencer).
let avisosVistos = 0;
const avisos = () => ordenar(CLIENTES.filter(pendiente)).map((c) => { const [t, cls] = estado(c); return { c, t, cls }; });
function campana() {
  const n = Math.max(0, avisos().length - avisosVistos);
  return `<button class="campana${n ? ' suena' : ''}" data-acc="campana" aria-haspopup="dialog" aria-expanded="false" aria-label="${n ? `Avisos, ${n} sin ver` : 'Avisos'}">${IC.campana}${n ? `<span class="globo">${n > 9 ? '9+' : n}</span>` : ''}</button>`;
}
// Hoja que sube desde abajo (para avisos y otras ventanitas). Se cierra tocando afuera, con «Listo», con Esc o jalándola hacia abajo.
function abrirHoja(titulo, html, alCerrar) {
  cerrarHoja(true);
  const tel = $('#tel'), velo = document.createElement('div'), hoja = document.createElement('div');
  velo.className = 'velo'; hoja.className = 'subehoja'; hoja.setAttribute('role', 'dialog'); hoja.setAttribute('aria-modal', 'true'); hoja.setAttribute('aria-label', titulo);
  hoja.innerHTML = `<div class="agarre" aria-hidden="true"></div><div class="hoja-cab"><h3>${escapar(titulo)}</h3><button class="hoja-listo" data-cierra-hoja>Listo</button></div>${html}`;
  tel.appendChild(velo); tel.appendChild(hoja); hoja._alCerrar = alCerrar;
  requestAnimationFrame(() => requestAnimationFrame(() => { velo.classList.add('ver'); hoja.classList.add('ver'); }));
  velo.addEventListener('click', () => cerrarHoja());
  let y0 = null, dy = 0;
  hoja.addEventListener('pointerdown', (e) => { if (e.target.closest('button') || !e.target.closest('.agarre, .hoja-cab')) return; y0 = e.clientY; dy = 0; hoja.setPointerCapture(e.pointerId); hoja.style.transition = 'none'; });
  hoja.addEventListener('pointermove', (e) => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); hoja.style.transform = `translateY(${dy}px)`; });
  const suelta = () => { if (y0 === null) return; y0 = null; hoja.style.transition = ''; hoja.style.transform = ''; if (dy > 80) cerrarHoja(); };
  hoja.addEventListener('pointerup', suelta); hoja.addEventListener('pointercancel', suelta);
  setTimeout(() => $('.hoja-listo', hoja)?.focus({ preventScroll: true }), 60);
}
function cerrarHoja(ya) {
  const hoja = $('#tel > .subehoja'), velo = $('#tel > .velo'); if (!hoja) return;
  if (hoja._alCerrar) hoja._alCerrar();
  if (ya) { hoja.remove(); velo?.remove(); return; }
  hoja.classList.remove('ver'); velo?.classList.remove('ver');
  setTimeout(() => { hoja.remove(); velo?.remove(); }, lento());
}
function abrirCampana(b) {
  const l = avisos(); avisosVistos = l.length;
  $('.globo', b)?.remove(); b.classList.remove('suena'); b.setAttribute('aria-label', 'Avisos'); b.setAttribute('aria-expanded', 'true');
  abrirHoja('Avisos', l.length ? `<div class="hoja-lista">${l.map(({ c, t, cls }) => `<button class="av-f" data-rfc="${escapar(c.rfc)}" data-cierra-hoja>${av(c, 'chico')}<span><b>${escapar(c.nombre)}</b><small class="${cls}">${t}</small></span>${IC.flecha}</button>`).join('')}</div>` : '<p class="vacio-av">No hay avisos nuevos.</p>', () => b.setAttribute('aria-expanded', 'false'));
}
P.grupo = (k) => {
  const [t, , f] = GRUPOS[k];
  return `${cab(t)}<div class="pad"><h1 data-titulo>${t}</h1><div style="height:14px"></div>
    <div class="lista">${ordenar(CLIENTES.filter(f)).map(fila).join('')}</div></div>`;
};

// Opiniones: buscador fijo arriba, «Negativas primero | A a la Z» y, en A-Z, índice de letras al lado.
let ordenDocs = 'urgente';
P.docs = () => `${cab('Opiniones')}<div class="indice-ancla"><div class="indice" data-indice aria-label="Ir a la letra"></div></div>
  <div class="pad"><h1 data-titulo>Opiniones</h1><div class="cuando">${plural(conOpinion().length, 'opinión de cumplimiento', 'opiniones de cumplimiento')}</div>
  <div class="herr"><label class="buscar">${IC.buscar}<input type="search" data-qdocs placeholder="Nombre o RFC" autocomplete="off" aria-label="Buscar por nombre o RFC"></label>
    <div class="seg" role="group" aria-label="Orden">${[['urgente', 'Negativas primero'], ['az', 'A a la Z']].map(([k, t]) => `<button data-orden="${k}" aria-pressed="${k === ordenDocs}">${t}</button>`).join('')}</div></div>
  <div data-docs></div></div>`;
function pintarDocs(p) {
  const q = norm(($('[data-qdocs]', p).value || '').trim()), caja = $('[data-docs]', p), idx = $('[data-indice]', p);
  const l = conOpinion().filter((c) => !q || norm(c.nombre).includes(q) || norm(c.rfc).includes(q));
  const filaDoc = (c, conEstado) => { const o = opinion(c); return `<button class="renglon" data-rfc="${escapar(c.rfc)}">${av(c, 'chico')}<span>${escapar(c.nombre)}${conEstado ? '' : `<small class="rfc-chico">${escapar(c.rfc)}</small>`}</span>${conEstado ? `<b class="${o.cls}">${o.t}</b>` : ''}${IC.flecha}</button>`; };
  idx.innerHTML = ''; caja.className = '';
  if (!l.length) { caja.innerHTML = `<div class="vacio">Ninguna opinión coincide con “${escapar(q)}”.<br>Prueba con parte del nombre o del RFC.</div>`; return; }
  if (ordenDocs === 'az') {
    const g = {};
    alfa(l).forEach((c) => { (g[letraDe(c)] = g[letraDe(c)] || []).push(c); });
    caja.className = 'az';
    caja.innerHTML = Object.entries(g).map(([k, cs]) => `<h2 class="mes letra" data-letra="${escapar(k)}">${escapar(k)}</h2><div class="lista">${cs.map((c) => filaDoc(c, true)).join('')}</div>`).join('');
    if (!q) idx.innerHTML = Object.keys(g).map((k) => `<span data-a="${escapar(k)}">${escapar(k)}</span>`).join('');
    return;
  }
  const negs = alfa(l.filter(neg)), posi = alfa(l.filter((c) => !neg(c)));
  caja.innerHTML = [['Negativas', negs, 'rojo'], ['Positivas', posi, 'verde']].filter((x) => x[1].length)
    .map(([t, cs, cls]) => `<h2 class="mes"><span class="${cls}">${t}</span> ${cs.length}</h2><div class="lista">${cs.map((c) => filaDoc(c, false)).join('')}</div>`).join('');
}
// La letra del índice: sin acento (Á va con la A), pero la Ñ es su propia letra, como en los contactos del iPhone.
function letraDe(c) {
  const x = (c.nombre.trim()[0] || '#').toUpperCase();
  if (x === 'Ñ') return 'Ñ';
  const k = norm(x).toUpperCase();
  return /^[A-Z]$/.test(k) ? k : '#';
}
function irLetra(p, k) {
  const h = $$('[data-letra]', p).find((x) => x.dataset.letra === k); if (!h) return;
  p.scrollTop = h.offsetTop - 44 - $('.herr', p).offsetHeight + 2;
  $$('.indice span', p).forEach((x) => x.classList.toggle('activa', x.dataset.a === k));
}
let letraArr = null;
document.addEventListener('pointerdown', (e) => {
  const i = e.target.closest('.indice'); if (!i) return;
  e.stopPropagation(); i.setPointerCapture(e.pointerId);
  letraArr = { i, p: i.closest('.pagina'), id: e.pointerId, k: '' };
  moverLetra(e);
}, true);
function moverLetra(e) {
  const a = letraArr; if (!a || e.pointerId !== a.id) return;
  const spans = $$('span', a.i), r = a.i.getBoundingClientRect();
  if (!spans.length) return;
  const n = Math.max(0, Math.min(spans.length - 1, Math.floor((e.clientY - r.top) / (r.height / spans.length))));
  const k = spans[n].dataset.a; if (!k || k === a.k) return;
  a.k = k; irLetra(a.p, k); vibrar(5);
}
document.addEventListener('pointermove', moverLetra);
const soltarLetra = (e) => { if (letraArr && e.pointerId === letraArr.id) { const p = letraArr.p; letraArr = null; setTimeout(() => $$('.indice span', p).forEach((x) => x.classList.remove('activa')), 500); } };
document.addEventListener('pointerup', soltarLetra); document.addEventListener('pointercancel', soltarLetra);

let filtro = 'todos';
const FILTROS = { todos: ['Todos', () => true], pend: ['Con pendientes', pendiente], fav: ['Favoritos', (c) => c.fav] };
P.clientes = () => `${cab('Clientes', false)}<div class="pad"><h1 data-titulo>Clientes</h1>
    <label class="buscar">${IC.buscar}<input type="search" data-buscar placeholder="Nombre o RFC" autocomplete="off" aria-label="Buscar por nombre o RFC"></label>
    <div class="filtros" role="group" aria-label="Mostrar">${Object.entries(FILTROS).map(([k, [t, f]]) => `<button data-f="${k}" aria-pressed="${k === filtro}">${t}<span class="cuenta-f">${CLIENTES.filter(f).length}</span></button>`).join('')}</div>
    <div data-lista></div></div>`;
function pintarLista(p) {
  const q = norm(($('[data-buscar]', p)?.value || '').trim());
  const l = ordenar(CLIENTES.filter(FILTROS[filtro][1])).filter((c) => !q || norm(c.nombre).includes(q) || norm(c.rfc).includes(q));
  $('[data-lista]', p).innerHTML = l.length ? `<div class="lista">${l.map(fila).join('')}</div>`
    : `<div class="vacio">${q ? `Ningún cliente coincide con “${escapar(q)}”.<br>Prueba con parte del nombre o del RFC.` : CLIENTES.length ? 'Aquí no hay clientes.' : 'Tu computadora todavía no ha mandado a tus clientes.'}</div>`;
}

// «Avísame cuando salga»: conectado, se guarda en el servidor (la misma lista que la app de la computadora); de ejemplo, sólo aquí.
let avisoImss = false;
try { avisoImss = localStorage.getItem('cliks-imss-aviso') === '1'; } catch (e) {}
const ponerSwImss = () => { const sw = $('[data-acc="imss-aviso"]'); if (sw) sw.setAttribute('aria-checked', String(avisoImss)); };
const guardarImssLocal = () => { try { localStorage.setItem('cliks-imss-aviso', avisoImss ? '1' : '0'); } catch (e) {} };
async function leerAvisoImss() {
  if (modo !== 'conectado' || !cuenta) return;
  try { const r = await pedir('/imss/aviso', { correo: cuenta.correo, token_celular: cuenta.secreto }); avisoImss = !!r.activo; guardarImssLocal(); ponerSwImss(); } catch (e) {}
}
// 1.49: la pestaña IMSS ya de verdad. La computadora consulta el IMSS con la e.firma y manda aquí, cifrado, el resultado,
// la fecha, cuántos trabajadores y el PDF. Negativas primero; cada renglón abre la ficha del cliente.
const conImss = () => CLIENTES.filter((c) => c.imss);
P.imss = () => {
  const l = conImss(), negs = alfa(l.filter(negImss)), resto = alfa(l.filter((c) => !negImss(c)));
  const sin = alfa(CLIENTES.filter((c) => !c.imss));
  const ultima = l.reduce((m, c) => (c.imss.f && (!m || c.imss.f > m) ? c.imss.f : m), null);
  const filaImss = (c) => { const o = opinionImss(c), tr = c.imss && c.imss.trab !== null ? plural(c.imss.trab, 'trabajador', 'trabajadores') : '';
    return `<button class="renglon" data-rfc="${escapar(c.rfc)}">${av(c, 'chico')}<span>${escapar(c.nombre)}<small class="rfc-chico">${tr || escapar(c.rfc)}</small></span><b class="${o.cls}">${o.t}</b>${IC.flecha}</button>`; };
  const bloque = (t, cls, cs) => (cs.length ? `<h2 class="mes"><span class="${cls}">${t}</span> ${cs.length}</h2><div class="lista">${cs.map(filaImss).join('')}</div>` : '');
  if (!l.length) {
    return `${cab('IMSS', false)}<div class="pad"><h1 data-titulo>IMSS</h1>
      <div class="vacio-imss">${ico('azul', IC.imss)}<b>Todavía no llega nada del IMSS</b>
      <span>En Cliks de tu computadora entra a <b>IMSS</b> y toca «Consultar para todos». Las opiniones aparecen aquí solas, cifradas igual que las del SAT.</span></div></div>`;
  }
  const positivas = l.filter((c) => c.imss.res === 'Positiva').length;
  return `${cab('IMSS', false)}<div class="pad"><h1 data-titulo>IMSS</h1>
    <div class="cuando">${ultima ? `Última consulta ${cuandoFue(ultima)}` : ''}</div>
    <div class="resumen">
      <div class="lbl">Opiniones del IMSS positivas</div>
      <div class="num">${positivas} <span>de ${l.length}</span></div>
      <div class="tira" aria-hidden="true">${[...negs, ...resto].map((c, k) => `<i class="${negImss(c) ? 'n' : c.imss.res === 'Positiva' ? '' : 's'}" style="--k:${k}"></i>`).join('')}</div>
    </div>
    ${bloque('Negativas', 'rojo', negs)}${bloque('Positivas', 'verde', resto.filter((c) => c.imss.res === 'Positiva'))}
    ${bloque('Sin opinión', 'tenue', resto.filter((c) => c.imss.res !== 'Positiva'))}${bloque('Sin consultar', 'tenue', sin)}
    <div class="nota-doc">${IC.candado}<span>Las consulta tu computadora con la e.firma de cada cliente. Aquí sólo llega el resultado y el PDF, cifrados de punta a punta.</span></div>
  </div>`;
};

const NOMBRES_ESTRELLAS = ['Mala', 'Regular', 'Buena', 'Muy buena', 'Excelente'];
let misEstrellas = 0, tEstrellas = 0;
try { misEstrellas = +localStorage.getItem('cliks-estrellas') || 0; } catch (e) {}

let tema = 'sistema';
try { tema = localStorage.getItem('cliks-tema') || 'sistema'; } catch (e) {}
function aplicarTema() {
  if (tema === 'sistema') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', tema === 'oscuro' ? 'dark' : 'light');
  try { localStorage.setItem('cliks-tema', tema); } catch (e) {}
}
P.ajustes = () => `${cab('Ajustes', false)}<div class="pad"><h1 data-titulo>Ajustes</h1>
    ${modo === 'conectado'
      ? `<div class="cuenta fija"><span class="simb">${SIMBOLO}</span><span class="txt"><b class="correo">${escapar(cuenta.correo)}</b><small>Conectado a tu computadora</small></span></div>`
      : `<button class="cuenta" data-ir="conectar"><span class="simb">${SIMBOLO}</span><span class="txt"><b>Modo de ejemplo</b><small>Conecta tu computadora para ver a tus clientes</small></span>${IC.flecha}</button>`}
    ${instalada() ? '' : `<div class="grupo-ios con-ico" style="margin-top:16px"><button class="celda" data-ir="instalar">${ico('azul', IC.mas)}<span class="txt">Agregar a pantalla de inicio</span>${IC.flecha}</button></div>`}
    <h2 class="sub">Apariencia</h2>
    <div class="grupo-ios temas" role="group" aria-label="Apariencia">${[['claro', 'Claro'], ['oscuro', 'Oscuro'], ['sistema', 'Automático']].map(([k, t]) => `<button class="tema-op" data-tema="${k}" aria-pressed="${k === tema}"><span class="mini ${k}" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span>${t}</span><span class="radio" aria-hidden="true"></span></button>`).join('')}</div>
    <h2 class="sub">Tu opinión</h2>
    <div class="grupo-ios calif"><div class="calif-in"><b>¿Qué te parece Cliks?</b><div class="estrellas" role="radiogroup" aria-label="Calificación">${[1, 2, 3, 4, 5].map((n) => `<button data-acc="estrella" data-n="${n}" role="radio" aria-checked="${n === misEstrellas}" aria-label="${n} de 5"${n <= misEstrellas ? ' class="on"' : ''}>${IC.estrella}</button>`).join('')}</div><small data-calif>${misEstrellas ? `${NOMBRES_ESTRELLAS[misEstrellas - 1]} · gracias por tu opinión` : 'Toca una estrella.'}</small></div></div>
    ${seccionAvisos()}
    <h2 class="sub">Seguridad</h2>
    <div class="grupo-ios con-ico">
      ${conCandado() && hayBio ? `<div class="celda sw-celda">${ico('azul', BIO_IC)}<span class="txt">Entrar con ${BIO_LARGO}</span><button class="sw" data-acc="bio-sw" role="switch" aria-checked="${conBio()}" aria-label="Entrar con ${BIO_LARGO}"></button></div>` : ''}
      ${conCandado() ? `<button class="celda" data-acc="cambiar-codigo">${ico('gris', IC.llave)}<span class="txt">Cambiar código</span>${IC.flecha}</button>
      <button class="celda" data-acc="bloquear-ya">${ico('gris', IC.candado)}<span class="txt">Bloquear ahora</span>${IC.flecha}</button>` : ''}
      <button class="celda" data-ir="cifrado">${ico('azul', IC.candado)}<span class="txt">Cifrado de punta a punta</span>${IC.flecha}</button></div>
    <h2 class="sub">Ayuda</h2>
    <div class="grupo-ios con-ico">
      <button class="celda" data-acc="correo">${ico('gris', IC.sobre)}<span class="txt">Escríbenos</span><span class="val">${CORREO_AYUDA}</span></button>
      <a class="celda" href="/privacidad.html" target="_blank" rel="noopener noreferrer">${ico('gris', IC.papel)}<span class="txt">Aviso de privacidad</span>${IC.flecha}</a>
    </div>
    ${modo === 'conectado' ? `<div class="grupo-ios con-ico" style="margin-top:28px"><button class="celda peligro" data-ir="desvincular">${ico('rojo', IC.salir)}<span class="txt">Desvincular este celular</span></button></div>` : ''}
    <div class="version">Cliks no pertenece al SAT.</div></div>`;
P.cifrado = () => `${cab('Cifrado')}<div class="pad texto"><span class="grande">${IC.candado}</span><h1 data-titulo>Cifrado de punta a punta</h1>
    <p>Lo que ves aquí lo cifra tu computadora antes de mandarlo. La llave para abrirlo viaja sólo dentro del código QR, nunca por internet, y se queda guardada en este celular.</p>
    <p>La última opinión y constancia de cada cliente llegan en PDF, cifradas igual: sólo tu computadora y este celular pueden abrirlas. Se guardan aquí cifradas y se abren al verlas.</p>
    <p>Tu e.firma y tus contraseñas nunca salen de tu computadora: no se copian, no se suben y no llegan a tu celular.</p>
    <p>Los avisos tampoco dicen nada de tus clientes al pasar por internet: Cliks sólo manda un «toque» y el texto lo arma este celular.</p>
    <p class="tenue">Ni Cliks puede leer tus datos en el camino.</p></div>`;
P.desvincular = () => `${cab('Desvincular')}<div class="pad texto"><h1 data-titulo>Desvincular este celular</h1>
    <p>Este celular deja de ver a tus clientes y se borra lo que guardó. En tu computadora no cambia nada.</p>
    <p class="tenue">Si es el último celular conectado, Cliks también borra el resumen cifrado que guardaba para ti. Para volver a verlos, conéctalo otra vez con el código de tu computadora.</p>
    <button class="btn ancho rojo-f presiona" data-acc="desvincular" style="margin-top:22px">Desvincular</button>
    <button class="btn suave ancho" data-atras>Cancelar</button></div>`;

let promptInstalar = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); promptInstalar = e; });
window.addEventListener('appinstalled', () => { promptInstalar = null; aviso('Listo, ya está en tu pantalla de inicio'); });
let instSO = ES_ANDROID ? 'android' : 'iphone';
const GLIFO = (svg) => `<span class="glifo">${svg}</span>`;
// Dibujitos de «dónde tocar»: la pantalla del iPhone en chiquito, con lo que hay que tocar en azul y un dedito que late.
const BLANCO = SIMBOLO.replaceAll('#2f6fed', '#fff');
const PUNTOS = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>';
const ENGRANE = s('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M5.5 18.5l1.8-1.8M16.7 7.3l1.8-1.8"/>', 1.9);
const dib = (html, ruta = '') => `<div class="dib" aria-hidden="true">${ruta ? `<div class="d-ruta">${ruta}</div>` : ''}${html}</div>`;
const dFila = (txt, der = '', cls = '') => `<div class="d-fila ${cls}"><span>${txt}</span>${der}</div>`;
const dMenu = (...filas) => `<div class="d-menu">${filas.join('')}</div>`;
const DIB = {
  barra: dib(`<div class="d-safari"><span class="d-bt">${IC.atras}</span><span class="d-url">cliks.mx/app</span><span class="d-bt d-sel">${PUNTOS}</span></div>`),
  menu: dib(dMenu(dFila('Compartir', IC.compartir, 'd-sel'), dFila('Copiar', IC.copiar, 'tenue'), dFila('Buscar en la página', IC.buscar, 'tenue'))),
  compartir: dib(dMenu(dFila('Copiar', IC.copiar, 'tenue'), dFila('Agregar a pantalla de inicio', IC.mas, 'd-sel'), dFila('Imprimir', IC.papel, 'tenue'))),
  agregar: dib(`<div class="d-cab"><span>Cancelar</span><span class="d-pill d-sel">Agregar</span></div>
    <div class="d-app"><span class="d-icono">${BLANCO}</span><b>Cliks</b></div>
    ${dMenu(dFila('Abrir como app web', '<i class="d-sw"></i>'))}`),
  inicio: dib(`<div class="d-inicio"><span class="d-icono grande d-sel">${BLANCO}</span><small>Cliks</small></div>`),
  apps: dib(dMenu(dFila('Recordatorios', IC.flecha, 'tenue'), dFila('Safari', IC.flecha, 'd-sel'), dFila('Salud', IC.flecha, 'tenue')), `Ajustes ${IC.flecha} Apps`),
  camara: dib(dMenu(dFila('Micrófono', IC.flecha, 'tenue'), dFila('Cámara', IC.flecha, 'd-sel'), dFila('Ubicación', IC.flecha, 'tenue')), `Apps ${IC.flecha} Safari`),
  preguntar: dib(dMenu(dFila('Preguntar', IC.ok, 'd-sel'), dFila('Permitir', '', 'tenue')), `Safari ${IC.flecha} Cámara`),
};
const tabsSO = () => `<div class="seg inst-tabs" role="group" aria-label="Tu celular">${[['iphone', 'iPhone'], ['android', 'Android']].map(([k, t]) => `<button data-so="${k}" aria-pressed="${k === instSO}">${t}</button>`).join('')}</div>`;
const paso = (txt, dibujo = '') => `<li><div class="paso-txt">${txt}${dibujo}</div></li>`;
P.instalar = () => `${cab('Pantalla de inicio')}<div class="pad"><h1 data-titulo>Agrégala a tu pantalla de inicio</h1>
    <div class="cuando" style="margin-top:6px">Queda con su ícono, se abre a pantalla completa como cualquier app y no ocupa espacio.</div>
    ${instalada() ? `<div class="inst-ya">${ico('verde', IC.ok)}<span>Ya la tienes en tu pantalla de inicio.</span></div>` : ''}
    ${tabsSO()}
    <div data-pasos>${pasosInstalar()}</div></div>`;
function pasosInstalar() {
  if (instSO === 'android') {
    return `${promptInstalar ? '<button class="btn ancho presiona" data-acc="instalar" style="margin-top:18px">Instalar Cliks</button>' : ''}
      <ol class="inst-pasos">${paso('Abre <b>cliks.mx/app</b> en <b>Chrome</b>.')}
      ${paso(`Toca el menú ${GLIFO('<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>')} de arriba a la derecha.`)}
      ${paso('Toca <b>Instalar app</b> (o <b>Agregar a pantalla principal</b>) y luego <b>Instalar</b>.')}
      ${paso('Ábrela desde el ícono nuevo. Si ya la habías conectado aquí, sigue conectada.', DIB.inicio)}</ol>`;
  }
  return `<ol class="inst-pasos">${paso('Abre <b>cliks.mx/app</b> en <b>Safari</b>.')}
      ${paso(`Abajo a la derecha toca <b>···</b>. Si tu iPhone muestra <b>Compartir</b> ${GLIFO(IC.compartir)} directo, tócalo y salta al paso 4.`, DIB.barra)}
      ${paso('Toca <b>Compartir</b>.', DIB.menu)}
      ${paso('Baja y toca <b>Agregar a pantalla de inicio</b>.', DIB.compartir)}
      ${paso('Deja prendido <b>Abrir como app web</b> y toca <b>Agregar</b>.', DIB.agregar)}
      ${paso('Ábrela desde el ícono azul y toca <b>Escanear código</b> con el código de tu computadora. El iPhone guarda la app aparte de Safari, por eso se conecta una vez más.', DIB.inicio)}</ol>`;
}

// Cuando el celular no deja usar la cámara: cómo dar el permiso, con dibujos.
P.camara = () => `${cab('Cámara')}<div class="pad" data-camara><h1 data-titulo>Deja que Cliks use la cámara</h1>
    <div class="cuando" style="margin-top:6px">La cámara sólo sirve para leer el código de tu computadora. No se toma ni se guarda ninguna foto.</div>
    ${tabsSO()}
    <div data-pasos>${pasosCamara()}</div>
    <button class="btn ancho presiona" data-acc="escanear-ya" style="margin-top:22px">Probar otra vez</button>
    <button class="otra" data-acc="pegar-en-vez">Mejor pego el código</button></div>`;
function pasosCamara() {
  if (instSO === 'android') {
    return `<ol class="inst-pasos">${paso('Si la abriste desde el ícono: déjalo presionado y toca <b>Información de la app</b> → <b>Permisos</b> → <b>Cámara</b> → <b>Permitir</b>.')}
      ${paso('Si estás en Chrome: toca el ícono que está a la izquierda de la dirección → <b>Permisos</b> → prende <b>Cámara</b>.')}
      ${paso('Regresa aquí y toca <b>Probar otra vez</b>.')}</ol>`;
  }
  return `<ol class="inst-pasos">${paso(`Abre <b>Ajustes</b> ${GLIFO(ENGRANE)}, entra a <b>Apps</b> y toca <b>Safari</b>. Cliks no sale en la lista de apps porque funciona dentro de Safari.`, DIB.apps)}
      ${paso('Baja casi hasta el final y toca <b>Cámara</b>.', DIB.camara)}
      ${paso('Elige <b>Preguntar</b>.', DIB.preguntar)}
      ${paso('Regresa aquí y toca <b>Probar otra vez</b>. Tu iPhone te volverá a preguntar.')}</ol>
    <p class="nota-cam">¿Sigue sin abrir? En <b>Ajustes → Tiempo en pantalla → Restricciones de contenido y privacidad</b>, revisa que la Cámara esté permitida.</p>`;
}
function verAyudaCamara() { nueva(P.camara(), true); barraEl.hidden = true; }

// Si el celular ya tiene negada la cámara, en vez de un error, la ayuda para darle permiso. Si no, se pide directo:
// sin pantalla previa que copie el aviso del sistema ni diga qué botón elegir (lo prohíbe la guía de privacidad de Apple).
async function antesDeEscanear() {
  let estado = 'prompt';
  try { if (navigator.permissions) estado = (await navigator.permissions.query({ name: 'camera' })).state; } catch (e) { estado = 'prompt'; }
  if (estado === 'denied') return verAyudaCamara();
  return abrirEscaner();
}

let mostrarPegado = false;
// 1.45: arriba sólo Apple y Google (los que ya estén encendidos en el servidor); el correo queda en una línea chica.
// Si todavía no hay ninguno encendido, se enseña directo el correo.
const LOGO_APPLE = '<svg viewBox="0 0 17 20" aria-hidden="true"><path fill="currentColor" d="M14.1 10.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9C3.6 4.8 2 5.8 1.1 7.4c-1.9 3.2-.5 8 1.3 10.6.9 1.3 1.9 2.7 3.3 2.6 1.3-.1 1.8-.9 3.4-.9 1.6 0 2 .9 3.4.8 1.4 0 2.3-1.3 3.2-2.6 1-1.5 1.4-2.9 1.4-3-.1 0-2.7-1-3-4.3zM11.5 3c.7-.9 1.2-2 1.1-3.2-1 0-2.3.7-3 1.6-.7.8-1.3 2-1.1 3.1 1.1.1 2.3-.6 3-1.5z"/></svg>';
const LOGO_GOOGLE = '<svg viewBox="0 0 18 18" aria-hidden="true"><path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z"/><path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.83.86-3.04.86-2.34 0-4.33-1.58-5.04-3.7H.96v2.33A9 9 0 0 0 9 18z"/><path fill="#FBBC05" d="M3.96 10.72A5.4 5.4 0 0 1 3.68 9c0-.6.1-1.18.28-1.72V4.95H.96A9 9 0 0 0 0 9c0 1.45.35 2.83.96 4.05l3-2.33z"/><path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A9 9 0 0 0 .96 4.95l3 2.33C4.67 5.16 6.66 3.58 9 3.58z"/></svg>';
let PROVEEDORES = { apple: false, google: false };
try { const g = JSON.parse(localStorage.getItem('cliks-proveedores') || '{}'); PROVEEDORES = { apple: g.apple === true, google: g.google === true }; } catch (e) {}
let verCorreo = false;
const hayProveedores = () => PROVEEDORES.apple || PROVEEDORES.google;
P.conectar = (error = '') => {
  const conBotones = hayProveedores(), correoVisible = !conBotones || verCorreo;
  return `${cab('', modo === 'ejemplo')}
  <div class="pad"><div class="portada"><div class="simbolo">${SIMBOLO}</div><h2>Cliks</h2>
      <p>Tus clientes, sus opiniones y sus e.firmas, en tu celular.</p>
      ${!(ES_IOS || ES_ANDROID) ? '<p class="en-compu">Abre esta página en tu celular: <b>cliks.mx/app</b></p>' : ''}</div>
    ${error ? `<div class="alerta rojo"><i class="al-ic">${IC.alerta}</i><div><b>No se pudo conectar</b><span>${escapar(error)}</span></div></div>` : ''}
    ${conBotones ? `<div class="proveedores">
      ${PROVEEDORES.apple ? `<button class="prov prov-apple" data-acc="entrar-con" data-prov="apple">${LOGO_APPLE}<span>Continuar con Apple</span></button>` : ''}
      ${PROVEEDORES.google ? `<button class="prov prov-google" data-acc="entrar-con" data-prov="google">${LOGO_GOOGLE}<span>Continuar con Google</span></button>` : ''}
      <button class="otra chica" data-acc="otro-correo" ${correoVisible ? 'hidden' : ''}>Usar otro correo</button></div>` : ''}
    <form class="entrar" data-entrar novalidate ${correoVisible ? '' : 'hidden'}>
      <input class="campo" type="email" data-correo placeholder="Correo" aria-label="Correo" autocomplete="username" inputmode="email" autocapitalize="off" spellcheck="false" value="${escapar(ultimoCorreo)}">
      <input class="campo" type="password" data-contrasena placeholder="Contraseña" aria-label="Contraseña" autocomplete="current-password">
      <div class="error-txt" data-err role="alert" hidden></div>
      <button class="btn ancho presiona" type="submit">Entrar</button>
      <button type="button" class="otra" data-acc="entrar-sin-contrasena">No tengo contraseña: mándame un código</button>
    </form>
    <div class="mas-formas"><button data-acc="escanear">Código QR</button>${modo === 'ejemplo' ? '' : '<span aria-hidden="true">·</span><button data-acc="ejemplo">Ver un ejemplo</button>'}</div>
    <form data-form class="pegar" ${mostrarPegado ? '' : 'hidden'} novalidate><div class="campo-pegar"><input class="campo" data-codigo placeholder="CLIKS1:…" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Código de conexión"><button type="button" class="cp-x" data-acc="borrar-codigo" aria-label="Borrar" hidden>${IC.cerrar}</button><button type="button" class="cp-pegar" data-acc="pegar-codigo">Pegar</button></div>
      <div class="error-txt" data-err hidden></div>
      <button class="btn ancho presiona" type="submit">Conectar</button></form>
    <div class="pie-legal">¿No tienes cuenta? Créala en Cliks de tu computadora.<br>Cliks no pertenece al SAT.</div></div>`;
};
P.conectando = () => `<div class="pad cargando-pantalla"><div class="portada"><div class="simbolo">${SIMBOLO}</div><h2>Conectando…</h2>
    <p>Abriendo los datos que mandó tu computadora. La primera vez puede tardar unos segundos.</p></div></div>`;


// ───────────── 1.45: entrar con correo, contraseña y código (sin QR) ─────────────
// Los clientes van cifrados con una llave que vive en la computadora; el servidor nunca la tiene. Entrar con correo y contraseña
// demuestra quién eres, pero no trae esa llave. Hay dos formas de traerla (ver servidor_licencias/entrada_celular.py):
//   A) LA COMPU APRUEBA (siempre). Este celular y la computadora se ponen de acuerdo en una llave de un solo uso (ECDH P-256), los
//      dos muestran el mismo número de 6 cifras y, si la persona dice «Sí, conectar» en la compu, llega el código de siempre
//      (CLIKS1:…) en un sobre que sólo este celular abre (HKDF-SHA256 + AES-GCM). El celular se compromete con su llave (manda su
//      huella) ANTES de ver la de la compu, para que nadie en medio pueda fabricar una llave que dé el mismo número.
//   B) SÓLO CONTRASEÑA (si se prendió en la compu). La llave viene del servidor CERRADA con la contraseña (PBKDF2-SHA256,
//      600 000 vueltas) y se abre aquí. La contraseña nunca sale del celular más que para entrar, igual que en la compu.
// La e.firma y las contraseñas del SAT no viajan en ninguna de las dos.
let ultimoCorreo = '';
let ent = null;              // el trámite en curso: { turno, correo, contrasena, boleto, privada, pub, pubCompu, revelada, numero }
let entTurno = 0;
const ETIQUETA_SOBRE = 'cliks-enlace-v1|';
const aBytes = (t) => new TextEncoder().encode(t);
const aB64url = (bytes) => { let s = ''; new Uint8Array(bytes).forEach((x) => { s += String.fromCharCode(x); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const aHex = (buf) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, '0')).join('');
const juntar = (...partes) => { const r = new Uint8Array(partes.reduce((n, p) => n + p.length, 0)); let i = 0; partes.forEach((p) => { r.set(p, i); i += p.length; }); return r; };
const etiquetaDelCelular = () => (ES_IOS ? 'iPhone' : ES_ANDROID ? 'Android' : 'Celular');
const correoConForma = (c) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c);

P.entrarCodigo = (correo, error = '') => `<div class="pad texto"><div class="portada"><div class="simbolo">${SIMBOLO}</div></div>
    <h1 data-titulo>Revisa tu correo</h1>
    <p>Te mandamos un código de 6 números a <b>${escapar(correo)}</b>.</p>
    <form class="entrar" data-entrar-codigo novalidate>
      <input class="campo cifras" data-cifras inputmode="numeric" pattern="[0-9]*" maxlength="7" autocomplete="one-time-code" placeholder="000000" aria-label="Código de 6 números">
      <div class="error-txt" data-err role="alert" ${error ? '' : 'hidden'}>${escapar(error)}</div>
      <button class="btn ancho presiona" type="submit">Continuar</button>
    </form>
    <p class="tenue centro chico">Si no llega en un minuto, revisa la carpeta de correo no deseado.</p>
    <button class="otra" data-acc="entrar-otro-codigo">Mandar otro código</button>
    <button class="otra" data-acc="entrar-cancelar">Cancelar</button></div>`;
P.entrarEsperando = () => {
  const n = ent && ent.numero;
  return `<div class="pad texto"><div class="portada"><div class="simbolo">${SIMBOLO}</div></div>
    <h1 data-titulo>Abre Cliks en tu computadora</h1>
    ${n ? `<p>Tu computadora te va a preguntar si quieres conectar este celular. Revisa que salga este mismo número:</p>
      <div class="numero-enlace" aria-label="Número ${n.split('').join(' ')}">${n.slice(0, 3)} ${n.slice(3)}</div>
      <p class="tenue centro chico">Si es el mismo, toca «Sí, conectar» en la computadora. Si no, toca «No fui yo».</p>`
    : `<p>Con Cliks abierta, tu computadora te va a preguntar si quieres conectar este celular.</p>
      <div class="esperando-compu" role="status"><span class="puntos-espera" aria-hidden="true"><i></i><i></i><i></i></span>Esperando a tu computadora…</div>`}
    ${ent && ent.contrasena === null && ent.conContrasena ? '<p class="tenue chico">¿Quieres entrar sin la computadora la próxima vez? Actívalo en Cliks de tu computadora: Configuración → Celular.</p>' : ''}
    <button class="btn gris ancho" data-acc="entrar-cancelar" style="margin-top:26px">Cancelar</button></div>`;
};

function ocupado(boton, si) {
  if (!boton) return;
  if (si) { boton.dataset.txt = boton.textContent; boton.disabled = true; boton.classList.add('gira'); boton.textContent = 'Un momento…'; }
  else { boton.disabled = false; boton.classList.remove('gira'); if (boton.dataset.txt) boton.textContent = boton.dataset.txt; }
}
function errorEnForma(f, msg, campo) {
  const err = $('[data-err]', f);
  if (err) { err.hidden = !msg; err.textContent = msg || ''; }
  if (campo) { campo.classList.remove('tiembla'); void campo.offsetWidth; campo.classList.add('tiembla', 'error'); campo.focus(); }
}
function cancelarEntrada(msg = '') {
  ent = null; entTurno++;
  pantallaConectar(msg);
}

// Qué botones enseñar: sólo los que ya tienen su llave puesta en el servidor. Se recuerda para no parpadear la próxima vez.
async function revisarProveedores() {
  try {
    const corta = new AbortController(); setTimeout(() => corta.abort(), 60000);
    const r = await fetch(SERVIDOR + '/auth/proveedores', { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: corta.signal });
    if (!r.ok) return;
    const d = await r.json(), nuevo = { apple: d.apple === true, google: d.google === true };
    const cambio = nuevo.apple !== PROVEEDORES.apple || nuevo.google !== PROVEEDORES.google;
    PROVEEDORES = nuevo;
    try { localStorage.setItem('cliks-proveedores', JSON.stringify(nuevo)); } catch (e) {}
    const f = $('[data-entrar]');
    const tocando = f && ([...f.querySelectorAll('input')].some((i) => i.value && i !== $('[data-correo]', f)) || f.contains(document.activeElement));
    if (cambio && modo === 'sin' && !ent && $('.portada') && f && !tocando) pantallaConectar();
  } catch (e) { /* sin internet: se queda como estaba */ }
}

// Entrar con Google (o Apple): PKCE como en la compu. El secreto (verificador) se queda en ESTE celular; al servidor sólo va su huella.
const VERIF_OK = /^[A-Za-z0-9_-]{43,128}$/;
async function entrarCon(prov) {
  const verificador = aB64url(crypto.getRandomValues(new Uint8Array(48)));
  const estado = aB64url(crypto.getRandomValues(new Uint8Array(18)));
  const reto = aB64url(await crypto.subtle.digest('SHA-256', aBytes(verificador)));
  try { localStorage.setItem('cliks-entrada-externa', JSON.stringify({ prov, verificador, estado, t: Date.now() })); }
  catch (e) { return aviso('Este navegador no deja guardar el paso. Usa tu correo.', 'rojo'); }
  location.href = `${SERVIDOR}/auth/${encodeURIComponent(prov)}/ir?` + new URLSearchParams({ puerto: 'celular', reto, estado });
}
// Al regresar de Google: cliks.mx/app/#externo=google&estado=…&codigo=… (lo de después del «#» nunca sale del celular).
function externoDeLaDireccion() {
  const h = location.hash || '';
  if (!/^#externo=/.test(h)) return null;
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  const q = new URLSearchParams(h.slice(1));
  let guardado = null;
  try { guardado = JSON.parse(localStorage.getItem('cliks-entrada-externa') || 'null'); localStorage.removeItem('cliks-entrada-externa'); } catch (e) {}
  return { q, guardado };
}
async function terminarExterno({ q, guardado }) {
  const nombre = q.get('externo') === 'apple' ? 'Apple' : 'Google';
  if (!guardado || guardado.estado !== q.get('estado') || !VERIF_OK.test(guardado.verificador || '') || Date.now() - guardado.t > 15 * 60e3) {
    return pantallaConectar(`No se pudo terminar de entrar con ${nombre}. Vuelve a tocar el botón.`);
  }
  if (q.get('error')) return pantallaConectar(q.get('error') === 'cancelado' ? '' : q.get('error'));
  pantallaSola(P.conectando());
  try {
    const par = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);
    const pub = new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey));
    const compromiso = aHex(await crypto.subtle.digest('SHA-256', pub));
    const r = await pedir('/sincronizacion/entrar/externo', { codigo: q.get('codigo') || '', verificador: guardado.verificador, compromiso, etiqueta: etiquetaDelCelular() }, true);
    if (!r || !correoConForma(r.correo || '') || typeof r.boleto !== 'string') throw new Error('Algo falló. Intenta de nuevo.');
    ultimoCorreo = r.correo;
    ent = { turno: ++entTurno, correo: r.correo, contrasena: null, conContrasena: false, boleto: r.boleto, privada: par.privateKey, pub };
    pantallaSola(P.entrarEsperando());
    esperarCompu(ent.turno);
  } catch (e) { pantallaConectar(e.message || 'Algo falló. Intenta de nuevo.'); }
}

// Paso 1: correo (+ contraseña). El servidor manda el código al correo.
async function empezarEntrada(f, conContrasena) {
  const campoCorreo = $('[data-correo]', f), campoClave = $('[data-contrasena]', f), boton = $('button[type="submit"]', f);
  const correo = String(campoCorreo.value || '').trim().toLowerCase();
  const contrasena = conContrasena ? String(campoClave.value || '') : '';
  ultimoCorreo = correo;
  if (!correoConForma(correo)) return errorEnForma(f, correo ? 'Ese correo no se ve bien.' : 'Escribe tu correo.', campoCorreo);
  if (conContrasena && !contrasena) return errorEnForma(f, 'Escribe tu contraseña, o toca «No tengo contraseña».', campoClave);
  errorEnForma(f, '');
  if (modo === 'ejemplo') { modo = 'sin'; CLIENTES = []; generado = null; }
  ocupado(boton, true);
  try {
    const r = await pedir('/sincronizacion/entrar/iniciar', { correo, contrasena: contrasena || null, etiqueta: etiquetaDelCelular() }, true);
    if (!r || typeof r.boleto !== 'string') throw new ErrorServidor('Algo falló. Intenta de nuevo en un momento.', 0);
    ent = { turno: ++entTurno, correo, contrasena: contrasena || null, conContrasena: !!contrasena, boleto: r.boleto };
    pantallaSola(P.entrarCodigo(correo));
    setTimeout(() => { const c = $('[data-cifras]'); if (c) c.focus(); }, 60);
  } catch (e) {
    ocupado(boton, false);
    errorEnForma(f, e.message || 'Algo falló. Intenta de nuevo.', e.codigo === 401 ? campoClave : null);
  }
}

async function otroCodigoDeEntrada(boton) {
  if (!ent) return cancelarEntrada();
  boton.disabled = true;
  try {
    const r = await pedir('/sincronizacion/entrar/iniciar', { correo: ent.correo, contrasena: ent.contrasena, etiqueta: etiquetaDelCelular() }, true);
    ent.boleto = r.boleto;
    aviso('Te mandamos otro código');
  } catch (e) { aviso(e.message || 'No se pudo mandar. Intenta de nuevo.', 'rojo'); }
  finally { setTimeout(() => { boton.disabled = false; }, 30000); }        // el servidor pide 30 s entre códigos
}

// Paso 2: el código del correo. Aquí el celular ya se compromete con su llave (forma A).
async function mandarCodigoDeEntrada(f) {
  if (!ent) return cancelarEntrada();
  const campo = $('[data-cifras]', f), boton = $('button[type="submit"]', f);
  const codigo = String(campo.value || '').replace(/\D/g, '');
  if (codigo.length !== 6) return errorEnForma(f, 'El código tiene 6 números.', campo);
  if (boton.disabled) return;
  errorEnForma(f, '');
  ocupado(boton, true);
  const turno = ent.turno;
  try {
    if (!ent.privada) {
      const par = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);
      ent.privada = par.privateKey;
      ent.pub = new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey));
    }
    const compromiso = aHex(await crypto.subtle.digest('SHA-256', ent.pub));
    const r = await pedir('/sincronizacion/entrar/codigo', { correo: ent.correo, boleto: ent.boleto, codigo, compromiso }, true);
    if (!ent || ent.turno !== turno) return;
    if (r.modo === 'contrasena') {
      const texto = await abrirConContrasena(r);
      ent = null; entTurno++;
      return conectarOPreguntar(texto);
    }
    ent.contrasena = null;                 // ya no hace falta: se borra de la memoria
    pantallaSola(P.entrarEsperando());
    esperarCompu(turno);
  } catch (e) {
    if (!ent || ent.turno !== turno) return;
    ocupado(boton, false);
    if (e.message === MENSAJE_VENCIDO) return cancelarEntrada(e.message);
    errorEnForma(f, e.message || 'Algo falló. Intenta de nuevo.', campo);
  }
}
const MENSAJE_VENCIDO = 'Este intento ya venció. Vuelve a empezar.';

// Forma B: la llave del resumen viene cerrada con la contraseña; se abre aquí y se arma el mismo código del QR.
async function abrirConContrasena(r) {
  const e = r.envuelta || {}, vueltas = Number(e.vueltas);
  if (!Number.isInteger(vueltas) || vueltas < 600000 || vueltas > 5000000 || !/^[A-Za-z0-9_-]{22,64}$/.test(r.token_celular || '')) {
    throw new Error('Lo que mandó el servidor no se ve bien. Conecta este celular con el código QR.');
  }
  try {
    const base = await crypto.subtle.importKey('raw', aBytes(ent.contrasena.normalize('NFKC')), 'PBKDF2', false, ['deriveKey']);
    const llave = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: deB64(e.sal), iterations: vueltas }, base,
      { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const crudo = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deB64(e.nonce), additionalData: aBytes('cliks-llave-v1|' + ent.correo), tagLength: 128 },
      llave, deB64(e.cifrado));
    return `${PREFIJO}${aB64url(crudo)}.${r.token_celular}.${ent.correo}`;
  } catch (x) {
    throw new Error('No se pudo abrir con tu contraseña. Conecta este celular con el código QR y vuelve a activar «Entrar sin esta computadora».');
  } finally { ent.contrasena = null; }
}

// Forma A: preguntar al servidor si la computadora ya contestó. Cada 2.5 s el primer minuto y medio, luego cada 5 s.
async function esperarCompu(turno) {
  const inicio = Date.now();
  let pausa = 0;
  const sigue = () => ent && ent.turno === turno;
  while (sigue()) {
    await espera(pausa || 2500);
    if (!sigue()) return;
    let r;
    try {
      r = await pedir('/sincronizacion/entrar/estado', { correo: ent.correo, boleto: ent.boleto }, true);
      pausa = Date.now() - inicio < 90000 ? 2500 : 5000;
    } catch (e) {
      if (!sigue()) return;
      if (e.codigo === 0 || e.codigo === 429 || e.codigo >= 500) { pausa = Math.min((pausa || 2500) * 2, 15000); continue; }
      return cancelarEntrada(e.message);
    }
    if (!sigue()) return;
    try {
      if (r.pub_compu) {
        const pc = deB64url(r.pub_compu);
        if (pc.length !== 65 || pc[0] !== 4) throw new Error('mala');
        if (ent.pubCompu && aB64url(ent.pubCompu) !== aB64url(pc)) return cancelarEntrada('Algo cambió a la mitad. Vuelve a empezar.');
        ent.pubCompu = pc;
        if (!ent.revelada) {
          const rv = await pedir('/sincronizacion/entrar/revelar', { correo: ent.correo, boleto: ent.boleto, pub_celular: aB64url(ent.pub) }, true);
          if (!sigue()) return;
          if (!rv.listo) return cancelarEntrada('Algo cambió a la mitad. Vuelve a empezar.');
          ent.revelada = true;
          ent.numero = await numeroDeEnlace(ent.pub, ent.pubCompu);
          pantallaSola(P.entrarEsperando()); vibrar(8);
        }
      }
      if (r.estado === 'rechazada') return cancelarEntrada('Tu computadora no aprobó la conexión. Si no fuiste tú, cambia tu contraseña.');
      if (r.estado === 'aprobada') {
        if (!ent.revelada || !r.sobre) return cancelarEntrada('Algo cambió a la mitad. Vuelve a empezar.');
        const texto = await abrirSobre(r.sobre);
        let cod;
        try { cod = leerCodigo(texto); } catch (x) { cod = null; }
        if (!cod || cod.correo !== ent.correo) return cancelarEntrada('Lo que mandó tu computadora no se pudo abrir. Vuelve a empezar.');
        ent = null; entTurno++;
        return conectarOPreguntar(texto);
      }
    } catch (e) {
      if (!sigue()) return;
      if (e instanceof ErrorServidor && (e.codigo === 0 || e.codigo === 429 || e.codigo >= 500)) { pausa = 5000; continue; }
      return cancelarEntrada(e instanceof ErrorServidor ? e.message : 'Lo que mandó tu computadora no se pudo abrir. Vuelve a empezar.');
    }
  }
}
// Las 6 cifras: las mismas que calcula la computadora (automatizacion/entrada_celular.py → numero).
async function numeroDeEnlace(pubCel, pubCompu) {
  const h = new DataView(await crypto.subtle.digest('SHA-256', juntar(aBytes(ETIQUETA_SOBRE), pubCel, pubCompu)));
  return String(h.getUint32(0) % 1000000).padStart(6, '0');
}
async function abrirSobre(sobre) {
  const suya = await crypto.subtle.importKey('raw', ent.pubCompu, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const compartido = await crypto.subtle.deriveBits({ name: 'ECDH', public: suya }, ent.privada, 256);
  const base = await crypto.subtle.importKey('raw', compartido, 'HKDF', false, ['deriveKey']);
  const info = aBytes(ETIQUETA_SOBRE + ent.correo);
  const llave = await crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: await crypto.subtle.digest('SHA-256', juntar(ent.pub, ent.pubCompu)), info },
    base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  const claro = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deB64(sobre.nonce), additionalData: info, tagLength: 128 }, llave, deB64(sobre.cifrado));
  return new TextDecoder().decode(claro);
}
P.buscar = () => `<div class="busca-cab"><label class="campo-busca">${IC.buscar}<input type="search" data-q placeholder="Cliente o RFC" autocomplete="off" aria-label="Buscar cliente o RFC"></label><button class="cancelar" data-atras>Cancelar</button></div>
  <div class="pad" data-res></div>`;
let recientes = [];
function pintarBusqueda(p) {
  const q = norm(($('[data-q]', p).value || '').trim()), caja = $('[data-res]', p);
  if (!q) { const l = recientes.map(porRfc).filter(Boolean); caja.innerHTML = l.length ? `<h2 class="mes">Recientes</h2><div class="lista">${l.map(fila).join('')}</div>` : ''; return; }
  const l = ordenar(CLIENTES).filter((c) => norm(c.nombre).includes(q) || norm(c.rfc).includes(q));
  caja.innerHTML = l.length ? `<h2 class="mes">${plural(l.length, 'cliente', 'clientes')}</h2><div class="lista">${l.map(fila).join('')}</div>`
    : `<div class="vacio">Ningún cliente coincide con “${escapar(q)}”.<br>Prueba con parte del nombre o del RFC.</div>`;
}

const tarjetaPdf = (c, tipo, cls, extra) => {
  const f = fechaDoc(c, tipo);
  return hayPdf(c, tipo)
    ? `<button class="pdf-f" data-acc="pdf" data-quien="${escapar(c.rfc)}" data-tipo="${tipo}"><span class="pdf-ic ${cls}">${IC.doc}<i>PDF</i></span><span class="txt"><b>${DOC[tipo]}</b><small>${extra}${f ? fecha(f) : '—'} · ${tamano(kbPdf(c, tipo))}</small></span>${IC.flecha}</button>`
    : `<div class="pdf-f sin"><span class="pdf-ic">${IC.doc}<i>PDF</i></span><span class="txt"><b>${DOC[tipo]}</b><small>${f ? `${fecha(f)} · el PDF está en tu computadora` : 'Todavía no se descarga'}</small></span></div>`;
};
P.ficha = (c) => {
  const o = opinion(c), oi = opinionImss(c), k = consejo(c);
  const vCls = vencida(c) ? 'rojo' : porVencer(c) ? 'ambar' : '';
  const vTxt = !c.venceF ? 'Sin registrar' : c.vence < 0 ? `Vencida hace ${plural(-c.vence, 'día', 'días')}` : c.vence === 0 ? 'Vence hoy' : `Vence en ${plural(c.vence, 'día', 'días')}`;
  const cuando = c.resF ? `Descargada ${cuandoFue(c.resF)}` : 'Se descarga en la próxima consulta de tu computadora';
  return `${cab(c.nombre)}
    <div class="pad">
      <div class="quien" data-titulo>${av(c, 'chico')}<span>${escapar(c.nombre)}${c.ok ? IC.sello : ''}${c.fav ? IC.ancla : ''}</span></div>
      <div class="num sm ${o.cls}">${o.t}</div><div class="cuando">${cuando}</div>
      ${hayPdf(c, 'opinion') ? `<div class="acciones-f"><button class="btn presiona" data-acc="pdf" data-quien="${escapar(c.rfc)}" data-tipo="opinion">${IC.doc}Ver opinión</button><button class="btn gris presiona" data-acc="compartir" data-quien="${escapar(c.rfc)}" data-tipo="opinion">${IC.compartir}Compartir</button></div>` : ''}
      ${k ? `<div class="alerta ${k.cls}"><i class="al-ic">${IC.alerta}</i><div><b>${k.t}</b><span>${k.s}</span></div></div>` : ''}
      <h2 class="sec">Datos</h2>
      <div class="caja-datos"><div class="dato"><span>RFC</span><b class="rfc">${escapar(c.rfc)}<button class="copia-b" data-acc="copiar-rfc" data-v="${escapar(c.rfc)}" aria-label="Copiar RFC">${IC.copiar}</button></b></div>
      <div class="dato"><span>e.firma</span><b class="${vCls}">${vTxt}</b></div>
      ${c.venceF ? `<div class="dato"><span>Fecha de la e.firma</span><b>${fecha(c.venceF)}</b></div>` : ''}
      ${c.imss ? `<div class="dato"><span>Opinión del IMSS</span><b class="${oi.cls}">${oi.t}</b></div>` : ''}
      </div><h2 class="sec">Documentos</h2>
      <div class="docs-pdf">${tarjetaPdf(c, 'opinion', o.cls, `<span class="${o.cls}">${o.t}</span> · `)}${tarjetaPdf(c, 'constancia', '', '')}${c.imss ? tarjetaPdf(c, 'imss', oi.cls, `<span class="${oi.cls}">${oi.t}</span> · ${c.imss.trab !== null ? `${plural(c.imss.trab, 'trabajador', 'trabajadores')} · ` : ''}`) : ''}</div>
      <div class="nota-doc">${IC.candado}<span>${hayPdf(c, 'opinion') || hayPdf(c, 'constancia') || hayPdf(c, 'imss')
        ? 'Cifrados de punta a punta y guardados en este celular: se abren aunque no tengas internet. Tu e.firma y tus contraseñas nunca salen de tu computadora.'
        : 'Los PDF llegan cifrados cuando tu computadora los manda. Tu e.firma y tus contraseñas nunca salen de tu computadora.'}</span></div>
    </div>`;
};

// ───────────── Los PDF de la opinión y la constancia (1.44) ─────────────
// La computadora los manda CIFRADOS con la misma llave del QR. Aquí se guardan así, cifrados, y se abren sólo al verlos.
// El nombre con que el servidor los guarda (`id`) es una huella que no dice de qué cliente son.
const DOC = { opinion: 'Opinión de cumplimiento', constancia: 'Constancia de situación fiscal', imss: 'Opinión del IMSS' };
const pdfDe = (d) => (d && d.pdf && /^[0-9a-f]{32}$/.test(String(d.pdf.id)) && Number.isFinite(+d.pdf.v)
  ? { id: String(d.pdf.id), v: +d.pdf.v, kb: Math.max(1, Math.round(+d.pdf.kb || 0)) } : null);
const EJEMPLO_KB = { opinion: 84, constancia: 126, imss: 61 };
const infoPdf = (c, tipo) => (tipo === 'opinion' ? c.pdfOp : tipo === 'imss' ? (c.imss && c.imss.pdf) : c.pdfCons) || null;
const hayPdf = (c, tipo) => modo === 'ejemplo' ? !!fechaDoc(c, tipo) : !!infoPdf(c, tipo);
const kbPdf = (c, tipo) => (modo === 'ejemplo' ? EJEMPLO_KB[tipo] : (infoPdf(c, tipo) || {}).kb || 0);
const tamano = (kb) => (kb >= 1000 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`);
const fechaDoc = (c, tipo) => (tipo === 'opinion' ? c.resF : tipo === 'imss' ? (c.imss && c.imss.f) : c.consF);
function nombreArchivo(c, tipo) {
  const f = fechaDoc(c, tipo), dia = f ? `_${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}` : '';
  return `${{ opinion: 'Opinion', constancia: 'Constancia', imss: 'Opinion_IMSS' }[tipo] || 'Documento'}_${c.rfc.replace(/[^A-Za-z0-9]/g, '')}${dia}.pdf`;
}
const LISTOS = new Map();          // id → {v, archivo}: los ya abiertos, sólo mientras la app está abierta
const ABRIENDO = new Map();
async function paqueteDePdf(info, { soloGuardado = false } = {}) {
  const guardadoAqui = await guardado('pdf:' + info.id);
  if (guardadoAqui && guardadoAqui.v === info.v) return guardadoAqui;
  if (soloGuardado) return guardadoAqui || null;
  try {
    const r = await pedir('/sincronizacion/pdf/bajar', { correo: cuenta.correo, token_celular: cuenta.secreto, clave: info.id });
    const pk = { v: +r.version, nonce: String(r.nonce), datos: deB64(String(r.cifrado)) };
    await guardar('pdf:' + info.id, pk);
    return pk;
  } catch (e) {
    if (guardadoAqui) return guardadoAqui;          // sin internet: el que ya estaba guardado (puede ser el anterior)
    throw e;
  }
}
function abrirPdf(c, tipo) {
  const info = infoPdf(c, tipo);
  if (!info || modo !== 'conectado' || !cuenta) return Promise.reject(new Error('Este PDF todavía no llega de tu computadora.'));
  const ya = LISTOS.get(info.id);
  if (ya && ya.v === info.v) return Promise.resolve(ya.archivo);
  if (ABRIENDO.has(info.id)) return ABRIENDO.get(info.id);
  const pr = (async () => {
    const pk = await paqueteDePdf(info);
    const aad = new TextEncoder().encode(`cliks-pdf-v1|${cuenta.correo}|${info.id}|${pk.v}`);
    let claro;
    try {
      claro = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deB64(pk.nonce), additionalData: aad, tagLength: 128 }, await llaveDe(cuenta), pk.datos));
    } catch (e) { throw new Error('No se pudo abrir el PDF. Abre Cliks en tu computadora para que lo mande otra vez.'); }
    if (String.fromCharCode(...claro.subarray(0, 5)) !== '%PDF-') throw new Error('Eso no es un PDF.');
    const archivo = new File([claro], nombreArchivo(c, tipo), { type: 'application/pdf' });
    LISTOS.set(info.id, { v: info.v, archivo });
    return archivo;
  })().finally(() => ABRIENDO.delete(info.id));
  ABRIENDO.set(info.id, pr);
  return pr;
}
// Al abrir la ficha se preparan sus dos PDF: así «Compartir» abre el menú del celular al primer toque.
function prepararPdfs(c) {
  if (modo !== 'conectado') return;
  ['opinion', 'constancia', 'imss'].forEach((t) => { if (infoPdf(c, t)) abrirPdf(c, t).catch(() => {}); });
}
// Después de cada actualización se bajan (cifrados) los que falten, para que se abran aunque no haya internet, y se borran
// los que ya no están en el resumen.
let bajandoPdfs = false;
async function guardarPdfsParaSinInternet() {
  if (bajandoPdfs || modo !== 'conectado' || !cuenta) return;
  bajandoPdfs = true;
  try {
    const vigentes = new Map();
    CLIENTES.forEach((c) => [c.pdfOp, c.pdfCons, c.imss && c.imss.pdf].forEach((i) => { if (i) vigentes.set(i.id, i); }));
    for (const k of await clavesGuardadas()) if (k.startsWith('pdf:') && !vigentes.has(k.slice(4))) await borrarGuardado(k);
    for (const info of vigentes.values()) {
      if (modo !== 'conectado' || !cuenta) return;
      const ya = await guardado('pdf:' + info.id);
      if (ya && ya.v === info.v) continue;
      try { await paqueteDePdf(info); } catch (e) { return; }      // sin internet o pide esperar: otro día
    }
  } finally { bajandoPdfs = false; }
}
function descargar(archivo) {
  const u = URL.createObjectURL(archivo), a = document.createElement('a');
  a.href = u; a.download = archivo.name; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 60e3);
  aviso('PDF guardado en Descargas');
}
// Compartir: el menú de siempre del celular (WhatsApp, Correo, Guardar en Archivos, Imprimir…). Si el navegador no sabe
// compartir archivos, se descarga.
function compartirPdf(c, tipo, soloGuardar = false) {
  if (modo === 'ejemplo') return aviso('Conecta tu computadora para ver y compartir los PDF', 'azul');
  const info = infoPdf(c, tipo);
  if (!info) return aviso('Este PDF todavía no llega de tu computadora', 'ambar');
  const ya = LISTOS.get(info.id);
  if (!ya || ya.v !== info.v) {
    aviso('Preparando el PDF…', 'azul');
    abrirPdf(c, tipo).then(() => aviso('Listo. Toca otra vez para compartirlo', 'azul'), (e) => aviso(e.message, 'rojo'));
    return;
  }
  const archivo = ya.archivo;
  const puede = (() => { try { return !!(navigator.canShare && navigator.canShare({ files: [archivo] })); } catch (e) { return false; } })();
  if (puede && (!soloGuardar || ES_IOS)) {
    navigator.share({ files: [archivo], title: archivo.name }).catch((e) => { if (e && e.name !== 'AbortError') descargar(archivo); });
    return;
  }
  descargar(archivo);
}
// El visor: el PDF mismo dentro de la app cuando el navegador sabe mostrarlo; si no, una tarjeta para abrirlo o compartirlo.
const verEnLaApp = () => navigator.pdfViewerEnabled === true || (ES_IOS && navigator.pdfViewerEnabled !== false);
P.pdf = (c, tipo) => `<header class="fcab ver-t"><button class="ic-btn" data-atras aria-label="Atrás">${IC.atras}</button><div class="t">${DOC[tipo]}</div><div class="fder"><button class="ic-btn" data-acc="compartir" data-quien="${escapar(c.rfc)}" data-tipo="${tipo}" aria-label="Compartir">${IC.compartir}</button></div></header>
  <div class="visor-pdf" data-visor><div class="visor-carga"><span class="gira">${IC.reloj}</span>Abriendo…</div></div>
  <div class="visor-pie"><button class="btn presiona" data-acc="compartir" data-quien="${escapar(c.rfc)}" data-tipo="${tipo}">${IC.compartir}Compartir</button><button class="btn gris presiona" data-acc="guardar-pdf" data-quien="${escapar(c.rfc)}" data-tipo="${tipo}">${IC.bajar}Guardar</button></div>`;
async function pintarVisor(p, c, tipo) {
  const caja = $('[data-visor]', p);
  let archivo;
  try { archivo = await abrirPdf(c, tipo); } catch (e) {
    caja.innerHTML = `<div class="visor-tarjeta">${IC.alerta}<b>No se pudo abrir</b><small>${escapar(e.message || 'Intenta de nuevo en un momento.')}</small></div>`;
    return;
  }
  if (!p.isConnected) return;
  const u = URL.createObjectURL(archivo); p._url = u;
  if (verEnLaApp()) {
    caja.classList.add('con-marco');
    caja.innerHTML = `<iframe class="marco-pdf" title="${escapar(DOC[tipo])} de ${escapar(c.nombre)}" src="${u}#view=FitH"></iframe>`;
  } else {
    caja.innerHTML = `<div class="visor-tarjeta"><span class="pdf-ic grande-ic">${IC.doc}<i>PDF</i></span><b>${escapar(archivo.name)}</b><small>${tamano(Math.max(1, Math.round(archivo.size / 1024)))}</small>
      <a class="btn presiona" href="${u}" target="_blank" rel="noopener">Abrir</a></div>`;
  }
}

// ───────────── Candado: código de 4 números y Face ID (1.44, como Revolut) ─────────────
// Fondo azul, el asterisco gira y sube con «Cliks», y queda sólo el teclado. Si está encendido Face ID (o la huella en
// Android), entra con eso y el teclado sólo aparece si no te reconoce.
// Ojo: es una puerta para quien agarre tu celular desbloqueado. El código se guarda como huella (PBKDF2), nunca en texto.
// Face ID lo revisa el celular (WebAuthn con una llave de este aparato); tu cara nunca le llega a Cliks.
const BIO = ES_ANDROID ? 'huella' : ES_IOS ? 'Face ID' : 'Touch ID';
const BIO_IC = ES_ANDROID ? IC.huella : IC.cara;
const BIO_LARGO = ES_ANDROID ? 'tu huella' : BIO;
const MAX_FALLOS = 10, VUELTAS = 150000, MINUTO_FUERA = 60e3;
let CANDADO = null;                // lo guardado: {sal, hash, vueltas, fallos, bio, credId}
let hayBio = false;
async function revisarBio() {
  try { hayBio = !!(window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch (e) { hayBio = false; }
}
async function huellaDeCodigo(codigo, sal, vueltas) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(codigo), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: vueltas }, base, 256));
}
const mismos = (a, b) => { if (!a || !b || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; };
async function ponerCodigo(codigo) {
  const sal = crypto.getRandomValues(new Uint8Array(16));
  const nuevo = { ...(CANDADO || { bio: false, credId: null }), sal, vueltas: VUELTAS, hash: await huellaDeCodigo(codigo, sal, VUELTAS), fallos: 0 };
  await guardar('candado', nuevo);
  CANDADO = nuevo;
}
async function crearBio() {
  const cred = await navigator.credentials.create({ publicKey: {
    rp: { name: 'Cliks' },
    user: { id: crypto.getRandomValues(new Uint8Array(16)), name: cuenta ? cuenta.correo : 'Cliks', displayName: 'Cliks en este celular' },
    challenge: crypto.getRandomValues(new Uint8Array(32)),
    pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
    authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
    timeout: 60000, attestation: 'none' } });
  CANDADO.bio = true; CANDADO.credId = new Uint8Array(cred.rawId);
  await guardar('candado', CANDADO);
}
async function pedirBio() {
  const r = await navigator.credentials.get({ publicKey: {
    challenge: crypto.getRandomValues(new Uint8Array(32)),
    allowCredentials: [{ type: 'public-key', id: CANDADO.credId, transports: ['internal'] }],
    userVerification: 'required', timeout: 60000 } });
  const datos = new Uint8Array(r.response.authenticatorData);
  if (!(datos[32] & 0x04)) throw new Error('no verificó');            // la bandera «el celular sí revisó que eres tú»
}
const conBio = () => !!(CANDADO && CANDADO.bio && CANDADO.credId && hayBio);

const SIMBOLO_B = SIMBOLO.replace(/#2f6fed/g, '#fff');
const TXT_CAND = { crear: ['Crea tu código', '4 números para entrar a Cliks'], confirmar: ['Confirma tu código', 'Escríbelo otra vez'], entrar: ['Escribe tu código', ''] };
let cand = null;
function candado(modoC, alAbrir, { cancelable = false } = {}) {
  $('#candado')?.remove(); $('#cortina')?.remove();
  const el = document.createElement('div'); el.id = 'candado'; el.className = 'cand splash';
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Entrar a Cliks');
  const teclas = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'bio', '0', 'borrar'];
  el.innerHTML = `${cancelable ? '<button class="c-cancelar" data-k="cancelar">Cancelar</button>' : ''}<div class="c-marca"><span class="c-simb">${SIMBOLO_B}</span><span class="c-nom">Cliks</span></div>
    <div class="c-panel"><p class="c-tit"></p><p class="c-sub" aria-live="polite"></p><div class="c-puntos" aria-hidden="true">${'<i></i>'.repeat(4)}</div>
      <div class="c-teclas">${teclas.map((k) => (k === 'bio' ? `<button class="c-k c-bio" data-k="bio" aria-label="Usar ${BIO}">${BIO_IC}</button>`
        : k === 'borrar' ? `<button class="c-k c-borra" data-k="borrar" aria-label="Borrar">${IC.borrarTecla}</button>` : `<button class="c-k" data-k="${k}">${k}</button>`)).join('')}</div>
      <button class="c-olvide" data-k="olvide">¿Olvidaste tu código?</button></div>`;
  $('#tel').appendChild(el);
  cand = { el, modo: modoC, val: '', primero: '', alAbrir, ocupado: false };
  const bio = modoC === 'entrar' && conBio();
  if (bio) el.classList.add('solo-bio');
  pintarCand();
  setTimeout(() => {
    el.classList.remove('splash');
    if (bio) setTimeout(() => usarBio(true), 450); else $('.c-k', el)?.focus({ preventScroll: true });
  }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 300 : 1100);
}
function pintarCand() {
  if (!cand) return;
  const { el, modo: m, val } = cand;
  $('.c-tit', el).textContent = TXT_CAND[m][0];
  const sub = $('.c-sub', el);
  if (!sub.dataset.err) {
    const quedan = CANDADO ? MAX_FALLOS - (CANDADO.fallos || 0) : MAX_FALLOS;
    sub.textContent = m === 'entrar' && quedan <= 5 ? `Te quedan ${plural(quedan, 'intento', 'intentos')}` : TXT_CAND[m][1];
  }
  $$('.c-puntos i', el).forEach((x, k) => x.classList.toggle('on', k < val.length));
  $('.c-bio', el).style.visibility = m === 'entrar' && conBio() ? 'visible' : 'hidden';
  $('.c-olvide', el).style.visibility = m === 'entrar' ? 'visible' : 'hidden';
}
function errorCand(txt) {
  const c = cand, pts = $('.c-puntos', c.el), sub = $('.c-sub', c.el);
  pts.classList.remove('tiembla'); void pts.offsetWidth; pts.classList.add('tiembla'); vibrar(60);
  sub.textContent = txt; sub.dataset.err = '1'; c.pausa = true;           // mientras tiembla no se escribe
  setTimeout(() => { c.pausa = false; if (cand !== c) return; c.val = ''; pintarCand(); }, 550);
  setTimeout(() => { if (cand === c && !c.val) { delete sub.dataset.err; pintarCand(); } }, 2200);
}
async function teclaCand(k) {
  if (!cand || cand.ocupado) return;
  if (k === 'bio') return usarBio(false);
  if (k === 'olvide') return preguntarOlvide();
  if (k === 'cancelar') { const el = cand.el; cand = null; el.classList.add('sale'); return setTimeout(() => el.remove(), 450); }
  if (k === 'olvide-no') { $('.c-pregunta', cand.el)?.remove(); return; }
  if (k === 'olvide-si') return olvideMiCodigo();
  if (cand.pausa) return;
  if (k === 'borrar') { cand.val = cand.val.slice(0, -1); return pintarCand(); }
  if (!/^\d$/.test(k) || cand.val.length >= 4) return;
  if (!cand.val) { delete $('.c-sub', cand.el).dataset.err; }
  cand.val += k; vibrar(6); pintarCand();
  if (cand.val.length < 4) return;
  const c = cand; c.ocupado = true;
  await espera(140);
  try {
    if (c.modo === 'crear') { c.primero = c.val; c.val = ''; c.modo = 'confirmar'; return pintarCand(); }
    if (c.modo === 'confirmar') {
      if (c.val !== c.primero) { c.modo = 'crear'; c.primero = ''; return errorCand('No coinciden. Créalo otra vez.'); }
      await ponerCodigo(c.val);
      return abrirCand();
    }
    if (!CANDADO) return abrirCand();
    const ok = mismos(await huellaDeCodigo(c.val, CANDADO.sal, CANDADO.vueltas || VUELTAS), CANDADO.hash);
    if (ok) { if (CANDADO.fallos) { CANDADO.fallos = 0; await guardar('candado', CANDADO); } return abrirCand(); }
    CANDADO.fallos = (CANDADO.fallos || 0) + 1;
    await guardar('candado', CANDADO);
    if (CANDADO.fallos >= MAX_FALLOS) return olvideMiCodigo(true);
    errorCand(CANDADO.fallos >= MAX_FALLOS - 5 ? `Código incorrecto. Te quedan ${plural(MAX_FALLOS - CANDADO.fallos, 'intento', 'intentos')}` : 'Código incorrecto');
  } finally { c.ocupado = false; }
}
async function usarBio(solo) {
  if (!cand || cand.leyendo || !conBio()) { if (cand) cand.el.classList.remove('solo-bio'); return; }
  const c = cand; c.leyendo = true;
  try {
    await pedirBio();
    if (cand === c) abrirCand();
  } catch (e) {
    // No te reconoció, lo cancelaste o el navegador pide un toque primero: aparece el teclado (con el botón de Face ID).
    if (cand === c) { c.el.classList.remove('solo-bio'); pintarCand(); if (!solo) errorCand(`${BIO} no te reconoció. Escribe tu código.`); }
  } finally { c.leyendo = false; }
}
function abrirCand() {
  if (!cand) return;
  const { el, alAbrir } = cand; cand = null;
  if (alAbrir) alAbrir();
  el.classList.add('sale'); setTimeout(() => el.remove(), 450);
}
function preguntarOlvide() {
  const caja = document.createElement('div'); caja.className = 'c-pregunta';
  caja.innerHTML = `<div class="c-preg-in"><b>¿Olvidaste tu código?</b><p>Para entrar otra vez, este celular se desvincula y lo vuelves a conectar con el código QR de tu computadora. En tu computadora no cambia nada.</p>
    <button class="btn ancho presiona blanco-f" data-k="olvide-si">Desvincular este celular</button><button class="otra" data-k="olvide-no">Cancelar</button></div>`;
  cand.el.appendChild(caja);
}
async function olvideMiCodigo(porIntentos = false) {
  const el = cand && cand.el; cand = null;
  if (el) { el.style.pointerEvents = 'none'; $('.c-sub', el).textContent = 'Desvinculando…'; }
  try { if (cuenta) await pedir('/sincronizacion/celular/desvincularme', { correo: cuenta.correo, token_celular: cuenta.secreto }); } catch (e) { /* aunque no haya internet, aquí se borra todo */ }
  await olvidarEsteCelular();
  pantallaConectar(porIntentos ? 'Se escribió mal el código muchas veces y este celular se desvinculó. Conéctalo otra vez con el código de tu computadora.' : '');
  if (el) { el.classList.add('sale'); setTimeout(() => el.remove(), 450); }
}
// Borra todo lo de este celular: cuenta, resumen, PDF, código, Face ID y avisos.
async function olvidarEsteCelular() {
  try { const reg = await navigator.serviceWorker?.getRegistration('/app/'); const s = await reg?.pushManager?.getSubscription(); await s?.unsubscribe(); } catch (e) {}
  await borrarTodo();
  cuenta = null; CANDADO = null; AVISOS = { tipos: [] }; LISTOS.clear();
  if (cand) { cand.el.remove(); cand = null; }
  $('#cortina')?.remove();
}
function ofrecerBio() {
  if (!hayBio || !CANDADO || CANDADO.bio) return;
  abrirHoja(BIO, `<div class="face-of"><span class="face-g">${BIO_IC}</span><h3>¿Entrar con ${BIO_LARGO}?</h3>
    <p>Es más rápido que escribir tu código. ${ES_ANDROID ? 'Tu huella' : 'Tu cara'} nunca sale de tu celular: la revisa tu celular, no Cliks.</p>
    <button class="btn ancho presiona" data-acc="bio-si">Usar ${BIO}</button>
    <button class="otra" data-acc="bio-no">Ahora no</button></div>`);
}
async function encenderBio() {
  try { await crearBio(); aviso(`${BIO} activado`); return true; } catch (e) {
    aviso(e && e.name === 'NotAllowedError' ? `No se activó ${BIO}` : `Este celular no dejó usar ${BIO}`, 'ambar');
    return false;
  }
}
// Al salir de la app se tapa con el azul (para que no se vea en las apps abiertas) y, si pasó más de un minuto, pide entrar.
let fueraDesde = 0;
const conCandado = () => modo === 'conectado' && !!CANDADO;
document.addEventListener('visibilitychange', () => {
  if (!conCandado() || cand) return;
  if (document.hidden) {
    fueraDesde = Date.now();
    if (!$('#cortina')) { const c = document.createElement('div'); c.id = 'cortina'; c.innerHTML = `<span class="c-simb">${SIMBOLO_B}</span>`; $('#tel').appendChild(c); }
    return;
  }
  const cortina = $('#cortina');
  if (!cortina) return;
  if (Date.now() - fueraDesde > MINUTO_FUERA) { LISTOS.clear(); candado('entrar', null); }
  else { cortina.classList.add('sale'); setTimeout(() => cortina.remove(), 300); }
});

// ───────────── Avisos en este celular (1.44) ─────────────
// Cliks sólo manda un «toque» vacío: el texto del aviso lo arma este celular con tus datos cifrados (ver sw.js).
// En iPhone sólo funcionan con Cliks agregada a la pantalla de inicio (así lo pide Apple).
const TIPOS_AVISO = [['negativa', 'Opinión negativa', 'Cuando un cliente salga negativo'], ['efirma', 'e.firma por vencer', '15 días antes y el día que vence'],
  ['descarga', 'Descarga del día lista', 'Un aviso por día con el resumen']];
let AVISOS = { tipos: [] };
const avisosPosibles = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
function seccionAvisos() {
  if (modo !== 'conectado') return '';
  let cuerpo;
  if (!avisosPosibles()) {
    cuerpo = ES_IOS && !instalada()
      ? `<div class="grupo-ios con-ico"><button class="celda" data-ir="instalar">${ico('azul', IC.campana)}<span class="txt">Primero agrégala a tu pantalla de inicio<small>En iPhone, los avisos sólo llegan así</small></span>${IC.flecha}</button></div>`
      : '<p class="nota-sw">Este navegador no puede recibir avisos. Prueba con Safari o Chrome.</p>';
  } else {
    const bloqueados = Notification.permission === 'denied';
    cuerpo = `<div class="grupo-ios">${TIPOS_AVISO.map(([k, a, b]) => `<div class="celda sw-celda"><span class="txt">${a}<small>${b}</small></span><button class="sw" data-acc="aviso-tipo" data-tipo="${k}" role="switch" aria-checked="${AVISOS.tipos.includes(k)}" aria-label="${a}"${bloqueados ? ' disabled' : ''}></button></div>`).join('')}
      ${AVISOS.tipos.length && !bloqueados ? '<button class="celda" data-acc="probar-aviso"><span class="txt azul-t">Probar un aviso</span></button>' : ''}</div>
      <p class="nota-sw">${bloqueados ? 'Los avisos están bloqueados para Cliks. Actívalos en los ajustes de tu celular, en Notificaciones.' : 'Te llegan aunque Cliks esté cerrada. Cliks sólo manda un «toque»: el texto del aviso lo arma tu celular con tus datos cifrados.'}</p>`;
  }
  return `<h2 class="sub">Avisos en este celular</h2>${cuerpo}`;
}
async function claveDeAvisos() {
  let r;
  try { r = await fetch(SERVIDOR + '/sincronizacion/avisos/clave', { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' }); } catch (e) { throw new ErrorServidor('Sin conexión. Revisa tu internet.', 0); }
  if (!r.ok) throw new ErrorServidor(MENSAJES[r.status] || 'Algo falló. Intenta de nuevo en un momento.', r.status);
  const d = await r.json().catch(() => ({}));
  return typeof d.clave === 'string' && /^[A-Za-z0-9_-]{80,100}$/.test(d.clave) ? d.clave : null;
}
async function cambiarAviso(boton, tipo) {
  if (boton.disabled || !cuenta) return;
  const quiere = new Set(AVISOS.tipos);
  if (quiere.has(tipo)) quiere.delete(tipo); else quiere.add(tipo);
  boton.setAttribute('aria-checked', String(quiere.has(tipo))); vibrar();
  $$('[data-acc="aviso-tipo"]').forEach((b) => { b.disabled = true; });
  try {
    const reg = await navigator.serviceWorker.getRegistration('/app/');
    if (!quiere.size) {
      await pedir('/sincronizacion/avisos/quitar', { correo: cuenta.correo, token_celular: cuenta.secreto });
      try { const s = await reg?.pushManager.getSubscription(); await s?.unsubscribe(); } catch (e) {}
      AVISOS = { tipos: [] };
    } else {
      if (Notification.permission !== 'granted') {
        const p = await Notification.requestPermission();
        if (p !== 'granted') throw new ErrorServidor(p === 'denied' ? 'Bloqueaste los avisos. Actívalos en los ajustes de tu celular, en Notificaciones.' : 'Para recibir avisos, toca «Permitir».', -1);
      }
      if (!reg) throw new ErrorServidor('Cierra y vuelve a abrir Cliks, y prueba otra vez.', -1);
      let sus = await reg.pushManager.getSubscription();
      if (!sus) {
        const clave = await claveDeAvisos();
        if (!clave) throw new ErrorServidor('Los avisos todavía no están disponibles. Muy pronto.', 503);
        sus = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: deB64url(clave) });
      }
      const r = await pedir('/sincronizacion/avisos/suscribir', { correo: cuenta.correo, token_celular: cuenta.secreto, endpoint: sus.endpoint, tipos: [...quiere] });
      AVISOS = { tipos: Array.isArray(r.tipos) ? r.tipos.filter((t) => TIPOS_AVISO.some(([k]) => k === t)) : [...quiere] };
      if (!AVISOS.tipos.includes(tipo) && quiere.has(tipo)) throw new ErrorServidor('No se pudo encender ese aviso.', -1);
    }
    await guardar('avisos', AVISOS);
    aviso(AVISOS.tipos.includes(tipo) ? 'Listo, te avisamos' : 'Ya no te avisaremos de eso', AVISOS.tipos.includes(tipo) ? 'verde' : 'tenue');
  } catch (e) {
    aviso(e.codigo === 503 ? 'Los avisos todavía no están disponibles. Muy pronto.' : e.message || 'No se pudo. Intenta de nuevo.', e.codigo === 503 ? 'azul' : 'rojo');
  } finally {
    if (pestana === 'ajustes' && pila.length === 1) repintarRaiz();
  }
}
async function probarAviso() {
  try {
    const reg = await navigator.serviceWorker.getRegistration('/app/');
    await reg.showNotification('Así te llegan los avisos', { body: 'Por ejemplo: «Ferretería San José salió negativa». Toca para abrir Cliks.', icon: '/app/iconos/icono-192.png', badge: '/app/iconos/favicon-64.png', tag: 'cliks-prueba', lang: 'es-MX' });
    aviso('Listo, revisa tus avisos', 'azul');
  } catch (e) { aviso('No se pudo mostrar el aviso. Revisa el permiso en los ajustes de tu celular.', 'rojo'); }
}
// Un aviso tocado abre la ficha de ese cliente (después de entrar con el código o Face ID).
let abrirDespues = '';
function clienteDeLaDireccion() {
  const m = /^#cliente=([A-Za-z0-9&Ññ]{10,14})$/.exec(location.hash || '');
  if (!m) return '';
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  return m[1].toUpperCase();
}
function abrirPendiente() {
  if (!abrirDespues || cand) return;
  const c = porRfc(abrirDespues); abrirDespues = '';
  if (c) verFicha(c);
}
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (e) => {
    const d = e.data || {};
    if (typeof d.abrir === 'string' && /^[A-Za-z0-9&Ññ]{10,14}$/.test(d.abrir)) { abrirDespues = d.abrir.toUpperCase(); if (modo === 'conectado') abrirPendiente(); }
  });
}

// ───────────── Navegación ─────────────
const paginas = $('#paginas'), barraEl = $('#barra');
let pestana = 'hoy', pila = [];
const lento = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 340);
function nueva(html, empuja, extra = '') {
  const p = document.createElement('section');
  p.className = 'pagina ' + extra + (empuja ? ' entra' : ''); p.innerHTML = html;
  paginas.appendChild(p);
  const previa = pila[pila.length - 1]; pila.push(p);
  requestAnimationFrame(() => requestAnimationFrame(() => { p.classList.remove('entra'); p.classList.add('ver'); if (empuja && previa) previa.classList.add('detras'); }));
  return p;
}
function atras() {
  if (pila.length < 2) return;
  const p = pila.pop(), previa = pila[pila.length - 1];
  p.classList.add('entra'); previa.classList.remove('detras');
  setTimeout(() => { if (p._url) URL.revokeObjectURL(p._url); p.remove(); }, lento());
  if (modo !== 'sin') barraEl.hidden = false;
  if (pila.length === 1) repintarRaiz();
}
function repintarRaiz() {
  const p = pila[0]; if (!p || modo === 'sin') return;
  const y = p.scrollTop;
  if (pestana === 'hoy') p.innerHTML = P.hoy();
  if (pestana === 'clientes') pintarLista(p);
  if (pestana === 'ajustes') p.innerHTML = P.ajustes();
  if (pestana === 'imss') p.innerHTML = P.imss();
  p.scrollTop = y;
}
function irA(t) {
  pestana = t; paginas.innerHTML = ''; pila = [];
  const p = nueva(P[t](), false);
  if (t === 'clientes') pintarLista(p);
  barraEl.hidden = false;
  const TABS = ['hoy', 'clientes', 'imss', 'ajustes'], ia = TABS.indexOf(t), ib = barraEl.dataset.i === undefined ? ia : +barraEl.dataset.i;
  barraEl.dataset.i = ia;
  barraEl.innerHTML = `<span class="pulgar-b" style="--i:${ib}" aria-hidden="true"></span>` + [['hoy', 'Hoy'], ['clientes', 'Clientes'], ['imss', 'IMSS'], ['ajustes', 'Ajustes']]
    .map(([k, txt]) => `<button data-tab="${k}" ${k === t ? 'aria-current="page"' : ''}><span class="tab-ic">${IC[k]}</span>${txt}</button>`).join('');
  requestAnimationFrame(() => requestAnimationFrame(() => $('.pulgar-b', barraEl)?.style.setProperty('--i', ia)));
  return p;
}
function pantallaSola(html) {
  paginas.innerHTML = ''; pila = []; barraEl.hidden = true;
  return nueva(html, false);
}
function pantallaConectar(error = '') {
  modo = 'sin'; CLIENTES = []; generado = null;
  return pantallaSola(P.conectar(error));
}
function rodar(el) {
  if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const nodo = el.firstChild; if (!nodo || nodo.nodeType !== 3) return;
  const txt = nodo.textContent.trim(); if (!/^\d+$/.test(txt)) return;
  const r = document.createElement('span'); r.className = 'rueda'; r.setAttribute('aria-hidden', 'true');
  const tiras = [...txt].map((ch) => { const col = document.createElement('span'); col.className = 'col'; const tira = document.createElement('span'); tira.innerHTML = '0123456789'.split('').map((d) => `<span>${d}</span>`).join(''); col.appendChild(tira); r.appendChild(col); return [tira, +ch]; });
  const real = document.createElement('span'); real.className = 'solo-lector'; real.textContent = txt;
  nodo.replaceWith(r, real, document.createTextNode(' '));
  requestAnimationFrame(() => requestAnimationFrame(() => tiras.forEach(([tira, n], k) => { tira.style.transition = `transform .9s var(--ease) ${k * 60 + 150}ms`; tira.style.transform = `translateY(${-n * 10}%)`; })));
  setTimeout(() => { r.replaceWith(document.createTextNode(txt)); real.remove(); }, 1500);
}
function entrar() {
  const p = irA('hoy'); rodar($('.resumen .num', p));
  p.classList.add('estreno'); setTimeout(() => p.classList.remove('estreno'), 1400);
  abrirPendiente();
}
function verFicha(c) {
  recientes = [c.rfc, ...recientes.filter((r) => r !== c.rfc)].slice(0, 4);
  const p = nueva(P.ficha(c), true);
  prepararPdfs(c);
  return p;
}

let tToast;
function aviso(t, c = 'verde') { const el = $('#toast'); el.innerHTML = `<i class="pt ${c}"></i>${escapar(t)}`; el.classList.add('ver'); clearTimeout(tToast); tToast = setTimeout(() => el.classList.remove('ver'), 2600); }

// ───────────── Conectar, actualizar, desvincular ─────────────
let conectando = false;
async function conectarCon(texto) {
  if (conectando) return;
  let cod;
  try { cod = leerCodigo(texto); } catch (e) { return falloAlConectar(e.message || 'Ese no es un código de Cliks.'); }
  conectando = true;
  pantallaSola(P.conectando());
  try {
    const nc = { correo: cod.correo, secreto: cod.secreto, llave: await importarLlave(cod.llave), ultimo: null };
    const paquete = await bajarResumen(nc);
    let resumen = null;
    if (!paquete.vacio) {
      try { resumen = await abrirResumen(nc, paquete); } catch (e) { throw new Error('El código no corresponde a lo que mandó tu computadora. Genera uno nuevo.'); }
      nc.ultimo = { version: paquete.version, nonce: paquete.nonce, cifrado: paquete.cifrado };
    }
    await guardarCuenta(nc, cod.llave);
    cuenta = nc; modo = 'conectado';
    if (resumen) usarResumen(resumen); else { CLIENTES = []; generado = null; }
    mostrarPegado = false;
    try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
    const listo = () => { entrar(); vibrar(12); aviso('Listo, conectado con tu computadora'); };
    if (CANDADO) listo(); else candado('crear', () => { listo(); setTimeout(ofrecerBio, 1400); });   // 1.44: primero crea su código
    guardarPdfsParaSinInternet();
    rotacionEnPausa = false;
    asegurarSecretoPropio();          // WEB-2: el secreto del QR deja de servir en cuanto este celular tiene el suyo
  } catch (e) {
    falloAlConectar(e.message || 'Algo falló. Intenta de nuevo.');
  } finally { conectando = false; }
}
// Un enlace o un QR con OTRO código no cambia en silencio la conexión de este celular: primero se pregunta.
// (Si no, alguien podría mandar por WhatsApp un enlace de su propia cuenta y el celular mostraría sus datos falsos.)
let codigoPendiente = '';
function otroCodigo(texto) {
  if (!cuenta || !cuenta.correo || !cuenta.secreto) return null;
  let cod;
  try { cod = leerCodigo(texto); } catch (e) { return null; }       // un código malo lo explica conectarCon
  return cod.correo !== cuenta.correo || cod.secreto !== cuenta.secreto ? cod : null;
}
function conectarOPreguntar(texto) {
  const cod = otroCodigo(texto);
  if (!cod) return conectarCon(texto);
  codigoPendiente = texto;
  pantallaSola(P.cambiarConexion(cuenta.correo, cod.correo));
}
P.cambiarConexion = (actual, nuevo) => `<div class="pad texto"><div class="portada"><div class="simbolo">${SIMBOLO}</div></div><h1 data-titulo>¿Cambiar la conexión de este celular?</h1>
    <p>Este celular está conectado a <b>${escapar(actual)}</b>.</p>
    <p>${nuevo === actual ? 'El código que abriste es otro código de esa misma cuenta.' : `El código que abriste es de otra cuenta: <b>${escapar(nuevo)}</b>. Si cambias, dejas de ver a tus clientes aquí.`}</p>
    <p class="tenue">Si ese código no lo sacaste tú de tu computadora (por ejemplo, te llegó en un mensaje), toca «Cancelar».</p>
    <button class="btn ancho presiona" data-acc="cambiar-conexion" style="margin-top:22px">Cambiar</button>
    <button class="btn suave ancho" data-acc="no-cambiar-conexion">Cancelar</button></div>`;
function falloAlConectar(msg) {
  if (modo === 'ejemplo') { paginas.innerHTML = ''; pila = []; modo = 'sin'; }
  pantallaConectar(msg);
}
// Se intenta guardar la llave como llave del navegador; si el navegador no sabe guardarla así, se guarda en texto
// (sólo en este celular, igual que la guardaría una app).
async function guardarCuenta(c, bytes) {
  try {
    const b = await bd();
    await new Promise((ok, no) => { const t = b.transaction('cosas', 'readwrite'); t.objectStore('cosas').put(c, 'cuenta'); t.oncomplete = ok; t.onerror = () => no(t.error); t.onabort = () => no(t.error); });
    return;
  } catch (e) { /* el navegador no guardó la llave del navegador: se intenta en texto */ }
  let crudo = ''; bytes.forEach((x) => { crudo += String.fromCharCode(x); });
  const copia = { correo: c.correo, secreto: c.secreto, llaveCruda: btoa(crudo), ultimo: c.ultimo };
  await guardar('cuenta', copia);
}

let ultimaVez = 0, actualizando = null;
async function actualizar({ silencioso = false } = {}) {
  if (modo !== 'conectado' || !cuenta) return false;
  if (actualizando) return actualizando;
  actualizando = (async () => {
    try {
      await asegurarSecretoPropio();
      let paquete;
      try { paquete = await bajarResumen(cuenta); } catch (e) {
        // ¿El servidor ya cambió al secreto pendiente pero la respuesta no llegó? Entonces el pendiente es el bueno.
        if (e.codigo !== 401 || !cuenta.pendiente) throw e;
        paquete = await bajarResumen({ correo: cuenta.correo, secreto: cuenta.pendiente });
        cuenta.secreto = cuenta.pendiente; cuenta.pendiente = null; cuenta.rotado = true;
        await guardar('cuenta', cuenta);
      }
      ultimaVez = Date.now();
      if (paquete.vacio) return true;
      // La «versión» es la hora (en ms) de la computadora al mandar. Protege contra que alguien regrese un resumen viejo, pero si
      // una vez se mandó con el reloj adelantado, todo lo que siguiera se ignoraría para siempre. Por eso: si lo guardado trae una
      // fecha de más de un día en el futuro (según este celular), se acepta el resumen que mande el servidor y se avisa.
      let adelantada = false;
      if (cuenta.ultimo && paquete.version <= cuenta.ultimo.version) {
        const delFuturo = Number(cuenta.ultimo.version) > Date.now() + DIA;
        if (paquete.version === cuenta.ultimo.version || !delFuturo) {
          if (!silencioso && delFuturo) aviso('Revisa que la fecha y hora de tu computadora y de este celular estén bien.', 'ambar');
          else if (!silencioso && paquete.version !== cuenta.ultimo.version) aviso('Lo que llegó es más viejo que lo que ya tienes. Se queda lo que tienes.', 'ambar');
          return paquete.version === cuenta.ultimo.version && !delFuturo;   // sólo «todo está al día» si de verdad lo está
        }
        adelantada = true;
      }
      let resumen;
      try { resumen = await abrirResumen(cuenta, paquete); } catch (e) {
        if (!silencioso) aviso('No se pudo abrir lo que mandó tu computadora. Vuelve a conectar este celular.', 'rojo');
        return false;
      }
      cuenta.ultimo = { version: paquete.version, nonce: paquete.nonce, cifrado: paquete.cifrado };
      await guardar('cuenta', cuenta);
      usarResumen(resumen);
      repintarRaiz();
      guardarPdfsParaSinInternet();
      if (adelantada) { aviso('Tu computadora tenía la fecha adelantada. Ya ves lo más nuevo; revisa su fecha y hora.', 'ambar'); return false; }
      return true;
    } catch (e) {
      if (e.codigo === 401) { await olvidarEsteCelular(); pantallaConectar('Este celular se desvinculó. Para volver a ver a tus clientes, conéctalo otra vez.'); return false; }
      if (!silencioso || e.codigo === 403) aviso(e.codigo === 0 ? 'Sin internet. Ves lo último que guardaste.' : e.message, e.codigo === 0 ? 'ambar' : 'rojo');
      return false;
    } finally { actualizando = null; }
  })();
  return actualizando;
}
async function desvincular(boton) {
  boton.disabled = true; boton.textContent = 'Desvinculando…';
  try {
    await pedir('/sincronizacion/celular/desvincularme', { correo: cuenta.correo, token_celular: cuenta.secreto });
  } catch (e) {
    if (e.codigo !== 401) { boton.disabled = false; boton.textContent = 'Desvincular'; return aviso(e.message, 'rojo'); }
  }
  await olvidarEsteCelular();
  pantallaConectar();
  aviso('Listo, este celular quedó desvinculado');
}

// ───────────── Escáner del código QR ─────────────
let esc = null, escTurno = 0, jsqrP = null;
function cargarJsQR() {
  if (window.jsQR) return Promise.resolve();
  if (!jsqrP) jsqrP = new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = '/app/jsqr.js'; sc.onload = ok; sc.onerror = () => { jsqrP = null; no(new Error('sin lector')); }; document.head.appendChild(sc); });
  return jsqrP;
}
function verPegar() {
  mostrarPegado = true;
  const p = pila[pila.length - 1], f = p && $('[data-form]', p);
  if (f) { f.hidden = false; const b = $('[data-acc="pegar"]', p); if (b) b.hidden = true; setTimeout(() => $('[data-codigo]', f).focus(), 50); }
}
async function abrirEscaner() {
  const el = $('#escaner'), turno = ++escTurno;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { aviso('Este navegador no deja usar la cámara. Pega el código.', 'ambar'); return verPegar(); }
  el.innerHTML = `<video playsinline muted autoplay></video><div class="esc-cab"><button data-acc="cerrar-escaner">Cancelar</button><span></span></div>
    <div class="mira" aria-hidden="true"></div><div class="esc-txt" aria-live="polite"><b>Apunta al código</b>Está en Cliks de tu computadora: Configuración → Celular.</div>`;
  el.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('ver')));
  let flujo;
  try {
    flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
  } catch (e) {
    if (turno !== escTurno) return;
    cerrarEscaner();
    if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) return verAyudaCamara();
    aviso('No se pudo abrir la cámara. Puedes pegar el código.', 'ambar');
    return verPegar();
  }
  if (turno !== escTurno) { flujo.getTracks().forEach((t) => t.stop()); return; }      // se canceló mientras pedía permiso
  const video = $('video', el); video.srcObject = flujo;
  try { await video.play(); } catch (e) { /* algunos navegadores ya lo reproducen solos */ }
  esc = { flujo, vivo: true, lienzo: document.createElement('canvas'), avisado: false };
  let detector = null;
  try { if ('BarcodeDetector' in window && (await window.BarcodeDetector.getSupportedFormats()).includes('qr_code')) detector = new window.BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { detector = null; }
  if (!detector) { try { await cargarJsQR(); } catch (e) { cerrarEscaner(); aviso('No se pudo cargar el lector. Revisa tu internet o pega el código.', 'ambar'); return verPegar(); } }
  const ciclo = async () => {
    if (!esc || !esc.vivo || turno !== escTurno) return;
    let texto = null;
    try {
      if (video.readyState >= 2 && video.videoWidth) {
        if (detector) { const r = await detector.detect(video); texto = r[0] && r[0].rawValue; }
        else {
          const w = video.videoWidth, h = video.videoHeight, k = Math.min(1, 720 / Math.max(w, h));
          const cw = Math.round(w * k), ch = Math.round(h * k), lz = esc.lienzo; lz.width = cw; lz.height = ch;
          const cx = lz.getContext('2d', { willReadFrequently: true }); cx.drawImage(video, 0, 0, cw, ch);
          const r = window.jsQR(cx.getImageData(0, 0, cw, ch).data, cw, ch, { inversionAttempts: 'dontInvert' }); texto = r && r.data;
        }
      }
    } catch (e) { texto = null; }
    if (!esc || turno !== escTurno) return;
    if (texto && empiezaConCodigo(texto)) {
      esc.vivo = false; $('.mira', el).classList.add('leido'); vibrar(15);
      return setTimeout(() => { cerrarEscaner(); conectarOPreguntar(texto); }, 380);
    }
    if (texto && !esc.avisado) { esc.avisado = true; $('.esc-txt', el).innerHTML = '<b>Ese no es un código de Cliks</b>Usa el de tu computadora: Configuración → Celular.'; }
    setTimeout(ciclo, 150);
  };
  ciclo();
}
function cerrarEscaner() {
  escTurno++;
  if (esc) { esc.vivo = false; esc.flujo.getTracks().forEach((t) => t.stop()); esc = null; }
  const el = $('#escaner'); el.classList.remove('ver');
  setTimeout(() => { if (!el.classList.contains('ver')) { el.hidden = true; el.innerHTML = ''; } }, 240);
}

// ───────────── Toques ─────────────
$('#tel').addEventListener('click', (ev) => {
  if (ignorarClick) return;
  const t = ev.target.closest('button'); if (!t || (t.type === 'submit' && t.form)) return;
  const d = t.dataset;
  if (d.k && t.closest('#candado')) return teclaCand(d.k);
  if ('cierraHoja' in d) { cerrarHoja(); if (!d.rfc) return; }
  if (d.tab) return irA(d.tab);
  if ('atras' in d) return atras();
  if (d.acc === 'escanear') return antesDeEscanear();
  if (d.acc === 'escanear-ya') { if (t.closest('[data-camara]')) atras(); return abrirEscaner(); }
  if (d.acc === 'pegar-en-vez') { atras(); return verPegar(); }
  if (d.acc === 'cerrar-escaner') return cerrarEscaner();
  if (d.acc === 'pegar') return verPegar();
  if (d.acc === 'entrar-con') return entrarCon(d.prov);
  if (d.acc === 'otro-correo') {
    verCorreo = true; t.hidden = true;
    const f = $('[data-entrar]'); if (f) { f.hidden = false; setTimeout(() => $('[data-correo]', f).focus(), 50); }
    return;
  }
  if (d.acc === 'entrar-sin-contrasena') return empezarEntrada(t.form || t.closest('form'), false);
  if (d.acc === 'entrar-otro-codigo') return otroCodigoDeEntrada(t);
  if (d.acc === 'entrar-cancelar') return cancelarEntrada();
  if (d.acc === 'campana') return abrirCampana(t);
  if (d.acc === 'copiar-rfc') {
    const ok = () => { t.innerHTML = IC.ok; t.classList.add('hecho'); aviso('RFC copiado'); setTimeout(() => { t.innerHTML = IC.copiar; t.classList.remove('hecho'); }, 2000); };
    try { navigator.clipboard.writeText(d.v).then(ok, ok); } catch (e) { ok(); }
    return;
  }
  if (d.acc === 'imss-aviso') {
    if (t.disabled) return;
    const antes = avisoImss;
    avisoImss = !antes; ponerSwImss(); vibrar();
    const listo = () => { guardarImssLocal(); aviso(avisoImss ? 'Listo, te avisamos cuando salga' : 'Ya no te avisaremos', avisoImss ? 'verde' : 'tenue'); };
    if (modo !== 'conectado' || !cuenta) return listo();
    t.disabled = true;
    pedir('/imss/aviso', { correo: cuenta.correo, token_celular: cuenta.secreto, activo: avisoImss })
      .then((r) => { avisoImss = !!r.activo; ponerSwImss(); listo(); })
      .catch((e) => { avisoImss = antes; ponerSwImss(); aviso(e.message || 'No se pudo guardar. Intenta de nuevo.', 'rojo'); })
      .finally(() => { t.disabled = false; });
    return;
  }
  if (d.acc === 'auto-mas') {
    autoAbierta = !autoAbierta; vibrar(5);
    t.setAttribute('aria-expanded', String(autoAbierta)); t.closest('.auto-c').classList.toggle('abierta', autoAbierta);
    return;
  }
  if (d.acc === 'copiar-rfc-hoja') {
    const ok = () => { cerrarHoja(); aviso('RFC copiado'); };
    try { navigator.clipboard.writeText(d.v).then(ok, () => { cerrarHoja(); aviso(d.v, 'azul'); }); } catch (e) { cerrarHoja(); aviso(d.v, 'azul'); }
    return;
  }
  if (d.acc === 'estrella') {
    const n = +d.n, caja = t.closest('.estrellas'), txt = $('[data-calif]', caja.parentNode);
    $$('button', caja).forEach((b, i) => { b.classList.toggle('on', i < n); b.setAttribute('aria-checked', String(i + 1 === n)); });
    vibrar(); misEstrellas = n;
    try { localStorage.setItem('cliks-estrellas', String(n)); } catch (e) {}
    if (modo !== 'conectado' || !cuenta) { txt.textContent = NOMBRES_ESTRELLAS[n - 1] + ' · en el modo de ejemplo no se envía'; return; }
    txt.textContent = NOMBRES_ESTRELLAS[n - 1];
    clearTimeout(tEstrellas);            // si cambia de opinión rápido, sólo se manda la última
    tEstrellas = setTimeout(() => {
      pedir('/opiniones', { correo: cuenta.correo, token_celular: cuenta.secreto, estrellas: n })
        .then(() => { txt.textContent = NOMBRES_ESTRELLAS[n - 1] + ' · gracias por tu opinión'; })
        .catch((e) => { txt.textContent = e.message || 'No se pudo enviar. Intenta de nuevo.'; });
    }, 900);
    return;
  }
  if (d.acc === 'borrar-codigo') { const c = $('[data-codigo]', t.form); c.value = ''; t.hidden = true; c.classList.remove('error'); $('[data-err]', t.form).hidden = true; return c.focus(); }
  if (d.acc === 'pegar-codigo') {
    const c = $('[data-codigo]', t.form);
    const poner = (x) => { c.value = (x || '').trim(); c.dispatchEvent(new Event('input', { bubbles: true })); c.focus(); };
    try { navigator.clipboard.readText().then(poner, () => { c.focus(); aviso('Mantén presionado el campo y toca Pegar', 'azul'); }); } catch (e) { c.focus(); }
    return;
  }
  if (d.acc === 'cambiar-conexion') { const c = codigoPendiente; codigoPendiente = ''; return c ? conectarCon(c) : abrirConLaCuenta(); }
  if (d.acc === 'no-cambiar-conexion') { codigoPendiente = ''; aviso('No se cambió nada'); return abrirConLaCuenta(); }
  if (d.acc === 'ejemplo') { modo = 'ejemplo'; datosDeEjemplo(); return entrar(); }
  if (d.acc === 'desvincular') return desvincular(t);
  if (d.acc === 'pdf') {
    const c = porRfc(d.quien); if (!c) return;
    if (modo === 'ejemplo') return aviso('Conecta tu computadora para ver los PDF de tus clientes', 'azul');
    if (!infoPdf(c, d.tipo)) return aviso('Este PDF todavía no llega de tu computadora', 'ambar');
    const p = nueva(P.pdf(c, d.tipo), true, 'con-visor'); barraEl.hidden = true; pintarVisor(p, c, d.tipo); return;
  }
  if (d.acc === 'compartir' || d.acc === 'guardar-pdf') { const c = porRfc(d.quien); if (c) compartirPdf(c, d.tipo, d.acc === 'guardar-pdf'); return; }
  if (d.acc === 'aviso-tipo') return cambiarAviso(t, d.tipo);
  if (d.acc === 'probar-aviso') return probarAviso();
  if (d.acc === 'bloquear-ya') { LISTOS.clear(); return candado('entrar', null); }
  if (d.acc === 'cambiar-codigo') return candado('crear', () => aviso('Listo, tu código cambió'), { cancelable: true });
  if (d.acc === 'bio-si') { cerrarHoja(); encenderBio(); return; }       // dentro del toque: el celular lo pide así
  if (d.acc === 'bio-no') return cerrarHoja();
  if (d.acc === 'bio-sw') {
    if (t.disabled) return;
    if (conBio()) { CANDADO.bio = false; CANDADO.credId = null; guardar('candado', CANDADO); t.setAttribute('aria-checked', 'false'); vibrar(); return aviso(`${BIO} apagado`, 'tenue'); }
    t.disabled = true;
    encenderBio().then(() => { t.setAttribute('aria-checked', String(conBio())); t.disabled = false; });
    return;
  }
  if (d.acc === 'instalar' && promptInstalar) { const pi = promptInstalar; promptInstalar = null; pi.prompt(); return; }
  if (d.acc === 'sin-banner') { sinBanner = true; try { localStorage.setItem('cliks-sin-banner', '1'); } catch (e) {} t.closest('.banner')?.remove(); return; }
  if (d.acc === 'correo') {
    const ok = () => aviso('Correo copiado'), no = () => aviso(CORREO_AYUDA, 'azul');
    try { navigator.clipboard.writeText(CORREO_AYUDA).then(ok, no); } catch (e) { no(); }
    return;
  }
  if (d.acc) return;
  if (d.ir === 'conectar') { mostrarPegado = false; const p = nueva(P.conectar(), true); barraEl.hidden = true; return p; }
  if (d.ir === 'instalar') { const p = nueva(P.instalar(), true); barraEl.hidden = true; return p; }
  if (d.ir === 'buscar') {
    const origen = t.classList.contains('barra-busca') ? t.getBoundingClientRect() : null;
    const p = nueva(P.buscar(), false, 'busqueda'); pintarBusqueda(p);
    const campo = $('.campo-busca', p);
    if (origen) {
      const fin = campo.getBoundingClientRect();
      campo.style.transition = 'none'; campo.style.transform = `translateY(${origen.top - fin.top}px)`;
      requestAnimationFrame(() => requestAnimationFrame(() => { campo.style.transition = ''; campo.style.transform = ''; }));
    }
    return setTimeout(() => $('[data-q]', p).focus({ preventScroll: true }), 60);
  }
  if (d.ir === 'cifrado') return nueva(P.cifrado(), true);
  if (d.ir === 'desvincular') return nueva(P.desvincular(), true);
  if (d.so) { instSO = d.so; const p = t.closest('.pagina'); $$('[data-so]', p).forEach((x) => x.setAttribute('aria-pressed', x === t)); $('[data-pasos]', p).innerHTML = $('[data-camara]', p) ? pasosCamara() : pasosInstalar(); return; }
  if (d.orden) { ordenDocs = d.orden; const p = t.closest('.pagina'); $$('[data-orden]', p).forEach((x) => x.setAttribute('aria-pressed', x === t)); return pintarDocs(p); }
  if (d.f) { filtro = d.f; const p = t.closest('.pagina'); $$('[data-f]', p).forEach((x) => x.setAttribute('aria-pressed', x === t)); return pintarLista(p); }
  if (d.tema) { tema = d.tema; $$('[data-tema]').forEach((x) => x.setAttribute('aria-pressed', x === t)); return aplicarTema(); }
  if (d.grupo) return nueva(P.grupo(d.grupo), true);
  if (d.ir === 'docs') { const p = nueva(P.docs(), true); return pintarDocs(p); }
  if (d.rfc) { const c = porRfc(d.rfc); if (!c) return; return verFicha(c); }
});
$('#tel').addEventListener('input', (ev) => {
  if (ev.target.matches('[data-buscar]')) pintarLista(ev.target.closest('.pagina'));
  if (ev.target.matches('[data-q]')) pintarBusqueda(ev.target.closest('.pagina'));
  if (ev.target.matches('[data-qdocs]')) pintarDocs(ev.target.closest('.pagina'));
  if (ev.target.matches('[data-correo], [data-contrasena]')) { ev.target.classList.remove('error'); const er = $('[data-err]', ev.target.form); if (er) er.hidden = true; }
  if (ev.target.matches('[data-cifras]')) {
    const c = ev.target, solo = c.value.replace(/\D/g, '').slice(0, 6);
    if (c.value !== solo) c.value = solo;
    c.classList.remove('error'); const er = $('[data-err]', c.form); if (er) er.hidden = true;
    if (solo.length === 6) c.form.requestSubmit ? c.form.requestSubmit() : mandarCodigoDeEntrada(c.form);
  }
  if (ev.target.matches('[data-codigo]')) { ev.target.classList.remove('error'); $('[data-err]', ev.target.form).hidden = true; $('.cp-x', ev.target.form).hidden = !ev.target.value; }
});
$('#tel').addEventListener('submit', (ev) => {
  ev.preventDefault();
  if (ev.target.matches('[data-entrar]')) return empezarEntrada(ev.target, true);
  if (ev.target.matches('[data-entrar-codigo]')) return mandarCodigoDeEntrada(ev.target);
  const f = ev.target, campo = $('[data-codigo]', f), err = $('[data-err]', f);
  try { leerCodigo(campo.value); } catch (e) {
    campo.classList.remove('tiembla'); void campo.offsetWidth; campo.classList.add('tiembla', 'error');
    err.hidden = false; err.textContent = campo.value.trim() ? e.message : 'Pega el código que te da tu computadora.';
    return;
  }
  conectarOPreguntar(campo.value);
});
document.addEventListener('keydown', (ev) => {
  if (cand) { if (/^\d$/.test(ev.key)) teclaCand(ev.key); else if (ev.key === 'Backspace') teclaCand('borrar'); return; }
  if (ev.key === 'Escape') { if ($('#tel > .subehoja')) cerrarHoja(); else if (!$('#escaner').hidden) cerrarEscaner(); else atras(); } });

// ───────────── Gestos: siguen al dedo y respetan su velocidad ─────────────
let largo = null;
function menuCliente(rfc) {
  const c = CLIENTES.find((x) => x.rfc === rfc); if (!c) return;
  vibrar(12);
  abrirHoja(c.nombre, `<div class="hoja-lista">
      <button class="av-f" data-rfc="${escapar(c.rfc)}" data-cierra-hoja>${ico('azul', IC.persona)}<span><b>Ver ficha</b><small class="rfc-s">${escapar(c.rfc)}</small></span>${IC.flecha}</button>
      <button class="av-f" data-acc="copiar-rfc-hoja" data-v="${escapar(c.rfc)}">${ico('gris', IC.copiar)}<span><b>Copiar RFC</b></span></button>
    </div>`);
}
paginas.addEventListener('pointerdown', (e) => {
  const f = e.target.closest('.lista .fila[data-rfc]'); if (!f || e.button > 0) return;
  clearTimeout(largo && largo.t);
  largo = { x: e.clientX, y: e.clientY, t: setTimeout(() => { largo = null; tragarClick(); menuCliente(f.dataset.rfc); }, 520) };
});
const soltarLargo = () => { if (largo) { clearTimeout(largo.t); largo = null; } };
paginas.addEventListener('pointermove', (e) => { if (largo && Math.hypot(e.clientX - largo.x, e.clientY - largo.y) > 10) soltarLargo(); });
['pointerup', 'pointercancel', 'scroll'].forEach((ev) => paginas.addEventListener(ev, soltarLargo, true));
paginas.addEventListener('contextmenu', (e) => {
  const f = e.target.closest('.lista .fila[data-rfc]'); if (!f) return;
  e.preventDefault(); soltarLargo(); menuCliente(f.dataset.rfc);
});
let ignorarClick = false;
const tragarClick = () => { ignorarClick = true; setTimeout(() => { ignorarClick = false; }, 0); };
function vibrar(ms = 8) { try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(ms); } catch (e) {} }
const elastico = (x, dim, k = 0.55) => (x * dim * k) / (dim + k * Math.abs(x));
const proyectar = (v, r = 0.99) => ((v / 1000) * r) / (1 - r);
const anotar = (h, t, x) => { h.push([t, x]); while (h.length > 2 && t - h[0][0] > 100) h.shift(); };
const velocidad = (h) => { if (h.length < 2) return 0; const [t0, a] = h[0], [t1, b] = h[h.length - 1]; return t1 > t0 ? ((b - a) / (t1 - t0)) * 1000 : 0; };
const tel = $('#tel');

paginas.addEventListener('scroll', (ev) => {
  const p = ev.target; if (!p.classList || !p.classList.contains('pagina')) return;
  const t = $('[data-titulo]', p);
  p.classList.toggle('compacta', t ? p.scrollTop > t.offsetTop + t.offsetHeight - 44 : p.scrollTop > 2);
}, true);

// Deslizar desde la orilla izquierda para regresar.
let orilla = null;
paginas.addEventListener('pointerdown', (e) => {
  if (e.button > 0) return;
  if (e.pointerType === 'mouse') jalarInicio(e.clientY, e.target.closest('.pagina'));
  if (pila.length < 2) return;
  const r = paginas.getBoundingClientRect();
  if (e.clientX - r.left > 28) return;
  orilla = { x0: e.clientX, y0: e.clientY, w: r.width, p: pila[pila.length - 1], prev: pila[pila.length - 2], id: e.pointerId, h: [], x: 0, activo: false };
});
window.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse' && jal) jalarMover(e.clientY, e);
  const o = orilla; if (!o || e.pointerId !== o.id) return;
  const dx = e.clientX - o.x0, dy = e.clientY - o.y0;
  if (!o.activo) {
    if (Math.abs(dy) > 10 && Math.abs(dy) > dx) { orilla = null; return; }
    if (dx < 10) return;
    o.activo = true; o.x0 += 10; tel.classList.add('arrastrando');
    o.p.style.transition = o.prev.style.transition = 'none';
  }
  o.x = Math.max(0, e.clientX - o.x0); anotar(o.h, e.timeStamp, o.x);
  o.p.style.transform = `translateX(${o.x}px)`;
  o.prev.style.transform = `translateX(${-22 * (1 - o.x / o.w)}%)`;
});
function soltarOrilla(e, cancelado) {
  const o = orilla; if (!o || e.pointerId !== o.id) return;
  orilla = null; if (!o.activo) return;
  tel.classList.remove('arrastrando'); tragarClick();
  const regresa = !cancelado && o.x + proyectar(velocidad(o.h)) > o.w / 2;
  o.p.style.transition = o.prev.style.transition = '';
  o.p.style.transform = o.prev.style.transform = '';
  if (regresa) atras();
}
window.addEventListener('pointerup', (e) => { soltarOrilla(e, false); if (e.pointerType === 'mouse') jalarFin(); });
window.addEventListener('pointercancel', (e) => { soltarOrilla(e, true); if (e.pointerType === 'mouse') jalarFin(); });

// Jalar hacia abajo en Hoy para actualizar.
const UMBRAL = 56;
let jal = null, refrescando = false;
function jalarInicio(y, p) {
  if (!p || modo === 'sin' || pestana !== 'hoy' || pila.length !== 1 || p !== pila[0] || p.scrollTop > 0 || refrescando) return;
  jal = { y0: y, p, d: 0, activo: false };
}
function jalarMover(y, ev) {
  const j = jal; if (!j) return;
  const dy = y - j.y0;
  if (!j.activo) {
    if (dy < -4 || j.p.scrollTop > 0) { jal = null; return; }
    if (dy < 8) return;
    j.activo = true; j.pad = $('.pad', j.p); j.ic = $('.jalar', j.p);
    if (!j.pad || !j.ic) { jal = null; return; }
    j.pad.style.transition = j.ic.style.transition = 'none';
  }
  if (ev.cancelable) ev.preventDefault();
  j.d = Math.max(0, elastico(dy - 8, 320));
  const f = Math.min(1, j.d / UMBRAL);
  j.pad.style.transform = `translateY(${j.d}px)`;
  j.ic.style.opacity = f;
  j.ic.style.transform = `translate(-50%, ${Math.max(0, (j.d - 28) / 2)}px) rotate(${j.d * 2.4}deg) scale(${0.6 + 0.4 * f})`;
  if (f === 1 && !j.paso) { j.paso = true; vibrar(); } else if (f < 1) j.paso = false;
}
function jalarFin() {
  const j = jal; jal = null; if (!j || !j.activo) return;
  tragarClick();
  j.pad.style.transition = j.ic.style.transition = '';
  if (j.d >= UMBRAL) return refrescar(j.p);
  j.pad.style.transform = ''; j.ic.style.opacity = ''; j.ic.style.transform = '';
}
async function refrescar(p) {
  refrescando = true;
  const pad = $('.pad', p), ic = $('.jalar', p);
  pad.style.transform = 'translateY(52px)';
  ic.style.opacity = 1; ic.style.transform = 'translate(-50%, 12px)'; ic.classList.add('gira');
  p.classList.add('cargando');
  const [ok] = await Promise.all([modo === 'ejemplo' ? Promise.resolve(true) : actualizar(), espera(900)]);
  refrescando = false;
  if (!p.isConnected) return;
  if (modo === 'ejemplo') { const cu = $('[data-actualizado]', p); if (cu) cu.textContent = cuandoActualizado(); }
  p.classList.remove('cargando'); ic.classList.remove('gira');
  pad.style.transform = ''; ic.style.opacity = ''; ic.style.transform = '';
  if (ok) aviso('Listo, todo está al día');
}
paginas.addEventListener('touchstart', (e) => { if (e.touches.length === 1) jalarInicio(e.touches[0].clientY, e.target.closest('.pagina')); }, { passive: true });
paginas.addEventListener('touchmove', (e) => { if (jal) jalarMover(e.touches[0].clientY, e); }, { passive: false });
paginas.addEventListener('touchend', jalarFin);
paginas.addEventListener('touchcancel', () => { if (jal) { jal.d = 0; jalarFin(); } });

// Al volver a la app (después de un rato), trae lo más nuevo sin que se note.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && modo === 'conectado' && Date.now() - ultimaVez > 5 * 60e3) actualizar({ silencioso: true });
  if (document.visibilityState === 'hidden' && esc) cerrarEscaner();
});

// ───────────── Arranque ─────────────
// Si se llegó desde el código QR (cliks.mx/c#CLIKS1:… o cliks.mx/app/#CLIKS1:…), el código se lee y se borra de la
// dirección de una vez: no se queda en la barra, ni en el historial, ni en un marcador.
function codigoDeLaDireccion() {
  const h = location.hash || '';
  if (!/CLIKS1/i.test(h)) return '';
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  return h.replace(/^#/, '');
}
async function arrancar() {
  aplicarTema();
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || LOCAL)) navigator.serviceWorker.register('/app/sw.js', { scope: '/app/' }).catch(() => {});
  if (!window.crypto || !crypto.subtle) { pantallaSola(P.conectar('Este navegador es muy antiguo para abrir los datos cifrados. Actualiza tu celular o usa Safari o Chrome.')); modo = 'sin'; return; }
  const externo = externoDeLaDireccion();
  const codigo = externo ? '' : codigoDeLaDireccion();
  if (!codigo) abrirDespues = clienteDeLaDireccion();
  pantallaSola(P.conectando());
  try { cuenta = (await guardado('cuenta')) || null; } catch (e) { cuenta = null; }
  try {
    const cd = await guardado('candado');
    CANDADO = cd && cd.sal instanceof Uint8Array && cd.hash instanceof Uint8Array ? cd : null;
    const av = await guardado('avisos');
    AVISOS = av && Array.isArray(av.tipos) ? av : { tipos: [] };
  } catch (e) { CANDADO = null; }
  await revisarBio();
  revisarProveedores();
  if (externo) return terminarExterno(externo);
  if (codigo) return conectarOPreguntar(codigo);
  return abrirConLaCuenta();
}
// Abre lo que ya está guardado en este celular (al arrancar, o al decir «Cancelar» a un código de otra cuenta).
async function abrirConLaCuenta() {
  if (!cuenta || !cuenta.correo || !cuenta.secreto) { cuenta = null; return pantallaConectar(); }
  modo = 'conectado';
  if (cuenta.ultimo) {
    try { usarResumen(await abrirResumen(cuenta, cuenta.ultimo)); } catch (e) { cuenta.ultimo = null; CLIENTES = []; }
  }
  // 1.44: siempre se entra por el candado (la primera vez, se crea el código).
  if (CANDADO) candado('entrar', () => entrar());
  else candado('crear', () => { entrar(); setTimeout(ofrecerBio, 1400); });
  actualizar({ silencioso: !!cuenta.ultimo }).then(() => guardarPdfsParaSinInternet());
}
// 6-dic: mientras está el candado (o la cortina azul), la barra de arriba del iPhone va azul como él, no gris oscuro ni blanca.
(function () {
  const tel = document.getElementById('tel');
  const metas = [...document.querySelectorAll('meta[name="theme-color"]')];
  const antes = metas.map((m) => m.content);
  if (!tel) return;
  new MutationObserver(() => {
    const azul = !!tel.querySelector(':scope > #candado, :scope > #cortina');
    metas.forEach((m, i) => { m.content = azul ? '#2f6fed' : antes[i]; });
    document.documentElement.classList.toggle('con-candado', azul);
  }).observe(tel, { childList: true });
})();
arrancar();
})();
