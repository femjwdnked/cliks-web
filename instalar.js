// Va en archivo aparte: la Content-Security-Policy no deja correr código escrito dentro de la página.
// La descarga pasa por el servidor (boleto de un uso). Ya NO hay ligas directas a GitHub.
const SERVIDOR = "https://servidor-licencias-37nv.onrender.com";
const ES_MAC = /Mac/.test(navigator.platform) || /Macintosh/.test(navigator.userAgent);
const deLaLiga = (location.hash || "").replace("#", "").toLowerCase();
const MAC = deLaLiga === "windows" || deLaLiga === "win" ? false : deLaLiga === "mac" ? true : ES_MAC;

const bajar = document.getElementById("bajar");
const otro = document.getElementById("otro");
const aviso = document.getElementById("aviso-instalar");

function etq(mac) {
  return mac ? ["Mac", "Windows"] : ["Windows", "Mac"];
}

// El botón grande, su detalle y la liga «¿Usas…?» siempre dicen el MISMO sistema que la pestaña elegida abajo:
// el código de 6 dígitos se gasta en ese instalador, así que nunca pueden decir otro.
// Enlaces ya pedidos con el código, por sistema: cambiar de pestaña no los borra (el código ya se gastó).
const listos = { mac: "", windows: "" };
function rotular(mac) {
  bajar.textContent = "Descargar para " + etq(mac)[0];
  const listo = listos[mac ? "mac" : "windows"];
  if (listo) {
    bajar.href = listo;
    bajar.removeAttribute("aria-disabled");
  } else {
    bajar.removeAttribute("href");
    bajar.setAttribute("aria-disabled", "true");
  }
  otro.textContent = "¿Usas " + etq(mac)[1] + "? Cámbialo aquí";
  otro.setAttribute("href", "#");
  document.getElementById("detalle-archivo").textContent = "Sólo con cuenta activa o en prueba · " + (mac ? "Archivo .zip · macOS" : "Archivo .exe · Windows 10 u 11");
}
if (!deLaLiga) document.getElementById("detectado").textContent = "Detectamos que usas " + etq(MAC)[0] + ".";

const PESTANAS = { mac: ["tab-mac", "panel-mac"], win: ["tab-win", "panel-win"] };
function mostrar(cual) {
  for (const k in PESTANAS) {
    const [tab, panel] = PESTANAS[k];
    document.getElementById(tab).setAttribute("aria-selected", k === cual ? "true" : "false");
    document.getElementById(panel).hidden = k !== cual;
  }
  rotular(cual === "mac");
}
for (const k in PESTANAS) document.getElementById(PESTANAS[k][0]).addEventListener("click", () => mostrar(k));
mostrar(MAC ? "mac" : "win");

function sistemaActual() {
  const macSel = document.getElementById("tab-mac").getAttribute("aria-selected") === "true";
  return macSel ? "mac" : "windows";
}

async function pedirCodigo() {
  const correo = (document.getElementById("correo-instalar").value || "").trim().toLowerCase();
  const err = document.getElementById("error-instalar");
  err.hidden = true;
  if (!correo.includes("@")) {
    err.textContent = "Escribe el correo de tu cuenta.";
    err.hidden = false;
    return;
  }
  const btn = document.getElementById("btn-pedir-instalar");
  btn.disabled = true;
  try {
    const r = await fetch(SERVIDOR + "/clientes/verificar/pedir", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ correo }),
    });
    if (!r.ok) throw new Error("No se pudo mandar el código.");
    document.getElementById("paso-codigo-instalar").hidden = false;
    document.getElementById("correo-instalar").dataset.ok = correo;
    if (aviso) {
      aviso.hidden = false;
      aviso.textContent = "Te mandamos un código de 6 dígitos a ese correo.";
    }
  } catch (e) {
    err.textContent = (e && e.message) || "Intenta de nuevo.";
    err.hidden = false;
  } finally {
    btn.disabled = false;
  }
}

async function confirmarYBajar(sistema) {
  const correo = document.getElementById("correo-instalar").dataset.ok
    || (document.getElementById("correo-instalar").value || "").trim().toLowerCase();
  const codigo = (document.getElementById("codigo-instalar").value || "").trim();
  const err = document.getElementById("error-instalar");
  err.hidden = true;
  if (!correo || codigo.length < 6) {
    err.textContent = "Escribe el correo y el código de 6 dígitos.";
    err.hidden = false;
    return;
  }
  const btn = document.getElementById("btn-bajar-instalar");
  btn.disabled = true;
  const pedido = sistema || sistemaActual();       // se fija al pedir: si cambian de pestaña a medio camino, no se confunde
  try {
    const r = await fetch(SERVIDOR + "/descargas/con-codigo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ correo, codigo, sistema: pedido }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(typeof d.detail === "string" ? d.detail : "Código incorrecto o vencido.");
    const url = d.url || d.mac || d.windows;
    if (!url) throw new Error("No se pudo armar el enlace.");
    listos[pedido] = url;
    rotular(sistemaActual() === "mac");
    if (aviso) {
      aviso.hidden = false;
      aviso.textContent = "Enlace de un solo uso. Si lo compartes o caduca, pide otro código.";
    }
    location.href = url;
  } catch (e) {
    err.textContent = (e && e.message) || "No se pudo.";
    err.hidden = false;
  } finally {
    btn.disabled = false;
  }
}

document.getElementById("btn-pedir-instalar").addEventListener("click", () => { pedirCodigo(); });
document.getElementById("btn-bajar-instalar").addEventListener("click", () => { confirmarYBajar(); });
bajar.addEventListener("click", (ev) => {
  if (!bajar.getAttribute("href") || bajar.getAttribute("href") === "#") {
    ev.preventDefault();
    document.getElementById("correo-instalar").focus();
  }
});
otro.addEventListener("click", (ev) => {
  ev.preventDefault();
  const k = sistemaActual() === "mac" ? "win" : "mac";
  mostrar(k);
  document.getElementById(PESTANAS[k][0]).scrollIntoView({ behavior: "smooth", block: "center" });
});
