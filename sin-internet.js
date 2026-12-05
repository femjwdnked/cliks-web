// Si Cliks se abrió desde el ícono de la pantalla de inicio y no hay internet, se va directo a la app del celular
// (que abre sin internet). En el navegador normal, sólo se queda el botón.
if (navigator.standalone === true || (window.matchMedia && matchMedia("(display-mode: standalone)").matches)) location.replace("/app/");
window.addEventListener("online", () => location.reload());
