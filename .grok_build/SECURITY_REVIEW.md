# Modelo de amenazas — cliks-web (público)

## Qué es

Sitio estático + panel + app del celular en `app/`. Se publica en GitHub Pages detrás de Cloudflare. **Todo el contenido es público.**

## Límites de confianza

| Zona | Confianza |
|---|---|
| HTML/CSS/JS estático en el repo | Público; cualquiera lo lee |
| Navegador del visitante | No confiable |
| App celular (`app/`) hablando con el servidor | El servidor es la fuente de verdad |
| Servidor de licencias (otro repo) | Confidencial; este repo no debe filtrar sus secretos |

## Entradas no confiables

- Cualquier dato que venga del usuario, de `localStorage`, de la URL o de respuestas del API al pintarse en el DOM.
- Contenido de terceros embebido (si se añade).

## Amenazas prioritarias

1. **XSS** vía `innerHTML` u otras APIs que interpreten HTML sin escapar.
2. **Secretos en el cliente** (tokens, llaves, correos privados, datos de clientes).
3. **Confiar en el front para cobros o permisos** (precio/plan los decide el servidor).
4. **Filtrar e.firmas o contraseñas** en mensajes de error, logs del navegador o sync.

## Comportamiento seguro por diseño (no marcar como bug si se mantiene)

- El sitio no guarda e.firmas.
- El panel y la app del celular no deben recibir `.cer`/`.key`/contraseñas de e.firma.
- Escapar al pintar datos de usuario/API.

## Qué NO revisar pidiendo archivos

No pedir `.env`, bases `*.db`, ni certificados. Este repo no debe contenerlos.
