// Todo el JavaScript propio de la portada (index.html). Antes vivía dentro de la página; ahora va en este archivo para que
// la Content-Security-Policy pueda prohibir cualquier código escrito dentro de la página (así un error que meta código no corre).
// Se carga después de clik_visual.js y antes de visita.js y mascota.js (que llevan «defer»), igual que antes.

  const SERVIDOR = "https://servidor-licencias-37nv.onrender.com";

  // Banner de aviso, controlado desde el panel de control. Si el
  // servidor no contesta o no hay aviso activo, simplemente no se
  // muestra nada -- no debe poder tumbar la carga del resto del sitio.
  fetch(SERVIDOR + "/aviso")
    .then((r) => r.json())
    .then((datos) => {
      if (!datos.activo || !datos.mensaje) return;
      const banner = document.getElementById("banner-aviso");
      document.getElementById("banner-texto").textContent = datos.mensaje;
      banner.hidden = false;
    })
    .catch(() => {});

  // Qué versión de los términos aceptó. Si algún día cambian, poder
  // demostrar cuál era la vigente el día que la persona contrató.
  const VERSION_TERMINOS = "2026-12-25";

  // El domicilio (art. 76 Bis III de la Ley Federal de Protección al Consumidor) está escrito directo en el
  // <p id="domicilio"> de la sección «¿Necesitas ayuda antes de contratar?»: así se ve aunque no corra JavaScript.

  const QUIETO = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  function toast(t) { const e = document.getElementById("toast"); e.textContent = t; e.classList.add("ver"); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove("ver"), 2800); }
  // El fondito que se desliza detrás del botón elegido (en los videos y en los plazos).
  function moverPulgar(seg) {
    const on = seg.querySelector('[aria-pressed="true"], [aria-selected="true"]'), p = seg.querySelector(".pulgar");
    if (!on || !p) return;
    p.style.width = on.offsetWidth + "px"; p.style.transform = "translateX(" + (on.offsetLeft - 2) + "px)";
  }

  // Videos de la portada: "cómo funciona" y "cómo empezar".
  (function () {
    const VIDEOS = {
      funciona: { archivo: "videos/cliks-como-funciona.mp4?v=4", poster: "imagenes/video-portada.jpg?v=4" },
      empezar: { archivo: "videos/cliks-como-empezar.mp4?v=4", poster: "imagenes/video-portada-empezar.jpg?v=4" },
    };
    const video = document.getElementById("video-cliks");
    const seg = document.getElementById("seg-video");
    const pestanas = document.querySelectorAll(".pestana-video");
    pestanas.forEach(function (boton) {
      boton.addEventListener("click", function () {
        const v = VIDEOS[boton.dataset.video];
        pestanas.forEach(function (b) { b.setAttribute("aria-selected", b === boton ? "true" : "false"); });
        moverPulgar(seg);
        video.pause();
        video.poster = v.poster;
        video.querySelector("source").src = v.archivo;
        video.load();
      });
    });
    addEventListener("load", () => moverPulgar(seg));
    addEventListener("resize", () => moverPulgar(seg));
  })();

  // PRECIOS: los que valen HOY los dice el servidor (GET /precios): el de lanzamiento mientras queden lugares, y el de lista después.
  // Lo de aquí es sólo el arranque (el precio de LISTA, con IVA incluido) por si el servidor tardara: nunca se muestra una promoción
  // que el servidor no haya confirmado. Mismos precios de lista que precios.py (servidor_licencias), la única duplicación.
  // Cada licencia es de UNA persona (desde el 3-oct-2026 ya no se venden «asientos adicionales»).
  const PLANES = {
    1:  { nombre: "1 mes",   precio: 99,  lista: 99,  cada: "al mes" },
    3:  { nombre: "3 meses", precio: 269, lista: 269, cada: "cada 3 meses" },
    6:  { nombre: "6 meses", precio: 479, lista: 479, cada: "cada 6 meses" },
    12: { nombre: "1 año",   precio: 899, lista: 899, cada: "al año" },
  };
  let LANZ = { activo: false, quedan: 0, cupo: 10 };
  let PLAN_ELEGIDO = 12;
  let repintar = () => {};

  (function () {
    const $ = (id) => document.getElementById(id);
    // Sólo números finitos: si /precios mandara basura, no se pinta como HTML.
    const numero = (n) => { const x = Number(n); return Number.isFinite(x) ? x : NaN; };
    const peso = (n) => { const x = numero(n); return Number.isFinite(x) ? "$" + x.toLocaleString("es-MX") : "$—"; };
    const totalPrimerCobro = () => numero(PLANES[PLAN_ELEGIDO].precio);
    function precioConTachado(el, meses) {
      el.textContent = "";
      el.appendChild(document.createTextNode(peso(PLANES[meses].precio)));
      if (LANZ.activo && numero(PLANES[meses].lista) > numero(PLANES[meses].precio)) {
        el.appendChild(document.createTextNode(" "));
        const s = document.createElement("s");
        s.textContent = peso(PLANES[meses].lista);
        el.appendChild(s);
      }
    }

    // Precios: tarjetas con el precio de HOY (del servidor) + los 4 plazos como segmento dentro del pago.
    function pintarPlazos() {
      const cont = $("planes");
      cont.textContent = "";
      const pulgar = document.createElement("span");
      pulgar.className = "pulgar";
      pulgar.setAttribute("aria-hidden", "true");
      cont.appendChild(pulgar);
      for (const m of [1, 3, 6, 12]) {
        const sel = m === PLAN_ELEGIDO;
        const b = document.createElement("button");
        b.type = "button";
        b.setAttribute("role", "radio");
        b.setAttribute("aria-checked", String(sel));
        b.setAttribute("aria-pressed", String(sel));
        b.dataset.meses = String(m);
        b.textContent = PLANES[m].nombre;
        cont.appendChild(b);
      }
      requestAnimationFrame(() => moverPulgar($("planes")));
      precioConTachado($("pa-p1"), 1);
      $("pa-pm1").textContent = "al mes, IVA incluido";
      const ahorro = numero(PLANES[1].precio) * 12 - numero(PLANES[12].precio);
      precioConTachado($("pa-p12"), 12);
      $("pa-pm12").textContent = "al año (" + peso(Math.round(numero(PLANES[12].precio) / 12)) + " al mes)" +
        (ahorro > 0 ? ". Ahorras " + peso(ahorro) : "");
      const otros = $("pa-otros");
      otros.textContent = "";
      otros.appendChild(document.createTextNode("También hay "));
      for (const [m, sep] of [[3, " y "], [6, ". "]]) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "pa-elegir";
        b.dataset.meses = String(m);
        b.textContent = m + " meses (" + peso(PLANES[m].precio) + ")";
        otros.appendChild(b);
        otros.appendChild(document.createTextNode(sep));
      }
      otros.appendChild(document.createTextNode(
        "Precios en pesos, con IVA incluido. Una licencia es para una persona, en hasta 2 computadoras."));
    }

    function pintar() {
      const p = PLANES[PLAN_ELEGIDO];
      $("pv-nombre").textContent = "Plan de " + p.nombre;
      $("pv-precio").textContent = peso(p.precio);
      // La casilla dice el monto exacto del plan elegido: ahí está el consentimiento al cargo.
      // Enlaces fijos en HTML; el monto y el periodo van como texto (nunca innerHTML con datos del servidor).
      const caja = $("texto-acepto");
      caja.textContent = "";
      caja.appendChild(document.createTextNode("Acepto los "));
      const aTerm = document.createElement("a");
      aTerm.href = "terminos.html"; aTerm.target = "_blank"; aTerm.rel = "noopener noreferrer"; aTerm.textContent = "Términos";
      caja.appendChild(aTerm);
      caja.appendChild(document.createTextNode(", el "));
      const aPriv = document.createElement("a");
      aPriv.href = "privacidad.html"; aPriv.target = "_blank"; aPriv.rel = "noopener noreferrer"; aPriv.textContent = "Aviso de privacidad";
      caja.appendChild(aPriv);
      caja.appendChild(document.createTextNode(" y el cobro de "));
      const monto = document.createElement("b");
      monto.textContent = peso(totalPrimerCobro()) + " " + p.cada;
      caja.appendChild(monto);
      caja.appendChild(document.createTextNode(" al terminar los 7 días gratis. "));
      const ver = document.createElement("button");
      ver.type = "button"; ver.className = "pc-mas"; ver.id = "ver-detalle";
      ver.setAttribute("aria-expanded", "false"); ver.textContent = "Ver detalle";
      caja.appendChild(ver);
      ver.onclick = (e) => {
        e.preventDefault();
        const d = $("detalle-acepto"); d.hidden = !d.hidden;
        e.target.setAttribute("aria-expanded", String(!d.hidden));
      };
    }

    $("planes").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-meses]"); if (!b) return;
      PLAN_ELEGIDO = +b.dataset.meses; pintarPlazos(); pintar();
      if (window.rodarPrecio) window.rodarPrecio($("pv-precio"));
      if (PLAN_ELEGIDO === 12 && typeof feliz === "function") feliz(1400);
    });
    // Paso 2: al tocar el botón de una tarjeta (o «3 meses»/«6 meses») aparece el pago con ese plazo ya elegido.
    $("pa-ti").addEventListener("click", (e) => {
      const b = e.target.closest(".pa-elegir"); if (!b) return;
      if (b.dataset.meses) PLAN_ELEGIDO = +b.dataset.meses;
      const pago = $("pa-pago"), nuevo = pago.hidden;
      pago.hidden = false; pintarPlazos(); pintar();
      pago.scrollIntoView({ behavior: QUIETO ? "auto" : "smooth", block: "center" });
      $("correo").focus({ preventScroll: true });
      if (nuevo && !QUIETO) pago.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "cubic-bezier(.23,1,.32,1)" });
      if (PLAN_ELEGIDO === 12 && typeof feliz === "function") feliz(1400);
    });
    // Pestañas «Para ti» / «Para tu despacho».
    const segPara = $("seg-para");
    const verPara = (cual) => {
      segPara.querySelectorAll("button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.para === cual)));
      $("pa-ti").hidden = cual !== "ti"; $("pa-despacho").hidden = cual !== "despacho";
      moverPulgar(segPara); if (cual === "ti") moverPulgar($("planes"));
    };
    segPara.addEventListener("click", (e) => { const b = e.target.closest("button[data-para]"); if (b) verPara(b.dataset.para); });
    $("pa-ver-ti").onclick = () => verPara("ti");
    addEventListener("load", () => moverPulgar(segPara));
    addEventListener("resize", () => moverPulgar(segPara));
    $("btn-factura").onclick = () => { const t = $("texto-factura"); t.hidden = !t.hidden; $("btn-factura").setAttribute("aria-expanded", String(!t.hidden)); };
    addEventListener("load", () => moverPulgar($("planes")));
    addEventListener("resize", () => moverPulgar($("planes")));

    // ---- El símbolo de Cliks junto al correo: da un giro cuando terminas de escribir tu correo o aceptas ----
    const sim = $("pc-simbolo");
    const gira = () => { if (QUIETO) return; sim.classList.remove("gira"); void sim.offsetWidth; sim.classList.add("gira"); };
    sim.addEventListener("animationend", () => sim.classList.remove("gira"));
    $("correo").addEventListener("change", gira);
    $("acepto").addEventListener("change", (e) => { if (e.target.checked) gira(); });
    $("acepta-promos").addEventListener("change", (e) => { if (e.target.checked) gira(); });

    // ---- La promoción: sólo se muestra si el servidor confirma que todavía quedan lugares; se apaga sola al llegar a la décima venta ----
    function pintarPromocion() {
      $("promo").hidden = !LANZ.activo;
      $("promo-hero").hidden = !LANZ.activo;
      if (LANZ.activo) {
        $("promo").textContent = "Precio de lanzamiento";   // a propósito no dice cuántos lugares quedan (decisión de Rodrigo, 29-nov)
        $("promo-hero").textContent = "Precio de lanzamiento para las primeras " + LANZ.cupo + " licencias";
      }
    }
    async function cargarPrecios() {
      try {
        const r = await fetch(SERVIDOR + "/precios");
        if (!r.ok) throw new Error();
        const d = await r.json();
        for (const m of [1, 3, 6, 12]) {
          const x = d.planes[String(m)];
          const precio = numero(x && x.precio), lista = numero(x && x.lista);
          if (Number.isFinite(precio)) PLANES[m].precio = precio;
          if (Number.isFinite(lista)) PLANES[m].lista = lista;
        }
        LANZ = d.lanzamiento;
      } catch (e) { /* sin respuesta: se queda el precio de lista y ninguna promoción */ }
    }
    repintar = () => { pintarPlazos(); pintar(); pintarPromocion(); };
    window.cargarPrecios = async () => { await cargarPrecios(); repintar(); };
    repintar();
    cargarPrecios().then(repintar);
  })();

  function mostrarPrecio(e) {
    if (e) e.preventDefault();
    document.getElementById("seccion-precio").scrollIntoView({ behavior: QUIETO ? "auto" : "smooth", block: "start" });
    const c = document.getElementById("correo");
    if (c.offsetParent) c.focus({ preventScroll: true });
  }

  // El botón se apaga ("Abriendo pago...") mientras se abre la pantalla de Stripe. Si la persona regresa con la flecha
  // «atrás» (por ejemplo porque se equivocó de correo), Safari y Chrome devuelven la página TAL COMO SE QUEDÓ: con el
  // botón apagado. Por eso cada vez que la página se muestra de nuevo, el botón vuelve a quedar listo.
  function restablecerBotonDePago() {
    const boton = document.getElementById("btn-pagar");
    if (!boton) return;
    boton.disabled = false;
    boton.textContent = "Empezar mis 7 días gratis";
  }
  window.addEventListener("pageshow", restablecerBotonDePago);

  // Un temblor corto en lo que hay que corregir (el estilo vive en tema.css y respeta «reducir movimiento»).
  function temblar(el) {
    if (!el) return;
    el.classList.remove("tiembla"); void el.offsetWidth; el.classList.add("tiembla");
    el.addEventListener("animationend", () => el.classList.remove("tiembla"), { once: true });
  }

  // Sólo Stripe o esta misma página: un url_de_pago raro no debe llevarte a un sitio falso.
  function urlDePagoSegura(url) {
    try {
      const u = new URL(String(url || ""), window.location.href);
      const host = u.hostname.toLowerCase();
      if (u.protocol === "https:") {
        if (host === "checkout.stripe.com" || host === "billing.stripe.com") return u.href;
        if (host === "cliks.mx" || host === "www.cliks.mx") return u.href;
      }
      // Pruebas locales (humo): mismo origen http://127.0.0.1
      if (host === window.location.hostname && (u.protocol === "https:" || u.protocol === window.location.protocol)) return u.href;
      return null;
    } catch (e) { return null; }
  }

  async function pagar() {
    const correo = document.getElementById("correo").value.trim();
    const errorEl = document.getElementById("error");
    const boton = document.getElementById("btn-pagar");

    errorEl.style.display = "none";

    if (!correo.includes("@") || !correo.includes(".")) {
      errorEl.textContent = "Escribe un correo válido.";
      errorEl.style.display = "block";
      temblar(document.getElementById("correo"));
      return;
    }
    // La ley pide consentimiento expreso e informado para el cargo
    // recurrente, después de haber tenido acceso a los términos. Sin
    // esta palomita no hay contrato exigible, así que no se avanza.
    if (!document.getElementById("acepto").checked) {
      errorEl.textContent = "Para continuar, acepta los términos y el cargo recurrente.";
      errorEl.style.display = "block";
      temblar(document.getElementById("acepto").closest("label") || document.getElementById("acepto"));
      return;
    }

    boton.disabled = true;
    boton.textContent = "Abriendo pago...";

    try {
      const respuesta = await fetch(SERVIDOR + "/clientes/pagar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          correo: correo,
          asientos: 1,                       // una licencia = una persona
          duracion_meses: PLAN_ELEGIDO,
          // El precio que la persona está viendo y aceptando. Si el servidor tiene otro (p. ej. justo se acabó el lanzamiento),
          // responde 409 en vez de cobrar algo distinto a lo que se aceptó.
          precio_mostrado_centavos: PLANES[PLAN_ELEGIDO].precio * 100,
          // Stripe sustituye {CHECKOUT_SESSION_ID}; el servidor lo usa para dar un boleto de descarga de un solo uso.
          url_exito: window.location.origin + "/gracias.html?session_id={CHECKOUT_SESSION_ID}",
          url_cancelado: window.location.href,
          // Queda registrado con fecha: la ley exige poder demostrar
          // que la persona aceptó los términos y el cargo recurrente.
          acepto_terminos: true,
          version_terminos: VERSION_TERMINOS,
          // Casilla OPCIONAL, sin marcar de entrada: sólo si la persona la marca.
          acepta_promociones: document.getElementById("acepta-promos").checked,
        }),
      });
      const datos = await respuesta.json();
      if (respuesta.status === 409) {
        // Los precios cambiaron mientras decidía: se actualizan en pantalla y hay que volver a aceptar con el monto nuevo.
        await window.cargarPrecios();
        document.getElementById("acepto").checked = false;
        errorEl.textContent = datos.detail + " Ahora el plan de " + PLANES[PLAN_ELEGIDO].nombre + " cuesta $" + PLANES[PLAN_ELEGIDO].precio.toLocaleString("es-MX") + " (IVA incluido).";
        errorEl.style.display = "block";
        boton.disabled = false;
        boton.textContent = "Empezar mis 7 días gratis";
        return;
      }
      if (!respuesta.ok) {
        throw new Error(datos.detail || "No se pudo abrir el pago.");
      }
      const destino = urlDePagoSegura(datos.url_de_pago);
      if (!destino) throw new Error("El enlace de pago no es válido. Intenta de nuevo o escríbenos.");
      window.location.href = destino;
    } catch (err) {
      errorEl.textContent = "No se pudo conectar: " + err.message;
      errorEl.style.display = "block";
      boton.disabled = false;
      boton.textContent = "Empezar mis 7 días gratis";
    }
  }

// Los botones «Empezar gratis» / «Probar 7 días gratis» y el de pagar (antes eran onclick="…" dentro de la página).
document.querySelectorAll("[data-ir-precio]").forEach((a) => a.addEventListener("click", mostrarPrecio));
document.getElementById("btn-pagar").addEventListener("click", () => { pagar(); });

// Cada bloque va en su propio try: si uno fallara, los demás siguen funcionando (como cuando eran <script> separados).
try {
// Las demostraciones de la página: la ventanita de la app que descarga sola, el chat de Clik y el historial.
// Todo es de ejemplo (clientes ficticios) y no se conecta a nada.
(function () {
  const q = (s, r = document) => r.querySelector(s), qq = (s, r = document) => [...r.querySelectorAll(s)];
  const chatEjemplo = q(".chat2");
  if (chatEjemplo && "IntersectionObserver" in window)
    new IntersectionObserver((v) => document.documentElement.classList.toggle("demo-a-la-vista", v[0].isIntersecting), { threshold: 0.15 }).observe(chatEjemplo);

  /* La ventanita de la app, en vivo */
  const CLI = [
    ["Ejemplo Comercial", "EJE010101AA1", "#f6a43a,#ee7d1f", 303, "Positivo"],
    ["Laboratorios Ficticios", "LAB010101FF6", "#f57ab4,#e0408a", 12, null],
    ["Muestra Consultores", "MUE010101CC3", "#6ea0ff,#2f6fed", 82, null],
    ["Demostración y Servicios", "DEM010101BB2", "#a78bfa,#6d4aff", 634, null],
    ["Taller Muestra Norte", "TMN010101DD4", "#4fdcae,#12a06e", 19, "Positivo"],
  ];
  const nivelD = (d) => d <= 30 ? "rojo" : d <= 90 ? "ambar" : "verde";
  const pill = (r) => r === "Positivo" ? '<span class="chip verde"><i></i>Positivo</span>' : r === "Negativo" ? '<span class="chip rojo"><i></i>Negativo</span>' : r === "x" ? '<span class="chip azul"><span class="giro"></span>Consultando…</span>' : '<span class="chip gris">Sin descargar hoy</span>';
  function pintarVentana() {
    q("#v-lista").innerHTML = CLI.map((c, i) => `<div class="v-fila entra" style="animation-delay:${.35 + i * .05}s"><span class="v-quien"><span class="ini" style="background:linear-gradient(135deg,${c[2]})">${c[0][0]}</span><span style="min-width:0"><b>${c[0]}</b><small>${c[1]} · e.firma</small></span></span>
      <span class="dias ${nivelD(c[3])}">${c[3]}<small>días</small></span><span id="p${i}">${pill(c[4])}</span></div>`).join("");
  }
  async function demoDescarga() {
    const pend = CLI.map((c, i) => i).filter((i) => !CLI[i][4]);
    q("#v-bola").className = "bola azul"; q("#v-estado").textContent = "Descargando…";
    for (let k = 0; k < pend.length; k++) {
      const i = pend[k]; q("#v-etq").textContent = `Descargando ${k + 1} de ${pend.length}`; q("#p" + i).innerHTML = pill("x");
      await espera(900); CLI[i][4] = i === 2 ? "Negativo" : "Positivo"; q("#p" + i).innerHTML = pill(CLI[i][4]);
      q("#v-av").style.clipPath = `inset(0 ${100 - (k + 1) / pend.length * 100}% 0 0)`;
    }
    q("#v-etq").textContent = "Listo"; q("#v-bola").className = "bola"; q("#v-bola").style.background = "var(--rojo)"; q("#v-estado").textContent = "1 salió negativo";
    await espera(3200);
    CLI.forEach((c, i) => { if (pend.includes(i)) c[4] = null; }); q("#v-av").style.clipPath = ""; q("#v-etq").textContent = "Descargar para todos";
    q("#v-bola").style.background = ""; q("#v-estado").textContent = "3 sin descargar"; pintarVentana();
  }
  pintarVentana();
  if (!QUIETO) (async () => { await espera(2200); for (;;) { if (document.hidden) { await espera(1000); continue; } await demoDescarga(); await espera(2500); } })();

  /* Clik contesta con cosas visuales (PDF ya abierto, gráficas, tablas). Las piezas viven en clik_visual.js */
  if (window.CV) CV.iniciar({ clase: "app-clara", externoTexto: "Abrir aparte", externo: () => toast("En la app se abre en tu visor de PDF.") });
  const DEMO = [
    { n: "Ejemplo Comercial", c: "#f6a43a,#ee7d1f", r: "Positivo", d: 303 },
    { n: "Laboratorios Ficticios", c: "#f57ab4,#e0408a", r: "Positivo", d: 12 },
    { n: "Muestra Consultores", c: "#6ea0ff,#2f6fed", r: "Negativo", d: 82 },
    { n: "Demostración y Servicios", c: "#a78bfa,#6d4aff", r: "Positivo", d: 634 },
    { n: "Taller Muestra Norte", c: "#4fdcae,#12a06e", r: "Positivo", d: 19 },
    { n: "Ana Pérez Ejemplo", c: "#ffb86b,#f0702b", r: "Positivo", d: 140 },
  ];
  const PDF_NEG = { tipo: "opinion", nombre: "Muestra Consultores S.C.", rfc: "MUE010101CC3", resultado: "Negativo", folio: "26NA4821093", fecha: "2026-11-13", archivo: "opinion_2026-11-13.pdf", ruta: "Clientes › Muestra Consultores › 2026-11" };
  const venceEl = (d) => "Vence el " + new Date(2026, 10, 13 + d).toLocaleDateString("es-MX", { day: "numeric", month: "short" }).replace(".", "");
  const SAT_24H = [1.2, 1.3, 1.1, 1.2, 1.4, 1.3, 1.2, 1.5, 2.2, 4.9, 3.4, 1.7, 1.3, 1.2, 1.1, 1.2, 1.3, 1.4, 1.2, 1.1, 1.3, 1.2, 1.1, 1.2];
  const PREGUNTAS = [
    ["¿A quién le salió negativa?", () => "Solo a <b>Muestra Consultores</b>. Los otros 5 salieron positivos. Aquí está su opinión:" + CV.pdf(PDF_NEG)],
    ["¿Qué e.firmas vencen pronto?", () => "Dos vencen en menos de un mes. Renuévalas en el SAT antes de esa fecha:"
      + CV.vigencias(DEMO.filter((c) => c.d <= 90).sort((a, b) => a.d - b.d).map((c) => ({ nombre: c.n, dias: c.d, fecha: venceEl(c.d) })))],
    ["¿Cómo van mis clientes?", () => "Vas bien: <b>5 de tus 6 clientes</b> están al corriente hoy."
      + CV.dona({ total: 6, partes: [{ etq: "Positivos", n: 5, col: "var(--verde)" }, { etq: "Negativos", n: 1, col: "var(--rojo)" }, { etq: "Sin descargar hoy", n: 0, col: "var(--muy-tenue)" }], notaFuerte: "2 e.firmas", nota: "vencen en menos de 30 días" })],
    ["Descarga a todos ahora", chatDescarga],
    ["¿Se cayó el portal del SAT?", () => "No, funciona normal. Hace 14 horas estuvo lento un rato, pero ya se compuso."
      + CV.sat({ puntos: SAT_24H, revisado: "hace 5 min", datos: [["Responde en", "1.2 s"], ["Lento hoy", "1 vez"], ["Tus descargas", "Sin errores"]] })],
  ];
  let chatTurno = 0, chatAuto = true;
  async function correrChat(i) {
    const turno = ++chatTurno, vivo = () => turno === chatTurno, c = q("#chat-demo"), [pregunta, resp] = PREGUNTAS[i];
    qq("#preguntas button").forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
    c.innerHTML = "";
    const poner = (cls, html) => { const m = document.createElement("div"); m.className = "msg " + cls; m.innerHTML = html; c.appendChild(m);
      if (!QUIETO && m.animate) m.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "cubic-bezier(.23,1,.32,1)" }); return m; };
    const clik = (html) => poner("clik", `<span class="simbolo av" aria-hidden="true"></span><div class="t">${html}</div>`);
    poner("yo", pregunta);
    const o = poner("clik", `<span class="simbolo av pensando" role="img" aria-label="Pensando"></span>`);
    await espera(QUIETO ? 0 : 900); if (!vivo()) return;
    o.remove();
    const r = resp({ clik, vivo });
    if (typeof r === "string") clik(r); else await r;
  }
  /* «Descarga a todos»: pregunta primero; con el «Sí» se ve la descarga en vivo */
  async function chatDescarga({ clik, vivo }) {
    const m = clik('<div class="confirma">¿Lo hago? Voy a descargar la opinión de tus 6 clientes. Tarda unos minutos.<span class="bts"><button class="btn btn-1 btn-chico" type="button">Sí, descárgalas</button><button class="btn btn-2 btn-chico" type="button">Ahora no</button></span></div>');
    const [si, no] = qq(".confirma button", m);
    const ok = await new Promise((res) => {
      si.onclick = () => res(true); no.onclick = () => res(false);
      if (chatAuto && !QUIETO) setTimeout(() => { if (vivo() && chatAuto) { si.classList.add("apretado"); setTimeout(() => res(true), 240); } }, 1800);
    });
    if (!vivo()) return;
    const t = m.querySelector(".t");
    if (!ok) { t.textContent = "Va, cuando quieras. Aquí estoy."; return; }
    t.innerHTML = "Va, empecé. Así va:" + CV.progreso(DEMO.map((c) => ({ nombre: c.n, color: c.c })));
    const tarjeta = t.querySelector(".cv-prog");
    for (let k = 0; k < DEMO.length; k++) {
      CV.marcar(tarjeta, k, "bajando"); await espera(QUIETO ? 0 : 620); if (!vivo()) return;
      CV.marcar(tarjeta, k, DEMO[k].r, DEMO[k].r === "Negativo" ? CV.doc(PDF_NEG) : null);
    }
    await espera(QUIETO ? 0 : 450); if (!vivo()) return;
    clik(`Listo. Solo <b>Muestra Consultores</b> salió negativa.<div class="cv-acciones"><button class="btn btn-2 btn-chico" type="button" data-cv-abrir="${CV.doc(PDF_NEG)}">Ver su PDF</button></div>`);
  }
  async function rotarChat() {
    if (!window.CV) return;
    if (QUIETO) { correrChat(0); return; }
    for (let i = 0; chatAuto; i = (i + 1) % PREGUNTAS.length) {
      await correrChat(i); if (!chatAuto) return;
      await espera(6500);
    }
  }
  if (window.CV) {
    q("#preguntas").innerHTML = PREGUNTAS.map(([p], i) => `<button type="button" data-q="${i}" aria-pressed="false">${p}</button>`).join("");
    qq("#preguntas button").forEach((b) => b.onclick = () => { chatAuto = false; correrChat(+b.dataset.q); });
    q("#chat-demo").addEventListener("click", () => { chatAuto = false; }, true);
  }

  /* Historial de 60 días (la tira de colores) */
  q("#tira").innerHTML = Array.from({ length: 60 }, (_, i) => `<i class="${i % 4 === 1 ? (i > 50 ? "n" : "p") : ""}"></i>`).join("");

  /* Las secciones aparecen al llegar a ellas; el chat arranca cuando se ve */
  const mostrar = (el) => { el.classList.add("ver"); if (el.querySelector("#chat-demo") && !el._listo) { el._listo = 1; rotarChat(); } };
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { mostrar(e.target); io.unobserve(e.target); } }), { rootMargin: "0px 0px -12% 0px" });
    qq(".revela").forEach((el) => io.observe(el));
  } else qq(".revela").forEach(mostrar);
})();
} catch (e) { console.error(e); }

// Cada bloque va en su propio try: si uno fallara, los demás siguen funcionando (como cuando eran <script> separados).
try {
// Opiniones REALES de clientes. La sección está oculta y sólo aparece si el servidor confirma que ya hay suficientes calificaciones.
(function () {
  if (!window.fetch) return;
  fetch("https://servidor-licencias-37nv.onrender.com/opiniones/publicas")
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      if (!d || d.mostrar !== true || !(d.total >= 3)) return;
      var seccion = document.getElementById("opiniones"), lista = document.getElementById("op-lista");
      document.getElementById("op-promedio").textContent = d.promedio.toLocaleString("es-MX", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "/5";
      document.getElementById("op-total").textContent = d.total + (d.total === 1 ? " opinión" : " opiniones");
      document.getElementById("op-estrellas").style.setProperty("--p", Math.round(d.promedio / 5 * 100) + "%");
      document.getElementById("op-resumen").setAttribute("aria-label", "Calificación " + d.promedio + " de 5, con " + d.total + " opiniones");
      (d.comentarios || []).slice(0, 6).forEach(function (c) {
        var t = document.createElement("div"); t.className = "op-tarjeta";
        var e = document.createElement("span"); e.className = "op-estrellas"; e.style.setProperty("--p", Math.round(c.estrellas / 5 * 100) + "%"); e.textContent = "★★★★★"; e.style.fontSize = "17px";
        var p = document.createElement("p"); p.textContent = c.texto;
        var q = document.createElement("div"); q.className = "op-quien";
        var i = document.createElement("span"); i.className = "op-inicial"; i.textContent = (c.nombre || "?").trim().charAt(0).toUpperCase();
        var n = document.createElement("b"); n.textContent = c.nombre;
        q.appendChild(i); q.appendChild(n); t.appendChild(e); t.appendChild(p); t.appendChild(q); lista.appendChild(t);
      });
      if (!(d.comentarios || []).length) lista.style.display = "none";
      seccion.hidden = false;
    })
    .catch(function () { /* sin conexión o sin opiniones: la sección simplemente no aparece */ });
})();
} catch (e) { console.error(e); }

// Cada bloque va en su propio try: si uno fallara, los demás siguen funcionando (como cuando eran <script> separados).
try {
/* ===== Piezas nuevas: aviso que se cierra, correo con palomita, precio que rueda y botones de copiar ===== */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var QUIETO = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 19 · cerrar la franja: se encoge, no brinca
  var fa = $("banner-aviso");
  if (fa) fa.querySelector(".fa-x").addEventListener("click", function () { fa.classList.add("cierra"); setTimeout(function () { fa.hidden = true; }, 320); });

  // 5 · correo: palomita cuando está bien, aviso claro al salir del campo si está mal
  var ci = $("correo"), cc = $("correo-c"), cm = $("correo-msg"), cx = $("correo-x");
  function bien(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }
  function porQue(v) { if (!v) return ""; if (v.indexOf("@") < 0) return "Le falta la @."; if (!/@[^@]+\.[^@]{2,}$/.test(v)) return "Le falta el final, por ejemplo .com o .mx."; if (/\s/.test(v)) return "Tiene un espacio."; return "Revisa que esté bien escrito."; }
  ci.addEventListener("input", function () { var v = ci.value.trim(); cx.hidden = !ci.value; cc.classList.toggle("ok", bien(v)); if (bien(v) || !v) { cc.classList.remove("mal"); cm.textContent = ""; } });
  ci.addEventListener("blur", function () { var v = ci.value.trim(); if (v && !bien(v)) { cc.classList.add("mal"); cm.textContent = porQue(v); } });
  cx.addEventListener("click", function () { ci.value = ""; ci.dispatchEvent(new Event("input")); ci.focus(); });

  // 24 · el precio rueda dígito por dígito
  window.rodarPrecio = function (el) {
    var txt = el.textContent, viejo = el.dataset.antes || txt; el.dataset.antes = txt;
    if (QUIETO || viejo === txt) return;
    var r = document.createElement("span"); r.className = "rueda"; r.setAttribute("aria-hidden", "true");
    var cols = [];
    for (var i = 0; i < txt.length; i++) {
      var ch = txt[i];
      if (!/\d/.test(ch)) { var f = document.createElement("span"); f.textContent = ch; r.appendChild(f); continue; }
      var col = document.createElement("span"); col.className = "col"; var tira = document.createElement("span"); tira.style.display = "block";
      for (var d = 0; d <= 9; d++) { var c = document.createElement("span"); c.textContent = d; tira.appendChild(c); }
      col.appendChild(tira); r.appendChild(col);
      var desde = /\d/.test(viejo[i] || "") ? +viejo[i] : 0; cols.push([tira, desde, +ch]);
    }
    el.textContent = ""; el.appendChild(r); el.setAttribute("aria-label", txt);
    cols.forEach(function (c) { c[0].querySelectorAll("span").forEach(function (s) { s.style.transition = "none"; s.style.transform = "translateY(" + (-c[1] * 100) + "%)"; }); });
    void r.offsetWidth;
    cols.forEach(function (c, k) { c[0].querySelectorAll("span").forEach(function (s) { s.style.transition = "transform .55s cubic-bezier(.23,1,.32,1) " + (k * 40) + "ms"; s.style.transform = "translateY(" + (-c[2] * 100) + "%)"; }); });
    clearTimeout(el._t); el._t = setTimeout(function () { el.textContent = txt; el.removeAttribute("aria-label"); }, 900);
  };
  setTimeout(function () { var p = $("pv-precio"); if (p) p.dataset.antes = p.textContent; }, 1500);

  // 4 / 10 · copiar: el botón no cambia de tamaño y dice «Copiado» 2 segundos
  var ICO_C = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2.5"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>';
  var ICO_OK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  // también junto al WhatsApp de la tarjeta de Ayuda
  document.querySelectorAll('#ayuda a[href="https://wa.me/525566738980"]').forEach(function (a) {
    var b = document.createElement("button"); b.type = "button"; b.className = "copiar-b"; b.dataset.copiar = "55 6673 8980"; b.setAttribute("aria-label", "Copiar número de WhatsApp"); a.after(b);
  });
  document.querySelectorAll("[data-copiar]").forEach(function (b) {
    b.innerHTML = ICO_C + "Copiar";
    b.addEventListener("click", function () {
      var ok = function () { b.classList.add("hecho"); b.innerHTML = ICO_OK + "Copiado"; clearTimeout(b._t); b._t = setTimeout(function () { b.classList.remove("hecho"); b.innerHTML = ICO_C + "Copiar"; }, 2000); };
      try { navigator.clipboard.writeText(b.dataset.copiar).then(ok, ok); } catch (e) { ok(); }
    });
  });

})();
} catch (e) { console.error(e); }

// Franja de placas: se repite el grupo (4 iguales, para que la vuelta no se note) y el estilo la desliza.
// Las copias son sólo de adorno: ni el lector de pantalla ni el teclado pasan por ellas.
(function () {
  const pista = document.getElementById("placas-pista");
  if (!pista || QUIETO) return;
  const grupo = pista.firstElementChild;
  for (let i = 0; i < 3; i++) {
    const copia = grupo.cloneNode(true);
    copia.setAttribute("aria-hidden", "true");
    copia.querySelectorAll("a").forEach((a) => { a.tabIndex = -1; });
    pista.append(copia);
  }
  pista.classList.add("mueve");
  pista.parentElement.classList.add("con-mueve");
})();
