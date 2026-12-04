// Lo primero que corre en la portada (antes de pintar): marca que hay JavaScript para el estilo.
// Va en archivo aparte y no dentro de la página: la Content-Security-Policy no deja correr código escrito en la página.
document.documentElement.classList.add("js");
// Si alguien agregó esta página a su pantalla de inicio y la abre desde el ícono, lo que busca es la app del celular.
if (navigator.standalone === true || (window.matchMedia && matchMedia("(display-mode: standalone)").matches)) location.replace("/app/");
