// Va en archivo aparte (antes estaba dentro de c.html): la Content-Security-Policy no deja correr código escrito dentro de la página.
// El QR de la computadora abre cliks.mx/c#CLIKS1:… — la app del celular vive en /app/. Se pasa el código tal cual
// (lo que va después del «#» nunca viaja a ningún servidor) y «replace» hace que esta página no quede en el historial.
location.replace("/app/" + (location.hash || ""));
