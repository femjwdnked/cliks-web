// Va en archivo aparte (antes estaba dentro de instalar.html): la Content-Security-Policy no deja correr código escrito dentro de la página.
// Liga directa al archivo: "latest/download/<nombre>" siempre apunta al archivo de la versión más reciente publicada.
const BASE_DESCARGAS = "https://github.com/femjwdnked/ConsultasSAT-descargas/releases/latest/download/";
const ES_MAC = /Mac/.test(navigator.platform) || /Macintosh/.test(navigator.userAgent);
// Con #windows o #mac en la liga se abre esa; si no, la de tu computadora. Puedes cambiar con las pestañas.
const deLaLiga = (location.hash || "").replace("#", "").toLowerCase();
const MAC = deLaLiga === "windows" || deLaLiga === "win" ? false : deLaLiga === "mac" ? true : ES_MAC;

// El botón grande es para tu sistema y abajo queda el enlace al otro.
const PROPIO = MAC ? ["Mac", "ConsultasSAT-Mac.zip", "Archivo .zip · macOS"] : ["Windows", "ConsultasSAT.exe", "Archivo .exe · Windows 10 u 11"];
const OTRO = MAC ? ["Windows", "ConsultasSAT.exe"] : ["Mac", "ConsultasSAT-Mac.zip"];
const bajar = document.getElementById("bajar"), otro = document.getElementById("otro");
bajar.href = BASE_DESCARGAS + PROPIO[1]; bajar.textContent = "Descargar para " + PROPIO[0];
otro.href = BASE_DESCARGAS + OTRO[1]; otro.textContent = "¿Usas " + OTRO[0] + "? Descárgala aquí";
document.getElementById("detalle-archivo").textContent = "Siempre la versión más reciente · " + PROPIO[2];
if (!deLaLiga) document.getElementById("detectado").textContent = "Detectamos que usas " + PROPIO[0] + ".";

// Pestañas Mac / Windows.
const PESTANAS = { mac: ["tab-mac", "panel-mac"], win: ["tab-win", "panel-win"] };
function mostrar(cual) {
  for (const k in PESTANAS) {
    const [tab, panel] = PESTANAS[k];
    document.getElementById(tab).setAttribute("aria-selected", k === cual ? "true" : "false");
    document.getElementById(panel).hidden = k !== cual;
  }
}
for (const k in PESTANAS) document.getElementById(PESTANAS[k][0]).addEventListener("click", () => mostrar(k));
mostrar(MAC ? "mac" : "win");
