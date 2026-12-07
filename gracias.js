// Va en archivo aparte (antes estaba dentro de gracias.html): la Content-Security-Policy no deja correr código escrito dentro de la página.
// Tras el pago, Stripe trae ?session_id=…; el servidor comprueba el pago y da boletos de un solo uso.
// Ya NO hay ligas directas a GitHub: sin cuenta / sin pago no se baja.
const SERVIDOR = "https://servidor-licencias-37nv.onrender.com";
const ES_MAC = /Mac/.test(navigator.platform) || /Macintosh/.test(navigator.userAgent);

const boton = document.getElementById("link-descargar");
const otro = document.getElementById("otro");
const aviso = document.getElementById("aviso-descarga");
const cajaCodigo = document.getElementById("caja-codigo");

// El botón grande es el del sistema elegido (al principio, el detectado). La liga del otro sistema sólo se
// enseña si de verdad trae su enlace: nunca una liga que no lleva a ningún lado.
let elegidoMac = ES_MAC;
let pidiendo = false;     // mientras se canjea el código, las pestañas ya no cambian el sistema pedido

function textoBotones(macUrl, winUrl) {
  const [mio, suyo] = elegidoMac ? [macUrl, winUrl] : [winUrl, macUrl];
  boton.textContent = "Descargar para " + (elegidoMac ? "Mac" : "Windows");
  if (mio) {
    boton.href = mio;
    boton.removeAttribute("aria-disabled");
  } else {
    boton.removeAttribute("href");
    boton.setAttribute("aria-disabled", "true");
  }
  if (suyo) {
    otro.textContent = "¿Usas " + (elegidoMac ? "Windows" : "Mac") + "? Descárgala aquí";
    otro.href = suyo;
    otro.hidden = false;
  } else {
    otro.textContent = "";
    otro.removeAttribute("href");
    otro.hidden = true;
  }
}

function mostrarAviso(msg, malo) {
  if (!aviso) return;
  aviso.hidden = !msg;
  aviso.textContent = msg || "";
  aviso.classList.toggle("malo", !!malo);
}

function bloquearBotones() {
  boton.removeAttribute("href");
  boton.setAttribute("aria-disabled", "true");
  boton.textContent = "Preparando tu descarga…";
  otro.removeAttribute("href");
  otro.textContent = "";
  otro.hidden = true;
}

async function pedirTrasPago(sessionId) {
  bloquearBotones();
  mostrarAviso("");
  try {
    const r = await fetch(SERVIDOR + "/descargas/tras-pago", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session_id: sessionId }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.detail || "No se pudo preparar la descarga.");
    textoBotones(d.mac, d.windows);
    mostrarAviso("Este enlace es de un solo uso y caduca en unos minutos. No lo compartas.");
  } catch (err) {
    textoBotones("", "");
    boton.textContent = "No se pudo preparar la descarga";
    mostrarAviso((err && err.message) || "Intenta con tu correo abajo.", true);
    if (cajaCodigo) cajaCodigo.hidden = false;
  }
}

async function pedirCodigo() {
  const correo = (document.getElementById("correo-descarga").value || "").trim().toLowerCase();
  const err = document.getElementById("error-codigo");
  err.hidden = true;
  if (!correo.includes("@")) {
    err.textContent = "Escribe el correo con el que pagaste.";
    err.hidden = false;
    return;
  }
  const btn = document.getElementById("btn-pedir-codigo");
  btn.disabled = true;
  try {
    const r = await fetch(SERVIDOR + "/clientes/verificar/pedir", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ correo }),
    });
    if (!r.ok) throw new Error("No se pudo mandar el código.");
    document.getElementById("paso-codigo").hidden = false;
    document.getElementById("correo-descarga").dataset.ok = correo;
  } catch (e) {
    err.textContent = (e && e.message) || "Intenta de nuevo.";
    err.hidden = false;
  } finally {
    btn.disabled = false;
  }
}

async function confirmarYBajar() {
  const correo = document.getElementById("correo-descarga").dataset.ok
    || (document.getElementById("correo-descarga").value || "").trim().toLowerCase();
  const codigo = (document.getElementById("codigo-descarga").value || "").trim();
  const err = document.getElementById("error-codigo");
  err.hidden = true;
  if (!correo || codigo.length < 6) {
    err.textContent = "Escribe el correo y el código de 6 dígitos.";
    err.hidden = false;
    return;
  }
  const btn = document.getElementById("btn-confirmar-codigo");
  btn.disabled = true;
  pidiendo = true;
  const pedidoMac = elegidoMac;
  try {
    const sistema = pedidoMac ? "mac" : "windows";     // el de la pestaña elegida: el código se gasta en ése
    const r = await fetch(SERVIDOR + "/descargas/con-codigo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ correo, codigo, sistema }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(typeof d.detail === "string" ? d.detail : "Código incorrecto o vencido.");
    const url = d.url || d.mac || d.windows;
    if (!url) throw new Error("No se pudo armar el enlace.");
    elegidoMac = pedidoMac;
    if (pedidoMac) textoBotones(url, "");
    else textoBotones("", url);
    mostrarAviso("Listo. El enlace es de un solo uso.");
    location.href = url;
  } catch (e) {
    err.textContent = (e && e.message) || "No se pudo.";
    err.hidden = false;
  } finally {
    pidiendo = false;
    btn.disabled = false;
  }
}

// Pestañas Mac / Windows de la guía.
function mostrar(mac) {
  // Sólo mientras no hay enlace listo: entonces la pestaña también elige qué instalador pedir con el código.
  if (!boton.getAttribute("href") && !pidiendo) {
    elegidoMac = mac;
    if (!cajaCodigo || !cajaCodigo.hidden) boton.textContent = "Confirma tu correo para descargar (" + (mac ? "Mac" : "Windows") + ")";
  }
  document.getElementById("panel-mac").hidden = !mac;
  document.getElementById("panel-win").hidden = mac;
  document.getElementById("tab-mac").setAttribute("aria-selected", String(mac));
  document.getElementById("tab-win").setAttribute("aria-selected", String(!mac));
}
document.getElementById("tab-mac").addEventListener("click", () => mostrar(true));
document.getElementById("tab-win").addEventListener("click", () => mostrar(false));
mostrar(ES_MAC);

const params = new URLSearchParams(location.search);
const sessionId = params.get("session_id") || "";
if (sessionId.indexOf("cs_") === 0) {
  pedirTrasPago(sessionId);
} else {
  textoBotones("", "");
  boton.textContent = "Confirma tu correo para descargar";
  boton.removeAttribute("href");
  boton.setAttribute("aria-disabled", "true");
  otro.textContent = "";
  otro.removeAttribute("href");
  otro.hidden = true;
  if (cajaCodigo) cajaCodigo.hidden = false;
  mostrarAviso("Para bajar la app confirma el correo con el que empezaste tu prueba.", true);
}

const btnPedir = document.getElementById("btn-pedir-codigo");
const btnConf = document.getElementById("btn-confirmar-codigo");
if (btnPedir) btnPedir.addEventListener("click", () => { pedirCodigo(); });
if (btnConf) btnConf.addEventListener("click", () => { confirmarYBajar(); });
