// Inventario (T-05): buscador, filtro por ubicación y entrada manual con «+» (RN-21).
(function () {
  "use strict";
  var E = App.estado, esc = U.esc;
  var filtro = { texto: "", ubicacion: "" };
  var raiz;

  function nombreUbicacion(id) {
    var u = E.ubicaciones.find(function (x) { return x.id === id; });
    return u ? u.nombre : "";
  }

  function detalle(p) {
    var s = U.stock(p);
    if (s.paquetes && s.unidades) return s.paquetes + (s.paquetes === 1 ? " paquete" : " paquetes") + " · " + U.cantidad(p, s.unidades) + " unid.";
    if (s.fresco && s.congelado) return U.cantidad(p, s.fresco) + " fresco · " + U.cantidad(p, s.congelado) + " congelado";
    return nombreUbicacion(p.ubicacion_id) + (s.congelado ? " · congelado" : "");
  }

  function pintar() {
    var txt = filtro.texto.toLowerCase();
    var lista = E.productos.filter(function (p) {
      return (!filtro.ubicacion || String(p.ubicacion_id) === filtro.ubicacion) &&
             (!txt || p.nombre.toLowerCase().indexOf(txt) >= 0 || p.id.toLowerCase() === txt);
    });
    var html = lista.map(function (p) {
      var s = U.stock(p);
      var clase = U.caducaPronto(p) ? "rojo" : U.enMinimo(p) ? "naranja" : "";
      return '<li class="fila ' + clase + '">' +
        '<button class="fila-principal" data-ficha="' + esc(p.id) + '">' +
          '<span class="fila-nombre">' + esc(p.nombre) + '</span>' +
          '<span class="fila-detalle">' + esc(detalle(p)) + '</span>' +
        '</button>' +
        '<span class="fila-cantidad">' + U.cantidad(p, s.total) + '</span>' +
        '<button class="boton-mas" data-entrada="' + esc(p.id) + '" aria-label="Añadir ' + esc(p.nombre) + '">+</button>' +
      '</li>';
    }).join("");
    raiz.querySelector(".filas").innerHTML = html ||
      '<li class="vacio">' + (E.productos.length ? "Nada coincide con la búsqueda." : "Aún no hay productos. Pulsa «Nuevo producto» o importa la plantilla desde Ajustes.") + '</li>';
  }

  // Acceso a la cuadrícula de fruta y verdura (en el Mac se llega por aquí, sin escáner).
  function pintarAccesos() {
    var cats = E.categorias.filter(function (c) { return c.qr_id; });
    var el = raiz.querySelector("#accesos");
    el.innerHTML = cats.map(function (c) { return '<button class="boton-secundario" data-cat="' + c.id + '">' + esc(c.nombre) + '</button>'; }).join("");
    el.querySelectorAll("[data-cat]").forEach(function (b) {
      b.addEventListener("click", function () { App.cuadricula.abrir(cats.find(function (c) { return c.id === Number(b.dataset.cat); })); });
    });
  }

  function pintarFiltros() {
    var sel = raiz.querySelector("#filtroUbicacion");
    sel.innerHTML = '<option value="">Todas</option>' + E.ubicaciones.map(function (u) {
      return '<option value="' + u.id + '">' + esc(u.nombre) + '</option>';
    }).join("");
    sel.value = filtro.ubicacion;
  }

  // Hoja de entrada manual: cantidad, Nevera/Congelado, caducidad opcional y raciones en la carne.
  function entradaManual(id) {
    var p = E.productos.find(function (x) { return x.id === id; });
    var esCarne = App.esCarne(p);
    var congeladoPorDefecto = /congel/i.test(nombreUbicacion(p.ubicacion_id));
    // Fruta y verdura: por unidades o por paquetes (D-38). Un paquete suma sus unidades.
    var porPaquete = App.esRaciones(p);
    U.abrirHoja(
      '<h2>Añadir · ' + esc(p.nombre) + '</h2>' +
      (porPaquete ? '<div class="segmentos" id="forma"><button type="button" data-forma="unidad" class="activo">Unidades</button>' +
        '<button type="button" data-forma="paquete">Paquetes</button></div>' : "") +
      '<label class="campo">Cantidad' + (p.admite_cuartos ? " (en cuartos: 4 = una entera)" : "") + U.contador(p.admite_cuartos ? 4 : 1) + '</label>' +
      '<div class="segmentos" role="radiogroup">' +
        '<button type="button" data-zona="fresco" class="' + (congeladoPorDefecto ? "" : "activo") + '">Nevera / despensa</button>' +
        '<button type="button" data-zona="congelado" class="' + (congeladoPorDefecto ? "activo" : "") + '">Congelado</button>' +
      '</div>' +
      (esCarne ? '<label class="campo">Raciones por paquete' + U.contador(2) + '</label>' : "") +
      '<label class="campo campo-caducidad">Caducidad (opcional)<input type="date" id="cad"></label>' +
      '<div class="botones"><button type="button" class="boton-secundario" data-cerrar>Cancelar</button>' +
      '<button type="button" class="boton-principal" id="btnAnadir">Añadir</button></div>',
      function (h) {
        U.activarContadores(h);
        var zona = congeladoPorDefecto ? "congelado" : "fresco";
        var formato = "unidad";
        h.querySelectorAll("[data-forma]").forEach(function (b) {
          b.addEventListener("click", function () {
            formato = b.dataset.forma;
            h.querySelectorAll("[data-forma]").forEach(function (x) { x.classList.toggle("activo", x === b); });
          });
        });
        function verCad() { h.querySelector(".campo-caducidad").hidden = zona !== "fresco"; }
        verCad();
        h.querySelectorAll("[data-zona]").forEach(function (b) {
          b.addEventListener("click", function () {
            zona = b.dataset.zona;
            h.querySelectorAll("[data-zona]").forEach(function (x) { x.classList.toggle("activo", x === b); });
            verCad();
          });
        });
        h.querySelector("#btnAnadir").addEventListener("click", function () {
          var contadores = h.querySelectorAll(".contador output");
          var n = Number(contadores[0].textContent);
          this.disabled = true;
          Datos.registrar({
            producto: id, tipo: "compra", cantidad: n, zona: zona,
            caducidad: zona === "fresco" ? h.querySelector("#cad").value : null,
            raciones: esCarne ? Number(contadores[1].textContent) : null,
            origen: "inventario", formato: porPaquete ? formato : null
          }).then(function (r) {
            U.cerrarHoja();
            U.aviso("+" + U.cantidad(p, n) + (porPaquete && formato === "paquete" ? (n === 1 ? " paquete" : " paquetes") : "") + " · " + p.nombre);
            App.recargar();
          }).catch(function (e) { U.aviso(U.mensajeError(e)); this.disabled = false; }.bind(this));
        });
      });
  }

  App.pantallas.inventario = {
    montar: function (el) {
      raiz = el;
      el.innerHTML =
        '<header class="cabecera"><h1>Inventario</h1><button class="boton-texto" id="btnNuevo">Nuevo producto</button></header>' +
        '<div class="filtros"><input type="search" id="buscar" placeholder="Buscar" autocomplete="off">' +
        '<select id="filtroUbicacion" aria-label="Ubicación"></select></div>' +
        '<div class="accesos-cuadricula" id="accesos"></div>' +
        '<ul class="filas"></ul>';
      el.querySelector("#buscar").addEventListener("input", function () { filtro.texto = this.value; pintar(); });
      el.querySelector("#filtroUbicacion").addEventListener("change", function () { filtro.ubicacion = this.value; pintar(); });
      el.querySelector("#btnNuevo").addEventListener("click", function () { App.pantallas.ficha.editar(null); });
      el.querySelector(".filas").addEventListener("click", function (ev) {
        var b = ev.target.closest("button");
        if (!b) return;
        if (b.dataset.entrada) entradaManual(b.dataset.entrada);
        if (b.dataset.ficha) App.pantallas.ficha.abrir(b.dataset.ficha);
      });
    },
    pintar: function () { if (raiz) { pintarFiltros(); pintarAccesos(); pintar(); } }
  };
})();
