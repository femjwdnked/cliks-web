// El panel de control ya no vive en cliks.mx: vive en el servidor de Cliks (su propio sitio, con protección anti-iframe).
// Esta página sólo limpia lo que el panel viejo dejaba guardado en este navegador y lleva al panel nuevo.
(function () {
  "use strict";
  // El panel viejo guardaba aquí la sesión de administrador (o, con servidores viejos, la llave): se borra para siempre.
  try { localStorage.removeItem("cliks_panel_llave"); } catch (e) { /* sin almacenamiento: no hay nada que borrar */ }
  try { sessionStorage.removeItem("cliks_panel_llave"); } catch (e) { /* igual */ }
  location.replace("https://servidor-licencias-37nv.onrender.com/admin/panel");
})();
