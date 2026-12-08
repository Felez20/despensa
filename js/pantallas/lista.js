// Lista de la compra (T-16, RN-39 a RN-47).
// Las líneas automáticas las crea la base de datos; aquí se marcan como compradas, se quitan,
// se cambian de cantidad y se añaden a mano.
(function () {
  "use strict";
  var E = App.estado, esc = U.esc;
  var raiz, lineas = [], revisada = false;

  function prod(id) { return E.productos.find(function (p) { return p.id === id; }); }
  function categoria(id) { return E.categorias.find(function (c) { return c.id === id; }); }

  function texto(l) {
    if (l.producto_id) {
      var p = prod(l.producto_id);
      return p ? p.nombre : l.producto_id;
    }
    if (l.categoria_id) { var c = categoria(l.categoria_id); return c ? c.nombre : "Categoría"; }
    return l.texto;
  }
  function unidad(l) {
    if (l.categoria_id && !l.producto_id) return " " + App.unidadObjetivo(categoria(l.categoria_id), l.cantidad);
    var p = l.producto_id && prod(l.producto_id);
    if (!p) return "";
    if (App.esRaciones(p)) return App.formas(p) === "paquetes" ? (l.cantidad === 1 ? " paquete" : " paquetes") : (l.cantidad === 1 ? " unidad" : " unidades");
    if (p.cuenta_por === "paquetes") return l.cantidad === 1 ? " paquete" : " paquetes";
    if (p.nombre_unidad) return " " + p.nombre_unidad;
    return "";
  }

  function cargar() {
    var paso = revisada ? Promise.resolve() : Datos.revisarLista().then(function () { revisada = true; });
    return paso.then(Datos.lineasPendientes).then(function (ls) { lineas = ls; pintar(); })
      .catch(function (e) { raiz.querySelector(".filas").innerHTML = '<li class="error">' + esc(U.mensajeError(e)) + '</li>'; });
  }

  // Tienda de cada línea (D-44): la del producto o la de la categoría; lo escrito a mano va en «Otros».
  function tienda(l) {
    var p = l.producto_id && prod(l.producto_id);
    if (p) return p.tienda || (categoria(p.categoria_id) || {}).tienda || "Otros";
    if (l.categoria_id) return (categoria(l.categoria_id) || {}).tienda || "Otros";
    return "Otros";
  }

  function pintar() {
    var orden = function (l) { return l.categoria_id && !l.producto_id ? 0 : l.producto_id ? 1 : 2; };
    var ls = lineas.slice().sort(function (a, b) { return orden(a) - orden(b) || texto(a).localeCompare(texto(b)); });
    var tiendas = [];
    ls.forEach(function (l) { var t = tienda(l); if (tiendas.indexOf(t) < 0) tiendas.push(t); });
    tiendas.sort(function (a, b) { return (a === "Otros") - (b === "Otros") || a.localeCompare(b); });
    raiz.querySelector(".filas").innerHTML = tiendas.map(function (t) {
      var del = ls.filter(function (l) { return tienda(l) === t; });
      return '<li class="tienda">' + esc(t) + ' <span>' + del.length + '</span></li>' + del.map(linea1).join("");
    }).join("") || '<li class="vacio">No falta nada.</li>';
    // «Preparar compra» de fruta y verdura aunque no haya bajado del mínimo (RN-43).
    raiz.querySelector(".preparar").innerHTML = E.categorias.filter(function (c) { return c.objetivo_medida === "raciones"; })
      .map(function (c) { return '<button class="boton-secundario" data-preparar="' + c.id + '">Preparar compra · ' + esc(c.nombre) + '</button>'; }).join("");
  }

  function linea1(l) {
      var esCat = l.categoria_id && !l.producto_id;
      var conPropuesta = esCat && (categoria(l.categoria_id) || {}).objetivo_medida === "raciones";
      var detalle = conPropuesta ? "Toca para ver la propuesta de piezas" : esCat ? "Lo que prefieras de " + texto(l).toLowerCase() : l.origen === "manual" ? "Añadido a mano" : l.origen === "propuesta" ? "Propuesta" : "En el mínimo";
      return '<li class="linea' + (conPropuesta ? ' linea-propuesta" data-propuesta="' + l.id : '') + '">' +
        (conPropuesta ? '<span class="circulo-hueco"></span>' : '<button class="circulo" data-comprar="' + l.id + '" aria-label="Marcar como comprado"></button>') +
        '<div class="linea-texto"><span class="fila-nombre">' + esc(texto(l)) + '</span><span class="fila-detalle">' + esc(detalle) + '</span></div>' +
        (esCat ? '<div class="linea-cantidad"><span>' + l.cantidad + esc(unidad(l)) + '</span></div>' : l.cantidad != null ?
          '<div class="linea-cantidad"><button class="signo" data-signo="-" data-menos="' + l.id + '" aria-label="Menos"></button>' +
          '<span>' + l.cantidad + esc(unidad(l)) + '</span>' +
          '<button class="signo" data-signo="+" data-mas="' + l.id + '" aria-label="Más"></button></div>' : "") +
        '<button class="quitar" data-quitar="' + l.id + '" aria-label="Quitar de la lista">×</button>' +
      '</li>';
  }

  function abrirPropuesta(c, cantidad) {
    App.propuesta.abrir(c, cantidad, function () { App.recargar().then(cargar); });
  }

  function linea(id) { return lineas.find(function (l) { return l.id === Number(id); }); }

  function comprar(l) {
    var p = l.producto_id && prod(l.producto_id);
    // Fruta y verdura que se compra de las dos formas: se pregunta (D-44). Si es paquete, su peso.
    if (p && App.esRaciones(p) && App.formas(p) === "paquetes") {
      App.pedirPeso(p, App.pesoHabitual(p), function (g) {
        hecho(Datos.quitarDeLista(l.id).then(function () {
          return Datos.registrar({ producto: p.id, tipo: "compra", cantidad: l.cantidad || 1, zona: "fresco", origen: "lista", formato: "paquete", peso: g });
        }), p.nombre);
      });
      return;
    }
    if (p && App.esRaciones(p) && App.formas(p) === "ambos") {
      U.abrirHoja('<h2>Comprado · ' + esc(p.nombre) + '</h2><label class="campo">Cantidad' + U.contador(l.cantidad || 1) + '</label>' +
        '<div class="segmentos grandes"><button data-f="unidad">Unidades</button><button data-f="paquete">Paquetes</button></div>' +
        '<div class="botones"><button class="boton-secundario" data-cerrar>Cancelar</button></div>', function (h) {
          U.activarContadores(h);
          h.querySelectorAll("[data-f]").forEach(function (b) {
            b.addEventListener("click", function () {
              var n = U.valorContador(h, ".contador");
              U.cerrarHoja();
              // Se cierra la línea y la entrada se registra con su formato.
              var registrar = function (g) {
                hecho(Datos.quitarDeLista(l.id).then(function () {
                  return Datos.registrar({ producto: p.id, tipo: "compra", cantidad: n, zona: "fresco", origen: "lista", formato: b.dataset.f, peso: g || null });
                }), p.nombre);
              };
              if (b.dataset.f === "paquete") App.pedirPeso(p, App.pesoHabitual(p), registrar); else registrar(null);
            });
          });
        });
      return;
    }
    hecho(Datos.marcarComprado(l.id), texto(l));
  }

  function hecho(promesa, nombre) {
    promesa.then(function () { U.aviso("Comprado · " + nombre); return App.recargar(); })
      .then(cargar)
      .catch(function (e) { U.aviso(U.mensajeError(e)); cargar(); });
  }

  // Añadir a mano: producto del inventario o texto libre (RN-45).
  function anadir() {
    var elegido = null;
    var h = U.abrirHoja('<h2>Añadir a la lista</h2>' +
      '<input type="search" id="buscaLista" class="buscador-hoja" placeholder="Producto o texto libre (por ejemplo, pilas)" autocomplete="off">' +
      '<div class="segmentos vertical" id="resLista"></div>' +
      '<label class="campo">Cantidad' + U.contador(1) + '</label>' +
      '<p class="error"></p><div class="botones"><button class="boton-secundario" data-cerrar>Cancelar</button>' +
      '<button class="boton-principal" id="ok">Añadir</button></div>');
    U.activarContadores(h);
    function pintarRes() {
      var t = h.querySelector("#buscaLista").value.trim().toLowerCase();
      var ls = t ? E.productos.filter(function (p) { return p.nombre.toLowerCase().indexOf(t) >= 0; }).slice(0, 6) : [];
      h.querySelector("#resLista").innerHTML = ls.map(function (p) {
        return '<button data-p="' + esc(p.id) + '" class="' + (elegido && elegido.id === p.id ? "activo" : "") + '">' + esc(p.nombre) + '</button>';
      }).join("") + (t ? '<button data-texto="1" class="' + (!elegido ? "activo" : "") + '">Texto libre: «' + esc(h.querySelector("#buscaLista").value.trim()) + '»</button>' : "");
    }
    h.querySelector("#buscaLista").addEventListener("input", function () { elegido = null; pintarRes(); });
    h.querySelector("#resLista").addEventListener("click", function (ev) {
      var b = ev.target.closest("button");
      if (!b) return;
      elegido = b.dataset.p ? prod(b.dataset.p) : null;
      pintarRes();
    });
    h.querySelector("#ok").addEventListener("click", function () {
      var t = h.querySelector("#buscaLista").value.trim();
      if (!elegido && !t) { h.querySelector(".error").textContent = "Escribe qué quieres añadir."; return; }
      Datos.anadirALista(elegido ? elegido.id : null, U.valorContador(h, ".contador"), elegido ? null : t)
        .then(function () { U.cerrarHoja(); cargar(); })
        .catch(function (e) { h.querySelector(".error").textContent = U.mensajeError(e); });
    });
    setTimeout(function () { h.querySelector("#buscaLista").focus(); }, 50);
  }

  App.pantallas.lista = {
    montar: function (el) {
      raiz = el;
      el.innerHTML =
        '<header class="cabecera"><h1>Lista</h1><button class="boton-mas signo" data-signo="+" id="btnAnadirLista" aria-label="Añadir a la lista"></button></header>' +
        '<ul class="filas"></ul><div class="preparar"></div>';
      el.querySelector(".preparar").addEventListener("click", function (ev) {
        var b = ev.target.closest("[data-preparar]");
        if (b) abrirPropuesta(categoria(Number(b.dataset.preparar)));
      });
      el.querySelector("#btnAnadirLista").addEventListener("click", anadir);
      el.querySelector(".filas").addEventListener("click", function (ev) {
        var lp = ev.target.closest("[data-propuesta]");
        if (lp && !ev.target.closest("[data-quitar]")) { var lc = linea(lp.dataset.propuesta); abrirPropuesta(categoria(lc.categoria_id), lc.cantidad); return; }
        var b = ev.target.closest("button");
        if (!b) return;
        var l;
        if (b.dataset.comprar) comprar(linea(b.dataset.comprar));
        if (b.dataset.quitar) {
          Datos.quitarDeLista(Number(b.dataset.quitar)).then(cargar).catch(function (e) { U.aviso(U.mensajeError(e)); });
        }
        if (b.dataset.mas || b.dataset.menos) {
          l = linea(b.dataset.mas || b.dataset.menos);
          var n = Math.max(1, (l.cantidad || 1) + (b.dataset.mas ? 1 : -1));
          if (n === l.cantidad) return;
          l.cantidad = n; pintar();
          Datos.cambiarCantidadLista(l.id, n).catch(function (e) { U.aviso(U.mensajeError(e)); cargar(); });
        }
      });
    },
    mostrar: function () { revisada = false; if (raiz) cargar(); },
    pintar: function () { if (raiz) pintar(); }
  };
})();
