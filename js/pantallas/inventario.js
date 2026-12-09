// Inventario (T-05): solo los productos con stock (D-42), buscador, filtro por ubicación
// y un único «+» arriba para registrar entradas manuales (RN-21).
(function () {
  "use strict";
  var E = App.estado, esc = U.esc;
  var filtro = { texto: "", ubicacion: "", sinStock: false };
  var raiz;

  function nombreUbicacion(id) {
    var u = E.ubicaciones.find(function (x) { return x.id === id; });
    return u ? u.nombre : "";
  }

  function detalle(p) {
    var s = U.stock(p);
    if (s.paquetes && s.unidades) return s.paquetes + (s.paquetes === 1 ? " paquete" : " paquetes") + " · " + U.cantidad(p, s.unidades) + " unid.";
    if (s.fresco && s.congelado) return U.cantidad(p, s.fresco) + " fresco · " + U.cantidad(p, s.congelado) + " congelado";
    return s.congelado ? "congelado" : "";
  }

  function pintar() {
    var txt = filtro.texto.toLowerCase();
    var lista = E.productos.filter(function (p) {
      if (!filtro.sinStock && U.stock(p).total === 0) return false;
      return (!filtro.ubicacion || String(p.ubicacion_id) === filtro.ubicacion) &&
             (!txt || p.nombre.toLowerCase().indexOf(txt) >= 0 || p.id.toLowerCase() === txt);
    });
    // Agrupado por categoría, en el orden de Ajustes, y por nombre dentro de cada una.
    var grupos = E.categorias.map(function (c) { return { id: c.id, nombre: c.nombre }; });
    grupos.push({ id: null, nombre: "Sin categoría" });
    var html = grupos.map(function (g) {
      var de = lista.filter(function (p) { return (p.categoria_id || null) === g.id || (g.id === null && !App.categoria(p)); })
        .sort(function (a, b) { return a.nombre.localeCompare(b.nombre); });
      if (!de.length) return "";
      return '<li class="tienda">' + esc(g.nombre) + ' <span>' + de.length + '</span></li>' + de.map(fila).join("");
    }).join("");
    raiz.querySelector(".filas").innerHTML = html ||
      '<li class="vacio">' + (filtro.texto || filtro.ubicacion ? "Nada coincide con la búsqueda." : "No hay nada en stock. Pulsa «+» para registrar una entrada.") + '</li>';
    var sin = E.productos.filter(function (p) { return U.stock(p).total === 0; }).length;
    var t = raiz.querySelector("#verSinStock");
    t.hidden = !sin;
    t.textContent = filtro.sinStock ? "Ocultar productos sin stock" : "Ver productos sin stock (" + sin + ")";
  }

  var abiertos = {};   // productos con el desplegable de marcas abierto

  function fila(p) {
      var s = U.stock(p), ms = U.marcas(p), abierto = ms.length && abiertos[p.id];
      var clase = U.caducaPronto(p) ? "rojo" : U.enMinimo(p) ? "naranja" : "";
      return '<li class="fila ' + clase + '">' +
        '<button class="fila-principal" data-ficha="' + esc(p.id) + '">' +
          '<span class="fila-nombre">' + esc(p.nombre) + '</span>' +
          (detalle(p) ? '<span class="fila-detalle">' + esc(detalle(p)) + '</span>' : '') +
        '</button>' +
        (ms.length ? '<button class="flecha' + (abierto ? ' abierta' : '') + '" data-marcas="' + esc(p.id) + '" aria-label="Ver marcas"></button>' : '') +
        '<span class="fila-cantidad">' + U.cantidad(p, s.total) + '</span>' +
        (abierto ? '<ul class="marcas">' + ms.map(function (m) {
          return '<li><span>' + esc(m.marca) + '</span><span>' + esc(m.texto) + '</span></li>';
        }).join("") + '</ul>' : '') +
      '</li>';
  }

  App.entradaManual = entradaManual;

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

  // Hoja de entrada manual: cantidad, Nevera/Congelado, caducidad opcional y raciones o cuñas en carne y queso.
  function entradaManual(id, alTerminar) {
    var p = E.productos.find(function (x) { return x.id === id; });
    var esEnvase = App.esEnvase(p), cat = App.categoria(p);
    var previo = (p.existencias || []).map(function (x) { return x.raciones_por_paquete; }).filter(Boolean)[0] || 2;
    var congeladoPorDefecto = /congel/i.test(nombreUbicacion(p.ubicacion_id));
    // Fruta y verdura (D-44): como diga su ficha; si admite las dos formas, se elige. El paquete pide su peso.
    var fv = App.esRaciones(p), formas = fv ? App.formas(p) : null;
    var porPaquete = formas === "ambos";
    U.abrirHoja(
      '<h2>Añadir · ' + esc(p.nombre) + '</h2>' +
      (porPaquete ? '<div class="segmentos" id="forma"><button type="button" data-forma="unidad" class="activo">Unidades</button>' +
        '<button type="button" data-forma="paquete">Paquetes</button></div>' : "") +
      '<label class="campo">Cantidad' + (p.admite_cuartos ? " (en cuartos: 4 = una entera)" : "") + U.contador(p.admite_cuartos ? 4 : 1) + '</label>' +
      '<div class="segmentos" role="radiogroup">' +
        '<button type="button" data-zona="fresco" class="' + (congeladoPorDefecto ? "" : "activo") + '">Nevera / despensa</button>' +
        '<button type="button" data-zona="congelado" class="' + (congeladoPorDefecto ? "activo" : "") + '">Congelado</button>' +
      '</div>' +
      (esEnvase ? '<label class="campo">' + (cat.objetivo_unidad === "cuñas" ? "Cuñas" : "Raciones") + ' por ' + (App.formatoEnvase(p) === "paquete" ? "paquete" : "unidad") + U.contador(previo) + '</label>' : "") +
      (fv ? '<label class="campo" id="campoPeso">Peso del paquete (gramos)<input id="pesoEntrada" type="number" inputmode="numeric" min="1" value="' + (App.pesoHabitual(p) || "") + '"></label>' : "") +
      '<label class="campo campo-caducidad">Caducidad (opcional)<input type="date" id="cad"></label>' +
      '<div id="campoMarca" hidden><p class="etiqueta-campo">Marca</p><div class="segmentos vertical" id="marcas"></div></div>' +
      '<div class="botones"><button type="button" class="boton-secundario" data-cerrar>Cancelar</button>' +
      '<button type="button" class="boton-principal" id="btnAnadir">Añadir</button></div>',
      function (h) {
        // Marca (D-45): si el producto ya tiene códigos de barras, se elige a cuál se vincula la entrada.
        var codigo = null;
        Datos.codigosDeProducto(id).then(function (cods) {
          if (!cods.length) return;
          var vistos = {}, opciones = cods.filter(function (c) {
            var m = (c.marca || "").trim() || c.codigo;
            if (vistos[m]) return false; vistos[m] = 1; return true;
          });
          h.querySelector("#campoMarca").hidden = false;
          h.querySelector("#marcas").innerHTML = opciones.map(function (c) {
            return '<button type="button" data-codigo="' + esc(c.codigo) + '">' + esc((c.marca || "").trim() || "Código " + c.codigo) + '</button>';
          }).join("") + '<button type="button" data-codigo="" class="activo">Sin marca</button>' +
            '<button type="button" data-nueva="1">Marca nueva (escanear)</button>';
          h.querySelectorAll("[data-codigo]").forEach(function (b) {
            b.addEventListener("click", function () {
              codigo = b.dataset.codigo || null;
              h.querySelectorAll("#marcas button").forEach(function (x) { x.classList.toggle("activo", x === b); });
            });
          });
          h.querySelector("[data-nueva]").addEventListener("click", function () {
            var n = Number(h.querySelector(".contador output").textContent);
            U.cerrarHoja();
            App.pantallas.panel.marcaNueva(id, n);
          });
        }).catch(function () {});
        U.activarContadores(h);
        var zona = congeladoPorDefecto ? "congelado" : "fresco";
        var formato = formas === "paquetes" ? "paquete" : "unidad";
        function verPeso() { var c = h.querySelector("#campoPeso"); if (c) c.hidden = formato !== "paquete"; }
        verPeso();
        h.querySelectorAll("[data-forma]").forEach(function (b) {
          b.addEventListener("click", function () {
            formato = b.dataset.forma;
            h.querySelectorAll("[data-forma]").forEach(function (x) { x.classList.toggle("activo", x === b); });
            verPeso();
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
          var peso = fv && formato === "paquete" ? Math.round(Number(h.querySelector("#pesoEntrada").value)) || null : null;
          if (fv && formato === "paquete" && !peso) { U.aviso("Falta el peso del paquete"); return; }
          this.disabled = true;
          Datos.registrar({
            producto: id, tipo: "compra", cantidad: n, zona: zona,
            caducidad: zona === "fresco" ? h.querySelector("#cad").value : null,
            raciones: esEnvase ? Number(contadores[1].textContent) : null,
            origen: "inventario", peso: peso, codigo: codigo, formato: fv ? formato : (esEnvase || App.esPaquetesCat(p)) ? App.formatoEnvase(p) : null
          }).then(function (r) {
            U.cerrarHoja();
            U.aviso("+" + U.cantidad(p, n) + (fv && formato === "paquete" ? (n === 1 ? " paquete" : " paquetes") : "") + " · " + p.nombre);
            App.recargar().then(function () { if (alTerminar) alTerminar(); });
          }).catch(function (e) { U.aviso(U.mensajeError(e)); this.disabled = false; }.bind(this));
        });
      });
  }

  // «+» de arriba: se busca el producto (entre todos, también los que no tienen stock) y se registra la entrada.
  function elegirProducto() {
    var h = U.abrirHoja('<h2>Registrar una entrada</h2>' +
      '<input type="search" id="buscaEntrada" class="buscador-hoja" placeholder="Buscar producto" autocomplete="off">' +
      '<div class="segmentos vertical" id="resEntrada"></div>' +
      '<div class="botones"><button class="boton-secundario" data-cerrar>Cancelar</button></div>');
    function pintarRes() {
      var t = h.querySelector("#buscaEntrada").value.trim().toLowerCase();
      var lista = E.productos.filter(function (p) { return !t || p.nombre.toLowerCase().indexOf(t) >= 0; })
        .sort(function (a, b) { return (b.veces_usado || 0) - (a.veces_usado || 0) || a.nombre.localeCompare(b.nombre); })
        .slice(0, 8);
      h.querySelector("#resEntrada").innerHTML = lista.map(function (p) {
        return '<button data-p="' + esc(p.id) + '">' + esc(p.nombre) + '</button>';
      }).join("") || '<p class="nota">Ningún producto con ese nombre. Créalo con «Nuevo producto».</p>';
    }
    h.querySelector("#buscaEntrada").addEventListener("input", pintarRes);
    h.querySelector("#resEntrada").addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-p]");
      if (b) entradaManual(b.dataset.p);
    });
    pintarRes();
    setTimeout(function () { h.querySelector("#buscaEntrada").focus(); }, 50);
  }

  App.pantallas.inventario = {
    montar: function (el) {
      raiz = el;
      el.innerHTML =
        '<header class="cabecera"><h1>Inventario</h1><div class="acciones-cabecera">' +
          '<button class="boton-texto" id="btnNuevo">Nuevo producto</button>' +
          '<button class="boton-mas signo" data-signo="+" id="btnEntrada" aria-label="Registrar una entrada"></button></div></header>' +
        '<div class="filtros"><input type="search" id="buscar" placeholder="Buscar" autocomplete="off">' +
        '<select id="filtroUbicacion" aria-label="Ubicación"></select></div>' +
        '<div class="accesos-cuadricula" id="accesos"></div>' +
        '<ul class="filas compacta"></ul>' +
        '<button class="boton-texto ver-sin-stock" id="verSinStock" hidden></button>';
      el.querySelector("#buscar").addEventListener("input", function () { filtro.texto = this.value; pintar(); });
      el.querySelector("#filtroUbicacion").addEventListener("change", function () { filtro.ubicacion = this.value; pintar(); });
      el.querySelector("#btnNuevo").addEventListener("click", function () { App.pantallas.ficha.editar(null); });
      el.querySelector("#btnEntrada").addEventListener("click", elegirProducto);
      el.querySelector("#verSinStock").addEventListener("click", function () { filtro.sinStock = !filtro.sinStock; pintar(); });
      el.querySelector(".filas").addEventListener("click", function (ev) {
        var b = ev.target.closest("button");
        if (b && b.dataset.ficha) App.pantallas.ficha.abrir(b.dataset.ficha);
        if (b && b.dataset.marcas) { abiertos[b.dataset.marcas] = !abiertos[b.dataset.marcas]; pintar(); }
      });
    },
    pintar: function () { if (raiz) { pintarFiltros(); pintarAccesos(); pintar(); } }
  };
})();
