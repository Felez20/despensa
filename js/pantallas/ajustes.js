// Ajustes (T-08): ubicaciones, categorías y objetivos (fruta, verdura, carne, queso, embutido).
(function () {
  "use strict";
  var E = App.estado, esc = U.esc;
  var raiz;

  function pintar() {
    var ubis = E.ubicaciones.map(function (u) {
      var n = E.productos.filter(function (p) { return p.ubicacion_id === u.id; }).length;
      return '<li><button class="fila-principal" data-ubi="' + u.id + '"><span class="fila-nombre">' + esc(u.nombre) +
        '</span><span class="fila-detalle">' + n + (n === 1 ? ' producto' : ' productos') + '</span></button></li>';
    }).join("");
    var cats = E.categorias.map(function (c) {
      var n = E.productos.filter(function (p) { return p.categoria_id === c.id; }).length;
      var obj = c.objetivo_medida
        ? " · objetivo " + c.objetivo_minimo + "–" + c.objetivo_optimo + " " + App.unidadObjetivo(c, c.objetivo_optimo) : "";
      return '<li><button class="fila-principal" data-cat="' + c.id + '"><span class="fila-nombre">' + esc(c.nombre) +
        '</span><span class="fila-detalle">' + n + (n === 1 ? ' producto' : ' productos') + obj + '</span></button></li>';
    }).join("");

    raiz.innerHTML =
      '<header class="cabecera"><h1>Ajustes</h1></header>' +
      '<h2 class="apartado">Ubicaciones <button class="boton-texto" id="nuevaUbi">Añadir</button></h2>' +
      '<ul class="filas">' + (ubis || '<li class="vacio">Sin ubicaciones.</li>') + '</ul>' +
      '<h2 class="apartado">Categorías y objetivos <button class="boton-texto" id="nuevaCat">Añadir</button></h2>' +
      '<ul class="filas">' + (cats || '<li class="vacio">Sin categorías.</li>') + '</ul>' +
      '<h2 class="apartado">Ayuda</h2>' +
      '<div class="bloque"><button id="btnAyuda" class="boton-secundario ancho">Cómo funciona la app</button></div>' +
      '<h2 class="apartado">Cuenta</h2>' +
      '<div class="bloque"><p>Has entrado como <strong>' + esc(App.usuario) + '</strong> desde <strong>' + esc(Datos.dispositivo()) + '</strong>.</p>' +
      '<p class="gris">' + esc(App.estadoConexion) + '</p>' +
      '<button id="btnSalir" class="boton-secundario">Cerrar sesión</button></div>' +
      '<p class="nota bloque">Próximamente: hoja de etiquetas QR y exportar.</p>';

    raiz.querySelector("#nuevaUbi").addEventListener("click", function () { editarUbicacion({}); });
    raiz.querySelector("#nuevaCat").addEventListener("click", function () { editarCategoria({}); });
    raiz.querySelectorAll("[data-ubi]").forEach(function (b) {
      b.addEventListener("click", function () { editarUbicacion(E.ubicaciones.find(function (u) { return u.id === Number(b.dataset.ubi); })); });
    });
    raiz.querySelectorAll("[data-cat]").forEach(function (b) {
      b.addEventListener("click", function () { editarCategoria(E.categorias.find(function (c) { return c.id === Number(b.dataset.cat); })); });
    });
    raiz.querySelector("#btnSalir").addEventListener("click", function () { Datos.salir(); });
    raiz.querySelector("#btnAyuda").addEventListener("click", function () { App.ayuda.abrir(); });
  }

  function guardarCon(fn, h) {
    var err = h.querySelector(".error");
    fn().then(function () { U.cerrarHoja(); return App.recargar(); })
      .catch(function (e) {
        err.textContent = /duplicate|unique/i.test(e.message) ? "Ya existe una con ese nombre." : U.mensajeError(e);
      });
  }

  function editarUbicacion(u) {
    U.abrirHoja('<h2>' + (u.id ? "Ubicación" : "Nueva ubicación") + '</h2>' +
      '<label class="campo">Nombre<input id="n" value="' + esc(u.nombre || "") + '"></label>' +
      '<label class="campo">Orden en la hoja de QR<input id="o" type="number" inputmode="numeric" value="' + (u.orden || 0) + '"></label>' +
      '<p class="error"></p><div class="botones"><button class="boton-secundario" data-cerrar>Cancelar</button>' +
      '<button class="boton-principal" id="ok">Guardar</button></div>', function (h) {
        h.querySelector("#ok").addEventListener("click", function () {
          var nombre = h.querySelector("#n").value.trim();
          if (!nombre) { h.querySelector(".error").textContent = "Falta el nombre."; return; }
          guardarCon(function () {
            return Datos.guardarUbicacion({ id: u.id, nombre: nombre, orden: Number(h.querySelector("#o").value) || 0 });
          }, h);
        });
      });
  }

  function editarCategoria(c) {
    var raciones = !!c.objetivo_medida, u = App.unidadObjetivo(c);
    U.abrirHoja('<h2>' + (c.id ? "Categoría" : "Nueva categoría") + '</h2>' +
      '<label class="campo">Nombre<input id="n" value="' + esc(c.nombre || "") + '"></label>' +
      '<label class="campo">Orden<input id="o" type="number" inputmode="numeric" value="' + (c.orden || 0) + '"></label>' +
      '<label class="campo">Dónde se compra (para las líneas de la categoría)<input id="t" value="' + esc(c.tienda || "") + '" placeholder="Frutería, Carnicería…"></label>' +
      (raciones ?
        '<div class="fila-campos"><label class="campo">Mínimo (' + u + ')<input id="mn" type="number" inputmode="numeric" min="0" value="' + c.objetivo_minimo + '"></label>' +
        '<label class="campo">Óptimo (' + u + ')<input id="op" type="number" inputmode="numeric" min="0" value="' + c.objetivo_optimo + '"></label></div>' +
        (c.objetivo_medida === "raciones" ? '<label class="campo">Gramos por ración (informativo)<input id="gr" type="number" inputmode="numeric" min="1" value="' + (c.gramos_racion || "") + '"></label>' : "") +
        '<p class="nota">Cuando ' + esc(c.nombre.toLowerCase()) + ' en casa baja al mínimo (en ' + u + '), la lista pide comprar hasta el óptimo.</p>' : "") +
      '<p class="error"></p><div class="botones"><button class="boton-secundario" data-cerrar>Cancelar</button>' +
      '<button class="boton-principal" id="ok">Guardar</button></div>', function (h) {
        h.querySelector("#ok").addEventListener("click", function () {
          var nombre = h.querySelector("#n").value.trim();
          if (!nombre) { h.querySelector(".error").textContent = "Falta el nombre."; return; }
          var datos = { id: c.id, nombre: nombre, orden: Number(h.querySelector("#o").value) || 0, tienda: h.querySelector("#t").value.trim() || null };
          if (raciones) {
            datos.objetivo_minimo = Math.max(0, Math.round(Number(h.querySelector("#mn").value) || 0));
            datos.objetivo_optimo = Math.max(datos.objetivo_minimo, Math.round(Number(h.querySelector("#op").value) || 0));
            if (h.querySelector("#gr")) datos.gramos_racion = Math.round(Number(h.querySelector("#gr").value)) || null;
          }
          guardarCon(function () { return Datos.guardarCategoria(datos); }, h);
        });
      });
  }

  App.pantallas.ajustes = {
    montar: function (el) { raiz = el; },
    pintar: function () { if (raiz) pintar(); }
  };
})();
