// Lo primero que corre en la portada (antes de pintar): marca que hay JavaScript para el estilo.
// Va en archivo aparte y no dentro de la página: la Content-Security-Policy no deja correr código escrito en la página.
document.documentElement.classList.add("js");
// Si alguien agregó esta página a su pantalla de inicio y la abre desde el ícono, lo que busca es la app del celular.
// Guardián para cuando no haya internet (sw.js): en vez del error de Safari, una página de Cliks que lleva a la app.
const guardian = "serviceWorker" in navigator && location.protocol === "https:"
  ? navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {}) : Promise.resolve();
// Si alguien agregó esta página a su pantalla de inicio y la abre desde el ícono, lo que busca es la app del celular.
// (Se espera un momentito a que quede puesto el guardián, para que la próxima vez sin internet ya funcione.)
if (navigator.standalone === true || (window.matchMedia && matchMedia("(display-mode: standalone)").matches)) {
  Promise.race([guardian, new Promise((ok) => setTimeout(ok, 800))]).then(() => location.replace("/app/"));
}
