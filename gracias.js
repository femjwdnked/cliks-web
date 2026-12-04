// Va en archivo aparte (antes estaba dentro de gracias.html): la Content-Security-Policy no deja correr código escrito dentro de la página.
const BASE_DESCARGAS = "https://github.com/femjwdnked/ConsultasSAT-descargas/releases/latest/download/";
const ES_MAC = /Mac/.test(navigator.platform) || /Macintosh/.test(navigator.userAgent);
const ARCHIVO_PROPIO = ES_MAC ? "ConsultasSAT-Mac.zip" : "ConsultasSAT.exe";
const ARCHIVO_OTRO = ES_MAC ? "ConsultasSAT.exe" : "ConsultasSAT-Mac.zip";

const boton = document.getElementById("link-descargar"), otro = document.getElementById("otro");
boton.href = BASE_DESCARGAS + ARCHIVO_PROPIO;
boton.textContent = "Descargar para " + (ES_MAC ? "Mac" : "Windows");
otro.href = BASE_DESCARGAS + ARCHIVO_OTRO;
otro.textContent = ES_MAC ? "¿Usas Windows? Descárgala aquí" : "¿Usas Mac? Descárgala aquí";

// Pestañas Mac / Windows: la de tu sistema sale primero y abierta. Sin JavaScript se ven las dos listas.
function mostrar(mac) {
  document.getElementById("panel-mac").hidden = !mac;
  document.getElementById("panel-win").hidden = mac;
  document.getElementById("tab-mac").setAttribute("aria-selected", String(mac));
  document.getElementById("tab-win").setAttribute("aria-selected", String(!mac));
}
document.getElementById("tab-mac").addEventListener("click", () => mostrar(true));
document.getElementById("tab-win").addEventListener("click", () => mostrar(false));
mostrar(ES_MAC);
