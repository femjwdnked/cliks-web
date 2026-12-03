# Reglas de revisión Bugbot — Cliks / cliks-web

Este repositorio es **público** (cliks.mx). Todo lo que se sube aquí lo ve cualquiera.

## Regla de oro (producto Cliks)

- Las **e.firmas** (.cer, .key y contraseñas) **nunca** salen de la computadora del contador: ni al servidor, ni a la IA, ni a correos, registros, respaldos, mensajes de error o el celular.
- Marca un hallazgo **crítico** si un cambio envía, registra, muestra o pide e.firmas, llaves privadas o contraseñas del SAT.

## Este repo (web pública + app del celular)

- **Nada privado aquí:** no llaves, correos privados, datos de clientes, notas internas, tokens ni `.env`.
- **XSS:** nunca pintar datos con `innerHTML` sin escapar. Usa `textContent` o la función de escape que ya existe (`app/`, `panel.html`, scripts).
- No meter secretos en JavaScript del cliente, HTML, comentarios ni commits.
- Precio, plan y permisos los decide el **servidor**, nunca lo que mande la página sola.
- Si cambia `index.html`, `privacidad.html`, `terminos.html` o `instalar.html`, recordar regenerar `conocimiento_web.txt` en `servidor_licencias`.

## Bugs a marcar con prioridad

- Fugas de datos en el panel o en `app/` (tokens en URL, localStorage inseguro, logs con datos de clientes).
- HTML/JS que confíe en datos del servidor o del usuario sin validar/escapar.
- Cambios que rompan el diseño aprobado (fondo blanco, azul `#2f6fed`) sin pedirlo.
- Repetir tonos de azul de mascota (la prueba `pruebas/revisar_sitio.py` lo detecta).

## No pedir en revisiones

- No pedir abrir `.env`, `*.db`, `*.key`, `*.cer`, `*.pem`, `*.p12`, `*.pfx`.
- No sugerir subir e.firmas “para facilitar” sync, IA o soporte.
