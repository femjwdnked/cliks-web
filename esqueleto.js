(function () {
  const menosMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const btnCliks = document.getElementById("btn-cliks");
  const menuCliks = document.getElementById("menu-cliks");
  const asterisco = document.getElementById("asterisco");
  const btnPorque = document.getElementById("btn-porque");
  const panelPorque = document.getElementById("panel-porque");
  const itemPorque = document.getElementById("item-porque");
  const btnProductos = document.getElementById("btn-productos");
  const panelProductos = document.getElementById("panel-productos");
  const itemProductos = document.getElementById("item-productos");
  const btnMenu = document.getElementById("btn-menu");
  const nav = document.getElementById("nav");

  function cerrarTodo(excepto) {
    if (excepto !== "cliks") {
      menuCliks.hidden = true;
      btnCliks.setAttribute("aria-expanded", "false");
    }
    if (excepto !== "porque") {
      panelPorque.hidden = true;
      btnPorque.setAttribute("aria-expanded", "false");
      itemPorque.classList.remove("abierto");
    }
    if (excepto !== "productos") {
      panelProductos.hidden = true;
      btnProductos.setAttribute("aria-expanded", "false");
      itemProductos.classList.remove("abierto");
    }
  }

  function girar() {
    if (menosMovimiento) return;
    asterisco.classList.remove("gira");
    void asterisco.offsetWidth;
    asterisco.classList.add("gira");
  }

  btnCliks.addEventListener("click", function () {
    const abrir = menuCliks.hidden;
    cerrarTodo("cliks");
    menuCliks.hidden = !abrir;
    btnCliks.setAttribute("aria-expanded", abrir ? "true" : "false");
    girar();
  });

  function abrirPanel(item, boton, panel, nombre) {
    cerrarTodo(nombre);
    panel.hidden = false;
    boton.setAttribute("aria-expanded", "true");
    item.classList.add("abierto");
  }

  function cerrarPanel(item, boton, panel) {
    panel.hidden = true;
    boton.setAttribute("aria-expanded", "false");
    item.classList.remove("abierto");
  }

  itemPorque.addEventListener("mouseenter", function () {
    if (window.matchMedia("(hover: hover)").matches) abrirPanel(itemPorque, btnPorque, panelPorque, "porque");
  });
  itemPorque.addEventListener("mouseleave", function () {
    if (window.matchMedia("(hover: hover)").matches) cerrarPanel(itemPorque, btnPorque, panelPorque);
  });
  btnPorque.addEventListener("click", function () {
    const conHover = window.matchMedia("(hover: hover)").matches;
    if (panelPorque.hidden) abrirPanel(itemPorque, btnPorque, panelPorque, "porque");
    else if (!conHover) cerrarPanel(itemPorque, btnPorque, panelPorque);
  });

  itemProductos.addEventListener("mouseenter", function () {
    if (window.matchMedia("(hover: hover)").matches) abrirPanel(itemProductos, btnProductos, panelProductos, "productos");
  });
  itemProductos.addEventListener("mouseleave", function () {
    if (window.matchMedia("(hover: hover)").matches) cerrarPanel(itemProductos, btnProductos, panelProductos);
  });
  btnProductos.addEventListener("click", function () {
    const conHover = window.matchMedia("(hover: hover)").matches;
    if (panelProductos.hidden) abrirPanel(itemProductos, btnProductos, panelProductos, "productos");
    else if (!conHover) cerrarPanel(itemProductos, btnProductos, panelProductos);
  });

  btnMenu.addEventListener("click", function () {
    const abrir = !nav.classList.contains("abierto");
    nav.classList.toggle("abierto", abrir);
    btnMenu.setAttribute("aria-expanded", abrir ? "true" : "false");
  });
  nav.querySelectorAll("a").forEach(function (enlace) {
    enlace.addEventListener("click", function () {
      nav.classList.remove("abierto");
      btnMenu.setAttribute("aria-expanded", "false");
      cerrarTodo();
    });
  });

  document.addEventListener("click", function (ev) {
    if (!ev.target.closest(".marca-caja") && !ev.target.closest(".nav-item") && !ev.target.closest(".btn-menu") && !ev.target.closest("#nav")) {
      cerrarTodo();
    }
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") {
      cerrarTodo();
      nav.classList.remove("abierto");
      btnMenu.setAttribute("aria-expanded", "false");
    }
  });

  const tabSat = document.getElementById("tab-sat");
  const tabImss = document.getElementById("tab-imss");
  const panelSat = document.getElementById("panel-sat");
  const panelImss = document.getElementById("panel-imss");
  function mostrarTab(cual) {
    const sat = cual === "sat";
    tabSat.setAttribute("aria-selected", sat ? "true" : "false");
    tabImss.setAttribute("aria-selected", sat ? "false" : "true");
    panelSat.hidden = !sat;
    panelImss.hidden = sat;
  }
  tabSat.addEventListener("click", function () { mostrarTab("sat"); });
  tabImss.addEventListener("click", function () { mostrarTab("imss"); });

  const fila = document.getElementById("fila-demo");
  const est = document.getElementById("est-demo");
  const opinion = document.getElementById("demo-opinion");
  const pasos = document.querySelectorAll(".demo-pasos span");
  let paso = 1;
  function pintarPaso(n) {
    paso = n;
    pasos.forEach(function (el) { el.classList.toggle("on", el.getAttribute("data-paso") === String(n)); });
    if (n === 1) {
      fila.classList.remove("alerta");
      est.textContent = "Positiva";
      est.className = "est ok";
      opinion.hidden = true;
    } else if (n === 2) {
      fila.classList.add("alerta");
      est.textContent = "Negativa";
      est.className = "est mal";
      opinion.hidden = true;
    } else {
      fila.classList.add("alerta");
      est.textContent = "Negativa";
      est.className = "est mal";
      opinion.hidden = false;
    }
  }
  pintarPaso(menosMovimiento ? 3 : 1);
  if (!menosMovimiento) {
    setInterval(function () {
      if (panelSat.hidden) return;
      pintarPaso(paso === 3 ? 1 : paso + 1);
    }, 2200);
  }

  const tabTi = document.getElementById("tab-ti");
  const tabDespacho = document.getElementById("tab-despacho");
  const bloqueTi = document.getElementById("bloque-ti");
  const bloqueDespacho = document.getElementById("bloque-despacho");
  tabTi.addEventListener("click", function () {
    tabTi.setAttribute("aria-selected", "true");
    tabDespacho.setAttribute("aria-selected", "false");
    bloqueTi.hidden = false;
    bloqueDespacho.hidden = true;
  });
  tabDespacho.addEventListener("click", function () {
    tabTi.setAttribute("aria-selected", "false");
    tabDespacho.setAttribute("aria-selected", "true");
    bloqueTi.hidden = true;
    bloqueDespacho.hidden = false;
  });

  const alta = document.getElementById("alta");
  const altaPlan = document.getElementById("alta-plan");
  const nombres = { prueba: "Prueba · $0 · 7 días con todo incluido", mensual: "Mensual · $99", anual: "Anual · $899" };
  document.querySelectorAll(".elegir").forEach(function (btn) {
    btn.addEventListener("click", function () {
      alta.hidden = false;
      altaPlan.textContent = nombres[btn.getAttribute("data-plan")] || "";
      document.getElementById("correo").focus();
      alta.scrollIntoView({ behavior: menosMovimiento ? "auto" : "smooth", block: "center" });
    });
  });
  alta.addEventListener("submit", function (ev) {
    ev.preventDefault();
    window.location.href = "index.html#seccion-precio";
  });
})();
