// Código de barras nuevo (T-13, RN-48 a RN-50): la primera vez se asigna a un producto
// (o se crea uno) y se indica cuánto suma cada escaneo. Open Food Facts sugiere el nombre.
(function () {
  "use strict";
  var E = App.estado, esc = U.esc;

  // alTerminar(producto, codigoGuardado) se llama tras guardar.
  function abrir(codigo, alTerminar, sugerido) {
    var elegido = sugerido || null, sugerencia = null, suma = 1;
    var h = U.abrirHoja(
      '<h2>Código nuevo</h2><p class="gris">' + esc(codigo) + '</p>' +
      '<p id="off" class="nota">Buscando el nombre en Open Food Facts…</p>' +
      '<label class="campo">¿Qué producto es?<input type="search" id="buscaProd" placeholder="Buscar en el inventario" autocomplete="off"></label>' +
      '<div class="segmentos vertical" id="resultados"></div>' +
      '<button type="button" class="boton-texto" id="crearNuevo">+ Crear un producto nuevo</button>' +
      '<div id="nuevo" hidden>' +
        '<label class="campo">Nombre del producto (general, sin marca)<input id="nNombre"></label>' +
        '<label class="campo">Categoría<select id="nCat">' + E.categorias.map(function (c) { return '<option value="' + c.id + '">' + esc(c.nombre) + '</option>'; }).join("") + '</select></label>' +
        '<label class="campo">Ubicación<select id="nUbi">' + E.ubicaciones.map(function (u) { return '<option value="' + u.id + '">' + esc(u.nombre) + '</option>'; }).join("") + '</select></label>' +
      '</div>' +
      '<label class="campo">Marca<input id="marca" placeholder="Por ejemplo, Hacendado"></label>' +
      // Carne y queso (D-43): cómo se guarda y cuántas raciones o cuñas es cada envase de este código.
      // Fruta y verdura (D-44): el código de barras es un paquete; su peso da las raciones.
      '<label class="campo" id="bloquePeso" hidden>Peso del paquete (gramos)<input id="pesoCod" type="number" inputmode="numeric" min="1" placeholder="Por ejemplo, 500"></label>' +
      '<div id="bloqueEnvase" hidden>' +
        '<div class="campo" id="campoForma">Se guarda por<div class="segmentos">' +
          '<button type="button" data-forma="paquetes" class="activo">Paquetes</button><button type="button" data-forma="unidades">Unidades</button></div></div>' +
        '<label class="campo"><span id="lblRaciones">Raciones por paquete</span>' + U.contador(2) + '</label>' +
      '</div>' +
      '<div class="campo">Cada escaneo suma<div class="segmentos" id="sumas">' +
        '<button type="button" data-s="1" class="activo">1</button><button type="button" data-s="6">6 (pack)</button><button type="button" data-s="otro">Otro</button></div></div>' +
      '<label class="campo" id="campoOtro" hidden>¿Cuántos?<input id="otro" type="number" inputmode="numeric" min="1" value="2"></label>' +
      '<p class="error" id="err"></p>' +
      '<div class="botones"><button class="boton-secundario" data-cerrar>Cancelar</button>' +
      '<button class="boton-principal" id="guardar">Guardar</button></div>');

    function pintarResultados() {
      var t = h.querySelector("#buscaProd").value.trim().toLowerCase();
      var lista = E.productos.filter(function (p) { return !t || p.nombre.toLowerCase().indexOf(t) >= 0; }).slice(0, 6);
      h.querySelector("#resultados").innerHTML = lista.map(function (p) {
        return '<button type="button" data-p="' + esc(p.id) + '" class="' + (elegido && elegido.id === p.id ? "activo" : "") + '">' + esc(p.nombre) + '</button>';
      }).join("");
    }
    var forma = "paquetes";
    function catActual() {
      if (elegido) return App.categoria(elegido);
      if (!h.querySelector("#nuevo").hidden) return E.categorias.find(function (c) { return c.id === Number(h.querySelector("#nCat").value); });
      return null;
    }
    function actualizarEnvase() {
      var c = catActual(), envase = !!c && c.objetivo_medida === "envase";
      h.querySelector("#bloquePeso").hidden = !(c && c.objetivo_medida === "raciones");
      h.querySelector("#bloqueEnvase").hidden = !envase;
      if (!envase) return;
      h.querySelector("#campoForma").hidden = !!elegido;
      var f = elegido ? App.formatoEnvase(elegido) : (forma === "paquetes" ? "paquete" : "unidad");
      h.querySelector("#lblRaciones").textContent = (c.objetivo_unidad === "cuñas" ? "Cuñas" : "Raciones") + " por " + f;
    }
    U.activarContadores(h);
    h.querySelector("#nCat").addEventListener("change", actualizarEnvase);
    h.querySelectorAll("[data-forma]").forEach(function (b) {
      b.addEventListener("click", function () {
        forma = b.dataset.forma;
        h.querySelectorAll("[data-forma]").forEach(function (x) { x.classList.toggle("activo", x === b); });
        actualizarEnvase();
      });
    });
    h.querySelector("#buscaProd").addEventListener("input", pintarResultados);
    h.querySelector("#resultados").addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-p]");
      if (!b) return;
      elegido = E.productos.find(function (p) { return p.id === b.dataset.p; });
      h.querySelector("#nuevo").hidden = true;
      pintarResultados(); actualizarEnvase();
    });
    h.querySelector("#crearNuevo").addEventListener("click", function () {
      elegido = null;
      h.querySelector("#nuevo").hidden = false;
      if (sugerencia && !h.querySelector("#nNombre").value) h.querySelector("#nNombre").value = sugerencia.nombre;
      pintarResultados(); actualizarEnvase();
    });
    h.querySelectorAll("[data-s]").forEach(function (b) {
      b.addEventListener("click", function () {
        suma = b.dataset.s;
        h.querySelectorAll("[data-s]").forEach(function (x) { x.classList.toggle("activo", x === b); });
        h.querySelector("#campoOtro").hidden = suma !== "otro";
      });
    });
    if (sugerido) h.querySelector("#buscaProd").value = sugerido.nombre;
    pintarResultados(); actualizarEnvase();

    Datos.buscarOpenFoodFacts(codigo).then(function (s) {
      var off = h.querySelector("#off");
      if (!off) return;
      sugerencia = s;
      if (!s || !(s.nombre || s.marca)) { off.textContent = "Open Food Facts no conoce este código."; return; }
      off.textContent = "Open Food Facts: " + (s.nombre || "sin nombre");
      if (s.marca && !h.querySelector("#marca").value) h.querySelector("#marca").value = s.marca;
      // Sugiere un producto del inventario cuyo nombre aparezca en el de Open Food Facts.
      var nom = (s.nombre || "").toLowerCase();
      var parecido = E.productos.find(function (p) { return nom && nom.indexOf(p.nombre.toLowerCase()) >= 0; });
      if (parecido && !elegido) { elegido = parecido; pintarResultados(); actualizarEnvase(); }
    });

    h.querySelector("#guardar").addEventListener("click", function () {
      var err = h.querySelector("#err"), boton = this;
      var n = suma === "otro" ? Math.max(1, Math.round(Number(h.querySelector("#otro").value) || 1)) : Number(suma);
      // La marca solo se ve aquí y en la ficha del producto.
      var marca = h.querySelector("#marca").value.trim() || null;
      var paso, c = catActual();
      var raciones = h.querySelector("#bloqueEnvase").hidden ? null : U.valorContador(h, "#bloqueEnvase .contador");
      var peso = h.querySelector("#bloquePeso").hidden ? null : (Math.round(Number(h.querySelector("#pesoCod").value)) || null);
      if (elegido) {
        paso = Promise.resolve(elegido);
      } else if (!h.querySelector("#nuevo").hidden) {
        var nombre = h.querySelector("#nNombre").value.trim();
        if (!nombre) { err.textContent = "Escribe el nombre del producto."; return; }
        paso = Datos.crearProducto({ nombre: nombre, categoria_id: Number(h.querySelector("#nCat").value),
                                     ubicacion_id: Number(h.querySelector("#nUbi").value),
                                     cuenta_por: c.objetivo_medida === "paquetes" ? "paquetes" : c.objetivo_medida === "envase" ? forma : "unidades" });
      } else { err.textContent = "Elige un producto o crea uno nuevo."; return; }
      boton.disabled = true;
      paso.then(function (prod) {
        return Datos.guardarCodigo({ codigo: codigo, producto_id: prod.id, marca: marca, suma_por_escaneo: n, raciones: raciones, peso_gramos: peso })
          .then(function (cb) { return App.recargar().then(function () { return [prod, cb]; }); });
      }).then(function (r) {
        U.cerrarHoja();
        var prod = E.productos.find(function (p) { return p.id === r[0].id; }) || r[0];
        alTerminar(prod, r[1]);
      }).catch(function (e) {
        boton.disabled = false;
        err.textContent = /duplicate|unique/i.test(e.message) ? "Este código ya está asignado a otro producto." : U.mensajeError(e);
      });
    });
  }

  App.codigoNuevo = abrir;
})();
