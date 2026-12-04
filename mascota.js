/* El botón de ayuda de Cliks: el símbolo de Cliks (el asterisco azul) en un círculo blanco, flotando abajo a la derecha.
   Al pulsarlo abre un chat de ayuda con las dudas más comunes y, si no basta, botones para hablar con una persona.
   (Antes aquí vivía la mascota; ahora todo el sitio usa el símbolo.)
   Cualquier <span class="cliks-mascota" data-tam="64"></span> que quede también se vuelve el símbolo. Respeta "reducir movimiento". */
(function () {
  "use strict";
  var WHATSAPP = "https://wa.me/525566738980?text=" + encodeURIComponent("Hola, tengo una duda sobre Cliks.");
  var INSTAGRAM = "https://ig.me/m/cliks.mx";               // abre el mensaje directo a @cliks.mx en Instagram
  var CORREO = "mailto:contacto@cliks.mx?subject=" + encodeURIComponent("Duda sobre Cliks");
  var COTIZAR = "https://wa.me/525566738980?text=" + encodeURIComponent("Hola, somos un despacho o empresa y queremos una cotización de Cliks.");
  var CANCELAR = "https://billing.stripe.com/p/login/5kQcMY9Lz4Mz1Cs0IoefC00";
  // El asistente con IA vive en nuestro servidor (la llave nunca está en esta página). Si está apagado o no contesta, el chat sigue como siempre.
  var API = "https://servidor-licencias-37nv.onrender.com";
  var ENLACES_OK = [CANCELAR, "https://wa.me/525566738980", INSTAGRAM], DOMINIOS_OK = ["cliks.mx", "www.cliks.mx"];

  // Las dudas de quien visita el sitio. Cada respuesta son párrafos; un trozo puede ser texto o un enlace {t, h}.
  var FAQ = [
    { p: "¿Qué es Cliks?", r: [["Es una app para Mac y Windows que baja por ti, con la e.firma, los documentos del SAT de tus clientes (opinión de cumplimiento y constancia de situación fiscal) y te avisa cuándo vence cada e.firma. Tu e.firma, tus clientes y tus PDF se quedan en tu computadora."]] },
    { p: "¿Cuánto cuesta y cómo es la prueba?", r: [["Empiezas con ", "7 días gratis", ": hoy no se te cobra nada y puedes cancelar cuando quieras. Los planes y precios están en ", { t: "«Elige cada cuánto quieres pagar»", h: "#seccion-precio" }, "."]] },
    { p: "¿Mi e.firma sale de mi computadora?", r: [["No. Se guarda cifrada en tu computadora y nunca se sube a ningún servidor nuestro: la app entra al portal del SAT desde tu propio equipo."]] },
    { p: "¿Cómo cancelo?", r: [["Sin hablar con nadie, desde ", { t: "este enlace", h: CANCELAR }, ". No se te vuelve a cobrar y conservas el acceso hasta que termine lo que ya pagaste. Si cancelas durante la prueba, no se te cobra."]] },
    { p: "¿Dan factura?", r: [["Sí. En la pantalla de pago marca la casilla ", "«Estoy comprando en calidad de empresa»", " (también si eres persona física), escribe tu RFC y tu nombre o razón social como salen en tu constancia de situación fiscal, y llena código postal, régimen y uso de CFDI. La factura se emite cuando se hace el primer cobro (la prueba gratis no genera cobro)."], ["Si se te pasó, escríbenos a contacto@cliks.mx con esos datos."]] },
    { p: "Somos un despacho o empresa grande, ¿hay algo especial?", r: [["Sí, con gusto. Cuéntanos cuántas personas y computadoras son y si necesitan factura o una forma de pago distinta, y te respondemos con una propuesta a tu medida."], [{ t: "Pedir una cotización por WhatsApp", h: COTIZAR }, " o escribe a contacto@cliks.mx."]] },
    { p: "Ya pagué, ¿cómo la instalo?", r: [["Aquí está la guía paso a paso: ", { t: "Cómo instalar", h: "instalar.html" }, ". La primera vez, Windows o Mac muestran una advertencia normal con los programas nuevos; la guía explica qué hacer."]] },
    { p: "¿Funciona en Mac y en Windows?", r: [["Sí, en las dos. Te pide tu correo y te manda un código para entrar. Si prefieres, también puedes crear una contraseña (es opcional)."]] }
  ];
  var quieto = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var css = [
    ".cm{position:relative;display:inline-block;flex-shrink:0;width:var(--t,64px);height:var(--t,64px);border-radius:50%;background:#fff url(imagenes/simbolo-cliks.svg) center/50% no-repeat;box-shadow:0 0 0 .5px rgba(20,20,19,.12),0 14px 30px -14px rgba(0,0,0,.6);transition:transform .35s cubic-bezier(.3,.9,.3,1)}",
    ".cm-soporte{position:fixed;right:14px;bottom:12px;z-index:60;display:flex;align-items:center;gap:8px;text-decoration:none;-webkit-tap-highlight-color:transparent}",
    ".cm-soporte .cm{--t:58px}",
    ".cm-soporte:hover .cm,.cm-soporte:focus-visible .cm{transform:scale(1.06) rotate(60deg)}",
    ".cm-burbuja{background:#fff;color:#101828;font:700 13.5px/1.2 -apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;padding:10px 14px;border-radius:14px;box-shadow:0 12px 30px -10px rgba(16,24,40,.35),0 0 0 1px rgba(16,24,40,.06);white-space:nowrap;opacity:0;transform:translateX(8px) scale(.94);transform-origin:100% 50%;transition:opacity .2s,transform .2s;pointer-events:none;position:relative}",
    ".cm-burbuja::after{content:'';position:absolute;right:-6px;top:50%;width:12px;height:12px;margin-top:-6px;background:#fff;transform:rotate(45deg);border-radius:2px}",
    ".cm-soporte:hover .cm-burbuja,.cm-soporte:focus-visible .cm-burbuja,.cm-soporte.dice .cm-burbuja{opacity:1;transform:none}",
    ".cm-soporte:focus-visible{outline:3px solid #2f6fed;outline-offset:4px;border-radius:999px}",
    ".cm-panel{position:fixed;right:14px;bottom:84px;z-index:61;width:340px;max-width:calc(100vw - 20px);max-height:min(540px,calc(100vh - 104px));display:none;flex-direction:column;background:linear-gradient(150deg,rgba(255,255,255,.60),rgba(238,244,255,.30) 55%,rgba(230,226,255,.28));-webkit-backdrop-filter:blur(30px) saturate(1.9) brightness(1.03);backdrop-filter:blur(30px) saturate(1.9) brightness(1.03);border-radius:28px;overflow:hidden;border:1px solid rgba(255,255,255,.65);box-shadow:0 34px 70px -22px rgba(26,42,122,.45),0 2px 10px -4px rgba(16,24,40,.12),inset 0 1.5px 0 rgba(255,255,255,.95),inset 0 -1px 0 rgba(255,255,255,.35),inset 1px 0 0 rgba(255,255,255,.45);font:14px/1.45 -apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;color:#101828}",
    ".cm-panel.abierto{display:flex;animation:cm-entra .18s ease-out}",
    ".cm-panel::before{content:'';position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:radial-gradient(120% 55% at 18% -8%,rgba(255,255,255,.65),transparent 58%),radial-gradient(70% 40% at 100% 100%,rgba(181,139,255,.16),transparent 70%)}",
    ".cm-panel>*{position:relative}",
    "@keyframes cm-entra{from{opacity:0;transform:translateY(10px) scale(.98)}to{opacity:1;transform:none}}",
    ".cm-cab{display:flex;align-items:center;justify-content:space-between;padding:14px 12px 10px 20px}",
    ".cm-cab b{font-size:15px}.cm-cab small{display:block;color:#667085;font-size:12px;font-weight:400}",
    ".cm-x{border:0;background:none;font-size:24px;line-height:1;width:36px;height:36px;border-radius:50%;cursor:pointer;color:#475467}.cm-x:hover{background:rgba(16,24,40,.07)}",
    ".cm-cuerpo{overflow-y:auto;padding:14px 16px 8px;flex:1}",
    ".cm-saludo{margin:0 0 10px;color:#344054}",
    ".cm-q{display:block;width:100%;text-align:left;border:1px solid rgba(255,255,255,.8);background:rgba(255,255,255,.42);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border-radius:16px;padding:11px 14px;margin:0 0 7px;box-shadow:0 8px 18px -14px rgba(26,42,122,.4),inset 0 1px 0 rgba(255,255,255,.8);font:inherit;font-size:13.5px;color:#101828;cursor:pointer}.cm-q:hover,.cm-q:focus-visible{border-color:#2f6fed;background:#f5f8ff;outline:none}",
    ".cm-volver{border:0;background:none;color:#2f6fed;font:inherit;font-weight:600;font-size:13px;cursor:pointer;padding:0;margin:0 0 8px}",
    ".cm-pregunta{font-weight:700;margin:0 0 8px}.cm-resp{margin:0 0 10px;color:#344054}.cm-resp a{color:#2f6fed;font-weight:600}",
    ".cm-pie{padding:10px 16px 14px;border-top:1px solid rgba(255,255,255,.6);background:rgba(255,255,255,.22)}",
    ".cm-pie p{margin:0 0 8px;font-size:12.5px;color:#667085}",
    ".cm-btn{display:flex;align-items:center;justify-content:center;gap:8px;text-decoration:none;border-radius:999px;padding:10px 14px;font-weight:700;font-size:13.5px;margin:0 0 7px}",
    ".cm-btn.wa{background:linear-gradient(180deg,#4a98ff,#2f6fed);color:#fff;box-shadow:0 12px 22px -12px rgba(47,111,237,.8)}.cm-btn.co{background:rgba(255,255,255,.65);color:#344054;border:1px solid rgba(255,255,255,.95);font-weight:600}",
    ".cm-msg{max-width:88%;margin:0 0 8px;padding:9px 12px;border-radius:16px;font-size:13.5px;line-height:1.45;white-space:pre-wrap;word-wrap:break-word;overflow-wrap:anywhere}",
    ".cm-msg.yo{margin-left:auto;background:linear-gradient(180deg,rgba(74,152,255,.93),rgba(47,111,237,.93));color:#fff;border-bottom-right-radius:6px;box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 10px 18px -12px rgba(47,111,237,.8)}",
    ".cm-msg.ia{background:rgba(255,255,255,.58);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);color:#283142;border:1px solid rgba(255,255,255,.85);border-bottom-left-radius:6px;box-shadow:0 8px 18px -14px rgba(26,42,122,.4),inset 0 1px 0 rgba(255,255,255,.85)}",
    ".cm-msg.ia a{color:#2f6fed;font-weight:600}",
    ".cm-msg.pensando{color:#667085;display:flex;align-items:center;gap:10px;padding:6px 14px 6px 8px}",
    ".cm-msg.ia{position:relative;overflow:hidden}.cm-msg .cm-mos{position:absolute;inset:0;display:grid;pointer-events:none}.cm-msg .cm-mos i{border-radius:2px;margin:1px;opacity:0}",
    ".cm-form{display:flex;gap:6px;margin:0 0 6px}",
    ".cm-form input{flex:1;min-width:0;border:1px solid rgba(255,255,255,.85);background:rgba(255,255,255,.55);box-shadow:inset 0 1px 2px rgba(16,24,40,.06);border-radius:999px;padding:10px 14px;font:inherit;font-size:13.5px;color:#101828}.cm-form input:focus{outline:2px solid #2f6fed}",
    ".cm-form button{border:0;border-radius:999px;padding:0 16px;font:inherit;font-weight:700;font-size:13.5px;color:#fff;background:linear-gradient(180deg,rgba(74,152,255,.95),rgba(47,111,237,.95));box-shadow:inset 0 1px 0 rgba(255,255,255,.45);cursor:pointer}.cm-form button:disabled,.cm-form input:disabled{opacity:.55;cursor:default}",
    ".cm-aviso-ia{margin:0 0 8px !important;font-size:11.5px !important;color:#667085}",
    ".cm-pie details{margin:0}.cm-pie summary{cursor:pointer;font-size:12.5px;color:#475467;font-weight:600;padding:2px 0}",
    "@media (max-width:760px){.cm-soporte{right:8px;bottom:8px}.cm-soporte .cm{--t:52px}.cm-burbuja{display:none}.cm-panel{right:8px;bottom:70px;max-height:calc(100vh - 86px)}}",
    "@media (prefers-reduced-motion:reduce){.cm{transition:none}.cm-soporte:hover .cm,.cm-soporte:focus-visible .cm{transform:none}}",
    // Igual que el chat de la app (1.36): Clik contesta sin globo (texto limpio) y, mientras piensa, su símbolo gira y «respira».
    ".cm-msg.ia{background:none;border:0;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;padding-left:2px;padding-right:2px;max-width:96%}",
    ".cm-msg.pensando{padding:4px 2px;gap:9px}",
    ".cm-puntos{display:inline-flex;gap:5px;padding:10px 2px}.cm-puntos i{width:7px;height:7px;border-radius:50%;background:#98a2b3;animation:cm-punto 1.1s ease-in-out infinite}.cm-puntos i:nth-child(2){animation-delay:.15s}.cm-puntos i:nth-child(3){animation-delay:.3s}",
    "@keyframes cm-punto{0%,60%,100%{transform:none;opacity:.45}30%{transform:translateY(-4px);opacity:1}}",
    ".cm-msg.pensando .cm-fase{display:flex;align-items:center;gap:9px;animation:cm-entra .2s ease-out}",
    ".cm-cab-t{display:flex;align-items:center;gap:10px}.cm-cab-t img{width:22px;height:22px;flex:none}",
    ".cm-msg.pensando img{width:20px;height:20px;flex:none;animation:cm-chispa 1.4s ease-in-out infinite}",
    "@keyframes cm-chispa{0%{transform:rotate(0) scale(1)}50%{transform:rotate(60deg) scale(.8)}100%{transform:rotate(120deg) scale(1)}}",
    "@media (prefers-reduced-motion:reduce){.cm-msg.pensando img,.cm-puntos i,.cm-msg.pensando .cm-fase{animation:none}}",
    ".cm-quien{display:flex;align-items:center;gap:8px;margin:2px 0 6px}.cm-quien img{width:18px;height:18px}.cm-quien b{font-size:13.5px;color:#101828}.cm-quien small{color:#98a2b3;font-size:12px}",
    ".cm-acc{display:flex;gap:2px;margin:2px 0 0 -7px}",
    ".cm-ib{width:34px;height:34px;border:0;background:none;border-radius:50%;display:grid;place-items:center;color:#667085;cursor:pointer;transition:background .15s,color .15s,transform .1s}.cm-ib:hover{background:rgba(16,24,40,.07);color:#101828}.cm-ib:active{transform:scale(.88)}.cm-ib svg{width:18px;height:18px}.cm-ib:focus-visible{outline:2px solid #2f6fed;outline-offset:1px}",
    ".cm-ib.abajo svg{transform:rotate(180deg)}.cm-ib[aria-pressed=true]{color:#2f6fed}.cm-ib[aria-pressed=true] .lleno{fill:currentColor}",
    ".cm-nota{font-size:12px;color:#667085;margin:2px 0 6px;min-height:16px}",
    ".cm-mal{background:rgba(255,255,255,.78);border:1px solid rgba(255,255,255,.95);border-radius:18px;padding:12px;margin:4px 0 12px;box-shadow:0 14px 30px -18px rgba(26,42,122,.45);transform-origin:top left;animation:cm-entra .2s ease-out}",
    ".cm-mal b{display:block;font-size:13.5px;margin:0 0 8px}.cm-mal .ops{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}",
    ".cm-op{height:30px;padding:0 11px;border:0;border-radius:999px;background:#fff;box-shadow:inset 0 0 0 1px rgba(16,24,40,.14);font:inherit;font-size:12.5px;color:#101828;cursor:pointer}.cm-op[aria-pressed=true]{background:#eef4ff;color:#1d4fc4;box-shadow:inset 0 0 0 1.5px #2f6fed}",
    ".cm-mal .pie{display:flex;align-items:center;gap:10px;margin-top:8px}.cm-mal .pie small{flex:1;color:#667085;font-size:11.5px;line-height:1.3}",
    ".cm-mal .pie button{border:0;border-radius:999px;height:32px;padding:0 16px;font:inherit;font-weight:700;font-size:13px;color:#fff;background:#2f6fed;cursor:pointer}.cm-mal .pie button:disabled{opacity:.4;cursor:default}",
    ".cm-busca{position:relative;margin:0 0 10px}.cm-busca svg{position:absolute;left:12px;top:50%;margin-top:-8px;width:16px;height:16px;color:#98a2b3;pointer-events:none}",
    ".cm-busca input{width:100%;box-sizing:border-box;height:40px;border:1px solid rgba(255,255,255,.9);background:rgba(255,255,255,.6);border-radius:999px;padding:0 36px 0 36px;font:inherit;font-size:13.5px;color:#101828;box-shadow:inset 0 1px 2px rgba(16,24,40,.06)}.cm-busca input:focus{outline:2px solid #2f6fed}",
    ".cm-busca .x{position:absolute;right:6px;top:50%;margin-top:-14px;width:28px;height:28px;border:0;border-radius:50%;background:none;color:#667085;font-size:18px;line-height:1;cursor:pointer}.cm-busca .x:hover{background:rgba(16,24,40,.07)}",
    ".cm-vacio{text-align:center;color:#667085;font-size:13px;padding:14px 6px}.cm-vacio b{display:block;color:#101828;margin-bottom:2px}",
    ".cm-q mark{background:#dbe7ff;color:inherit;border-radius:3px}",
  ].join("");
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  function crear(tam) {
    var m = document.createElement("span"); m.className = "cm"; m.style.setProperty("--t", tam + "px");
    return m;
  }
  // --- el chat de ayuda ---
  var panel = null, cuerpo = null, pie = null, subtitulo = null, abierto = false;
  var ia = { activo: false, revisado: false, boleto: "", verificar: false, historial: [], esperando: false };
  // Filtro contra robots (Cloudflare Turnstile): sólo cuando el servidor lo pide y sólo al hacer la primera pregunta. Casi siempre no se ve;
  // si Cloudflare duda, aparece una casilla dentro del chat para que la persona la toque.
  var TURNSTILE_SITEKEY = "0x4AAAAAAGETzxs0-cKREEXY";
  var NO_PERSONA = "No pude comprobar que eres una persona. Recarga la página o escríbenos por WhatsApp y te ayudamos.";
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }
  function parrafo(partes) {
    var p = el("p", "cm-resp");
    partes.forEach(function (t) {
      if (typeof t === "string") { p.appendChild(document.createTextNode(t)); return; }
      var a = el("a", "", t.t); a.href = t.h;
      if (/^https?:/.test(t.h)) { a.target = "_blank"; a.rel = "noopener noreferrer"; } else a.addEventListener("click", cierra);
      p.appendChild(a);
    });
    return p;
  }
  // ¿Está prendido el asistente con IA? Se pregunta una vez; si no contesta pronto, se sigue sin él.
  function revisaIA(cuando) {
    if (ia.revisado) { cuando && cuando(); return; }
    ia.revisado = true;
    var fin = function () { cuando && cuando(); };
    if (!window.fetch) { fin(); return; }
    var ctl = window.AbortController ? new AbortController() : null, t = setTimeout(function () { ctl && ctl.abort(); }, 9000);
    fetch(API + "/asistente/estado", { cache: "no-store", signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (d) {
        ia.verificar = !!d && d.verificar === true;
        ia.activo = !!d && d.activo === true && (typeof d.boleto === "string" || ia.verificar);
        ia.boleto = ia.activo && typeof d.boleto === "string" ? d.boleto : "";
      })
      .catch(function () {})
      .then(function () { clearTimeout(t); fin(); });
  }
  // El boleto del chat. Si el servidor pide comprobar que hay una persona, Cloudflare lo hace sin mostrar nada y el servidor lo confirma.
  function conseguirBoleto(cb) {
    if (ia.boleto) { cb(""); return; }
    if (!ia.verificar) { cb(NO_PERSONA); return; }
    var hecho = false, caja = null, id = null;
    var fin = function (error) {
      if (hecho) return; hecho = true; clearTimeout(t);
      try { if (id !== null && window.turnstile) window.turnstile.remove(id); } catch (e) {}
      if (caja) caja.remove();
      cb(error);
    };
    var t = setTimeout(function () { fin(NO_PERSONA); }, 90000);
    var canjear = function (ficha) {
      fetch(API + "/asistente/boleto", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ficha: ficha }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, d: d }; }); })
        .then(function (x) {
          if (x.ok && typeof x.d.boleto === "string") { ia.boleto = x.d.boleto; fin(""); }
          else fin(typeof x.d.detail === "string" ? x.d.detail : NO_PERSONA);
        })
        .catch(function () { fin("No pude conectarme. Revisa tu internet o escríbenos por WhatsApp y una persona te ayuda."); });
    };
    // retry "never": al primer error ya se cierra la caja (fin); si Turnstile reintentara solo, buscaría la caja borrada
    // y dejaba en la consola «Nothing to reset found for provided container».
    var dibuja = function () {
      try {
        caja = el("div", "cm-filtro"); caja.style.cssText = "margin:6px 0"; (cuerpo || document.body).appendChild(caja);
        id = window.turnstile.render(caja, { sitekey: TURNSTILE_SITEKEY, action: "chat", appearance: "interaction-only", language: "es", retry: "never",
          callback: canjear, "error-callback": function () { fin(NO_PERSONA); }, "expired-callback": function () { fin(NO_PERSONA); } });
      } catch (e) { fin(NO_PERSONA); }
    };
    if (window.turnstile) { dibuja(); return; }
    var s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; s.async = true;
    s.onload = dibuja; s.onerror = function () { fin(NO_PERSONA); };
    document.head.appendChild(s);
  }
  // Sólo se hacen links los de la lista; cualquier otra dirección que venga en la respuesta se muestra como texto.
  // Se revisa con el lector de direcciones del navegador (URL), no con una expresión: «https://cliks.mx:x@sitio-malo» parece
  // de cliks.mx pero lleva a «sitio-malo». Sólo https, sin usuario ni contraseña, sin puerto y con el dominio EXACTO.
  function enlazable(u) {
    u = u.replace(/[.,;:!?]+$/, "");
    var x;
    try { x = new URL(u); } catch (e) { return false; }
    if (x.protocol !== "https:" || x.username || x.password || x.port) return false;
    if (ENLACES_OK.indexOf(u) >= 0 || ENLACES_OK.some(function (e) { return u.indexOf(e + "?") === 0; })) return true;
    return DOMINIOS_OK.indexOf(x.hostname) >= 0;
  }
  function conEnlaces(p, texto) {
    var re = /https?:\/\/[^\s)\]>"']+/g, i = 0, m;
    while ((m = re.exec(texto))) {
      p.appendChild(document.createTextNode(texto.slice(i, m.index)));
      var u = m[0].replace(/[.,;:!?]+$/, ""), resto = m[0].slice(u.length);
      if (enlazable(u)) { var a = el("a", "", u.indexOf("wa.me") > 0 ? "WhatsApp" : u.indexOf("ig.me") > 0 ? "Instagram" : u.indexOf("stripe") > 0 ? "este enlace" : u.replace(/^https:\/\//, "")); a.href = u; a.target = "_blank"; a.rel = "noopener noreferrer"; p.appendChild(a); }
      else p.appendChild(document.createTextNode(m[0]));
      if (resto) p.appendChild(document.createTextNode(resto));
      i = m.index + m[0].length;
    }
    p.appendChild(document.createTextNode(texto.slice(i)));
  }

  // Al llegar una respuesta, la burbuja se «revela» con un mosaico de cuadritos (rápido; con «reducir movimiento» no se hace).
  function revela(burbuja) {
    if (window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    var cols = 12, filas = 4, colores = ["#2f6fed", "#4a98ff", "#6d5df6", "#8fb7ff", "#b9a8fb"], mos = el("div", "cm-mos"), celdas = [], hijos = [];
    mos.style.gridTemplateColumns = "repeat(" + cols + ",1fr)"; mos.style.gridTemplateRows = "repeat(" + filas + ",1fr)";
    for (var i = 0; i < cols * filas; i++) { var c = el("i"); c.style.background = colores[Math.floor(Math.random() * colores.length)]; mos.appendChild(c); celdas.push(c); }
    for (var h = 0; h < burbuja.childNodes.length; h++) hijos.push(burbuja.childNodes[h]);
    burbuja.style.color = "transparent"; for (var q = 0; q < hijos.length; q++) if (hijos[q].style) hijos[q].style.opacity = "0";
    burbuja.appendChild(mos);
    celdas.forEach(function (c) {
      var d = Math.random() * 380; c.style.transition = "opacity .16s ease " + d + "ms"; void c.offsetWidth; c.style.opacity = ".92";
      setTimeout(function () { c.style.transition = "opacity .3s ease"; c.style.opacity = "0"; }, d + 260 + Math.random() * 260);
    });
    setTimeout(function () { burbuja.style.color = ""; for (var q = 0; q < hijos.length; q++) if (hijos[q].style) hijos[q].style.opacity = ""; }, 380);
    setTimeout(function () { if (mos.parentNode) mos.parentNode.removeChild(mos); }, 1100);
  }

  var IC = {
    copiar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2.5"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>',
    listo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    mano: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><rect class="lleno" x="2" y="10" width="3.5" height="12" rx="1.25"/><path class="lleno" d="M8.25 10.6 12 2a3.13 3.13 0 0 1 3 3.88L14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H8.25Z"/></svg>',
    lupa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>'
  };
  function hora() { var d = new Date(); return d.getHours() + ":" + String(d.getMinutes()).padStart(2, "0"); }
  var hacerQuien = function () {
    var q = el("div", "cm-quien"), im = el("img"); im.src = "imagenes/simbolo-cliks.svg"; im.alt = "";
    q.appendChild(im); q.appendChild(el("b", "", "Clik")); q.appendChild(el("small", "", hora())); return q;
  };
  // 👍 / 👎 al servidor: anónimo, solo «sirvió o no» y el motivo. Si no contesta, no pasa nada.
  function calificar(util, motivo) {
    try { fetch(API + "/asistente/calificar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ util: util, motivo: motivo || "" }) }).catch(function () {}); } catch (e) {}
  }
  // Copiar, 👍 y 👎 debajo de cada respuesta. Con 👎 se abre «¿Qué salió mal?».
  function acciones(texto) {
    var caja = el("div"), fila = el("div", "cm-acc"), nota = el("p", "cm-nota"), tarjeta = null;
    nota.setAttribute("role", "status");
    function boton(icono, etiqueta, cls, cuando) {
      var b = el("button", "cm-ib" + (cls ? " " + cls : "")); b.type = "button"; b.innerHTML = icono;
      b.setAttribute("aria-label", etiqueta); b.title = etiqueta; b.addEventListener("click", function () { cuando(b); }); fila.appendChild(b); return b;
    }
    boton(IC.copiar, "Copiar", "", function (b) {
      var ok = function () { b.innerHTML = IC.listo; nota.textContent = "Copiado"; setTimeout(function () { b.innerHTML = IC.copiar; nota.textContent = ""; }, 1400); };
      try { navigator.clipboard.writeText(texto).then(ok, ok); } catch (e) { ok(); }
    });
    function votar(este, otro) { var ya = este.getAttribute("aria-pressed") === "true"; este.setAttribute("aria-pressed", String(!ya)); otro.setAttribute("aria-pressed", "false"); return !ya; }
    function cerrar() { if (tarjeta) { tarjeta.remove(); tarjeta = null; } }
    var arriba = boton(IC.mano, "Me sirvió", "", function () { cerrar(); var si = votar(arriba, abajo); if (si) calificar(true, ""); nota.textContent = si ? "Gracias, nos ayuda a mejorar." : ""; });
    var abajo = boton(IC.mano, "No me sirvió", "abajo", function () {
      nota.textContent = ""; if (!votar(abajo, arriba)) { cerrar(); return; }
      tarjeta = el("div", "cm-mal"); tarjeta.appendChild(el("b", "", "¿Qué salió mal?"));
      var ops = el("div", "ops"), elegido = "";
      [["no_entendio", "No entendió mi pregunta"], ["incorrecta", "La información está mal"], ["incompleta", "Le faltó información"], ["otra", "Otra cosa"]].forEach(function (m) {
        var o = el("button", "cm-op", m[1]); o.type = "button"; o.setAttribute("aria-pressed", "false");
        o.addEventListener("click", function () { ops.querySelectorAll(".cm-op").forEach(function (x) { x.setAttribute("aria-pressed", String(x === o)); }); elegido = m[0]; enviarB.disabled = false; });
        ops.appendChild(o);
      });
      tarjeta.appendChild(ops);
      var pieT = el("div", "pie"); pieT.appendChild(el("small", "", "Solo se guarda el motivo, sin tu pregunta ni tus datos."));
      var enviarB = el("button", "", "Enviar"); enviarB.type = "button"; enviarB.disabled = true; pieT.appendChild(enviarB); tarjeta.appendChild(pieT);
      enviarB.addEventListener("click", function () { calificar(false, elegido); cerrar(); nota.textContent = "Gracias. Con esto mejoramos la respuesta."; });
      caja.insertBefore(tarjeta, nota.nextSibling); ops.querySelector(".cm-op").focus();
    });
    caja.appendChild(fila); caja.appendChild(nota); return caja;
  }
  function sinAcentos(t) { return t.normalize ? t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase() : t.toLowerCase(); }
  function mensaje(quien, texto, sinAcciones) {
    var d = el("div", "cm-msg " + quien); if (quien === "ia") conEnlaces(d, texto); else d.textContent = texto;
    if (quien === "ia") cuerpo.appendChild(hacerQuien());
    cuerpo.appendChild(d); if (quien === "ia" && !sinAcciones) cuerpo.appendChild(acciones(texto)); cuerpo.scrollTop = cuerpo.scrollHeight; return d;
  }
  function botonPersona() {
    var ig = el("a", "cm-btn wa", "Escribirnos por Instagram"); ig.href = INSTAGRAM; ig.target = "_blank"; ig.rel = "noopener noreferrer"; cuerpo.appendChild(ig);
    var wa = el("a", "cm-btn co", "o por WhatsApp"); wa.href = WHATSAPP; wa.target = "_blank"; wa.rel = "noopener noreferrer"; cuerpo.appendChild(wa); cuerpo.scrollTop = cuerpo.scrollHeight;
  }
  function conversacion() {
    cuerpo.textContent = "";
    var v = el("button", "cm-volver", "← Otras preguntas"); v.type = "button"; v.addEventListener("click", lista); cuerpo.appendChild(v);
  }
  function enviar(texto, campo, boton) {
    texto = texto.replace(/\s+/g, " ").trim(); if (!texto || ia.esperando) return;
    if (!ia.historial.length) conversacion();
    ia.historial.push({ rol: "usuario", texto: texto.slice(0, 600) }); mensaje("yo", texto);
    ia.esperando = true; campo.value = ""; campo.disabled = boton.disabled = true;
    var pens = el("div", "cm-msg ia pensando"); pens.setAttribute("role", "status"); pens.setAttribute("aria-label", "Clik está escribiendo");
    var puntos = el("span", "cm-puntos"); puntos.setAttribute("aria-hidden", "true"); puntos.innerHTML = "<i></i><i></i><i></i>"; pens.appendChild(puntos); cuerpo.appendChild(pens); cuerpo.scrollTop = cuerpo.scrollHeight;
    var fase = setTimeout(function () {                                  // si tarda, se dice qué está haciendo
      if (!pens.parentNode) return; var f = el("span", "cm-fase"), chispa = el("img"); chispa.src = "imagenes/simbolo-cliks.svg"; chispa.alt = "";
      f.appendChild(chispa); f.appendChild(el("span", "", "Buscando en la ayuda de Cliks…")); pens.replaceChild(f, puntos);
    }, 1000);
    var listo = function (txt, persona, guardar) {
      clearTimeout(fase); pens.remove(); ia.esperando = false; campo.disabled = boton.disabled = false; revela(mensaje("ia", txt, !guardar)); if (persona) botonPersona();
      if (guardar) ia.historial.push({ rol: "asistente", texto: txt.slice(0, 600) });      // los avisos de error no cuentan como parte de la plática
      campo.focus();
    };
    var pregunta = function (reintento) {
      var ctl = window.AbortController ? new AbortController() : null, t = setTimeout(function () { ctl && ctl.abort(); }, 40000);
      fetch(API + "/asistente/preguntar", { method: "POST", headers: { "Content-Type": "application/json" }, signal: ctl ? ctl.signal : undefined, body: JSON.stringify({ boleto: ia.boleto, mensajes: ia.historial.slice(-8) }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, estado: r.status, d: d }; }); })
        .then(function (x) {
          clearTimeout(t);
          if (x.ok && typeof x.d.respuesta === "string") { listo(x.d.respuesta, x.d.necesita_persona === true, true); return; }
          if (x.estado === 401 && !reintento) {                      // el boleto venció (la visita fue larga): se pide otro y se repite UNA vez
            ia.revisado = false; ia.activo = false; ia.boleto = "";
            revisaIA(function () { if (ia.activo) conseguirBoleto(function (error) { if (error) listo(error, true, false); else pregunta(true); }); else { pintaPie(); listo("Ahora mismo no puedo contestar. Escríbenos por Instagram o WhatsApp y una persona te ayuda.", true, false); } });
            return;
          }
          if (x.estado === 404) { ia.activo = false; pintaPie(); }
          var detalle = typeof x.d.detail === "string" ? x.d.detail : "Ahora mismo no puedo contestar. Escríbenos por Instagram o WhatsApp y una persona te ayuda.";
          listo(detalle, true, false);
        })
        .catch(function () { clearTimeout(t); listo("No pude conectarme. Revisa tu internet o escríbenos por WhatsApp y una persona te ayuda.", true, false); });
    };
    conseguirBoleto(function (error) { if (error) listo(error, true, false); else pregunta(false); });
  }
  function pintaPie() {
    if (!pie) return;
    pie.textContent = "";
    if (subtitulo) subtitulo.textContent = ia.activo ? "Asistente con IA · puede equivocarse" : "Respuestas al momento";
    if (ia.activo) {
      var f = el("form", "cm-form"), campo = el("input"); campo.type = "text"; campo.maxLength = 600; campo.placeholder = "Escribe tu duda…"; campo.setAttribute("aria-label", "Escribe tu duda");
      campo.autocomplete = "off"; var b = el("button"); b.type = "submit"; b.setAttribute("aria-label", "Enviar"); b.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'; f.appendChild(campo); f.appendChild(b);
      f.addEventListener("submit", function (e) { e.preventDefault(); enviar(campo.value, campo, b); });
      pie.appendChild(f);
      pie.appendChild(el("p", "cm-aviso-ia", "Es una IA y puede equivocarse: revisa lo importante. No escribas contraseñas, tarjetas ni datos de tu e.firma."));
      var d = el("details"); d.appendChild(el("summary", "", "¿Prefieres hablar con una persona?")); d.appendChild(contactos()); pie.appendChild(d);
    } else {
      pie.appendChild(el("p", "", "¿No encontraste lo que buscabas?")); pie.appendChild(contactos());
    }
  }
  function contactos() {
    var c = el("div"), ig = el("a", "cm-btn wa", "Escribirnos por Instagram"); ig.href = INSTAGRAM; ig.target = "_blank"; ig.rel = "noopener noreferrer";
    var wa = el("a", "cm-btn co", "Escribirnos por WhatsApp"); wa.href = WHATSAPP; wa.target = "_blank"; wa.rel = "noopener noreferrer";
    var co = el("a", "cm-btn co", "Escribirnos un correo"); co.href = CORREO; c.appendChild(ig); c.appendChild(wa); c.appendChild(co); return c;
  }
  // «¡Buenas tardes! ¿Cómo estás? Hoy es sábado 3 de octubre.» según la hora y la fecha de quien visita (se arma aquí, sin mandar nada a nadie).
  function saludoDeHoy() {
    var ahora = new Date(), h = ahora.getHours();
    var momento = h < 12 ? "Buenos días" : (h < 20 ? "Buenas tardes" : "Buenas noches");
    var fecha = "";
    try { fecha = ahora.toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" }); } catch (e) { fecha = ""; }
    return "¡" + momento + "! ¿Cómo estás?" + (fecha ? " Hoy es " + fecha + "." : "");
  }

  function lista() {
    cuerpo.textContent = ""; ia.historial = []; ia.esperando = false;
    cuerpo.appendChild(el("p", "cm-saludo", ia.activo ? saludoDeHoy() + " Soy el asistente con IA de Cliks. ¿En qué te ayudo? Escribe tu duda abajo o elige una de estas:" : "¡Hola! ¿Qué quieres saber de Cliks?"));
    var busca = el("div", "cm-busca"); busca.innerHTML = IC.lupa;
    var q = el("input"); q.type = "search"; q.placeholder = "Busca tu duda: factura, Windows, cancelar…"; q.setAttribute("aria-label", "Buscar entre las dudas"); q.autocomplete = "off";
    var x = el("button", "x", "×"); x.type = "button"; x.setAttribute("aria-label", "Borrar búsqueda"); x.hidden = true;
    busca.appendChild(q); busca.appendChild(x); cuerpo.appendChild(busca);
    var botones = [], vacio = el("div", "cm-vacio"); vacio.innerHTML = "<b>No encontré esa duda</b>Prueba con otra palabra o escríbenos abajo."; vacio.hidden = true;
    FAQ.forEach(function (f, i) {
      var b = el("button", "cm-q", f.p); b.type = "button"; b.addEventListener("click", function () { respuesta(i); }); cuerpo.appendChild(b);
      botones.push({ b: b, p: f.p, t: sinAcentos(f.p + " " + JSON.stringify(f.r)) });
    });
    cuerpo.appendChild(vacio);
    function filtra() {
      var t = sinAcentos(q.value.trim()), n = 0; x.hidden = !q.value;
      botones.forEach(function (o) {
        var si = !t || t.split(/\s+/).every(function (w) { return o.t.indexOf(w) >= 0; }); o.b.hidden = !si; if (si) n++;
        o.b.textContent = o.p;
        if (si && t) { var k = sinAcentos(o.p).indexOf(t); if (k >= 0) { o.b.textContent = ""; o.b.appendChild(document.createTextNode(o.p.slice(0, k))); o.b.appendChild(el("mark", "", o.p.slice(k, k + t.length))); o.b.appendChild(document.createTextNode(o.p.slice(k + t.length))); } }
      });
      vacio.hidden = n > 0;
    }
    q.addEventListener("input", filtra);
    q.addEventListener("keydown", function (e) { if (e.key === "Escape" && q.value) { e.stopPropagation(); q.value = ""; filtra(); } if (e.key === "Enter") { var pr = botones.filter(function (o) { return !o.b.hidden; })[0]; if (pr) pr.b.click(); } });
    x.addEventListener("click", function () { q.value = ""; filtra(); q.focus(); });
  }
  function respuesta(i) {
    var f = FAQ[i]; cuerpo.textContent = "";
    var v = el("button", "cm-volver", "← Otras preguntas"); v.type = "button"; v.addEventListener("click", lista); cuerpo.appendChild(v);
    cuerpo.appendChild(el("p", "cm-pregunta", f.p));
    cuerpo.appendChild(hacerQuien());
    f.r.forEach(function (par) { cuerpo.appendChild(parrafo(par)); });
    cuerpo.appendChild(acciones(f.r.map(function (par) { return par.map(function (t) { return typeof t === "string" ? t : t.t; }).join(""); }).join("\n")));
    cuerpo.scrollTop = 0;
  }
  function construye() {
    panel = el("div", "cm-panel"); panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Ayuda de Cliks");
    var cab = el("div", "cm-cab"), cabT = el("div", "cm-cab-t"), sim = el("img"), t = el("div"); sim.src = "imagenes/simbolo-cliks.svg"; sim.alt = ""; cabT.appendChild(sim); cabT.appendChild(t); t.appendChild(el("b", "", "Ayuda de Cliks")); subtitulo = el("small", "", "Respuestas al momento"); t.appendChild(subtitulo);
    var x = el("button", "cm-x", "×"); x.type = "button"; x.setAttribute("aria-label", "Cerrar"); x.addEventListener("click", cierra);
    cab.appendChild(cabT); cab.appendChild(x); panel.appendChild(cab);
    cuerpo = el("div", "cm-cuerpo"); panel.appendChild(cuerpo);
    pie = el("div", "cm-pie"); panel.appendChild(pie); pintaPie();
    document.body.appendChild(panel); lista();
  }
  function abre() {
    if (!panel) construye(); else if (!ia.esperando) lista();
    panel.classList.add("abierto"); abierto = true;
    revisaIA(function () { if (ia.activo && panel) { pintaPie(); if (!ia.historial.length && !ia.esperando) lista(); } });
  }
  function cierra() { if (panel) panel.classList.remove("abierto"); abierto = false; }
  window.cliksAyuda = { abrir: abre, cerrar: cierra };
  addEventListener("keydown", function (e) { if (e.key === "Escape" && abierto) cierra(); });

  function inicia() {
    document.querySelectorAll(".cliks-mascota").forEach(function (h) {
      h.appendChild(crear(parseInt(h.getAttribute("data-tam") || "64", 10)));
    });
    // Botón de soporte
    // Sigue siendo un enlace a WhatsApp por si el script falla; con el script, abre el chat de ayuda.
    var a = document.createElement("a"); a.className = "cm-soporte"; a.href = WHATSAPP; a.target = "_blank"; a.rel = "noopener noreferrer";
    a.setAttribute("aria-label", "Abrir el chat de ayuda");
    a.addEventListener("click", function (e) { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); a.classList.remove("dice"); if (abierto) cierra(); else abre(); });
    var b = document.createElement("span"); b.className = "cm-burbuja"; b.textContent = "¿Dudas? Pregúntame"; a.appendChild(b);
    a.appendChild(crear(58)); document.body.appendChild(a);
    // se asoma con su globito una sola vez por visita
    try {
      if (!quieto && innerWidth > 760 && !sessionStorage.getItem("cm-dijo")) {          // en el celular no, para no tapar el botón
        setTimeout(function () { a.classList.add("dice"); sessionStorage.setItem("cm-dijo", "1"); setTimeout(function () { a.classList.remove("dice"); }, 5500); }, 7000);
      }
    } catch (e) {}
    setTimeout(function () { revisaIA(); }, 2500);          // así, al abrir el chat ya se sabe (y el servidor ya despertó)
    // Cualquier botón con data-abrir-ayuda abre el mismo chat (por ejemplo, el del pie de la página).
    document.addEventListener("click", function (e) { var t = e.target.closest && e.target.closest("[data-abrir-ayuda]"); if (t) { e.preventDefault(); abre(); } });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", inicia); else inicia();
})();
