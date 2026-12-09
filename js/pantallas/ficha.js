// Ficha de producto (T-07) y alta / edición (T-06).
// Se muestran a pantalla completa por encima de la sección actual.
(function () {
  "use strict";
  var E = App.estado, esc = U.esc;
  var capa;
  var MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

  function abrirCapa(html) {
    cerrarCapa();
    capa = document.createElement("div");
    capa.className = "capa";
    capa.innerHTML = html;
    document.body.appendChild(capa);
    capa.querySelectorAll("[data-volver]").forEach(function (b) { b.addEventListener("click", cerrarCapa); });
    return capa;
  }
  function cerrarCapa() { if (capa) capa.remove(); capa = null; }

  function porId(lista, id) { return lista.find(function (x) { return x.id === id; }) || {}; }

  function qrSvg(texto) {
    var qr = qrcode(0, "M");
    qr.addData(texto); qr.make();
    return qr.createSvgTag({ cellSize: 4, margin: 4, scalable: true });
  }

  function tiendasConocidas() {
    var t = {};
    E.productos.concat(E.categorias).forEach(function (x) { if (x.tienda) t[x.tienda] = 1; });
    return Object.keys(t).sort();
  }

  // ---------- Ficha ----------
  function abrir(id) {
    var p = porId(E.productos, id);
    if (!p.id) return;
    var s = U.stock(p), cat = porId(E.categorias, p.categoria_id), ubi = porId(E.ubicaciones, p.ubicacion_id);
    var lotes = (p.existencias || []).slice().sort(function (a, b) {
      return (a.zona === "fresco" ? 0 : 1) - (b.zona === "fresco" ? 0 : 1) || String(a.caducidad || "9").localeCompare(String(b.caducidad || "9"));
    });
    var htmlLotes = lotes.map(function (e) {
      var info = e.zona === "fresco"
        ? (e.caducidad ? "Caduca el " + U.fecha(e.caducidad) : "Sin fecha de caducidad")
        : "Congelado el " + U.fecha(e.fecha_congelacion);
      if (e.raciones_por_paquete) info += " · " + e.raciones_por_paquete + " " + App.unidadObjetivo(App.categoria(p), e.raciones_por_paquete) + " por " + (e.formato === "paquete" ? "paquete" : "unidad");
      var aviso = e.zona === "fresco" && e.caducidad && U.diasHasta(e.caducidad) <= 3 ? " rojo" : "";
      var forma = e.formato === "paquete" ? (e.cantidad === 1 ? " paquete" : " paquetes") : "";
      if (U.marca(e)) info = U.marca(e) + " · " + info;
      return '<li class="lote' + aviso + '"><div><strong>' + (e.zona === "fresco" ? "Fresco" : "Congelado") + ' · ' +
        U.cantidad(p, e.cantidad) + forma + '</strong><span>' + esc(info) + '</span></div>' +
        '<div class="ajuste"><button data-ajuste="-1" data-lote="' + e.id + '" class="signo" data-signo="-" aria-label="Quitar uno"></button>' +
        '<button data-ajuste="1" data-lote="' + e.id + '" class="signo" data-signo="+" aria-label="Añadir uno"></button></div></li>';
    }).join("") || '<li class="vacio">No hay existencias.</li>';

    var uObj = function (n) { return App.unidadObjetivo(cat, n); };
    var c = abrirCapa(
      '<header class="cabecera"><button class="boton-texto" data-volver>‹ Volver</button>' +
      '<button class="boton-texto" id="btnEditar">Editar</button></header>' +
      '<div class="ficha">' +
        '<h1>' + esc(p.nombre) + '</h1>' +
        '<p class="gris">' + esc(cat.nombre) + ' · ' + esc(ubi.nombre) + '</p>' +
        (App.esRaciones(p) && s.paquetes
          ? '<p class="stock-grande">' + s.paquetes + '<small> paq.</small>' + (s.unidades ? ' · ' + U.cantidad(p, s.unidades) + '<small> unid.</small>' : "") + '</p>'
          : '<p class="stock-grande">' + U.cantidad(p, s.total) + '<small> ' + (p.cuenta_por === "paquetes" ? "paquetes" : p.nombre_unidad || "unidades") + '</small></p>') +
        (App.esEnvase(p) ? '<p class="gris">' + s.medida + ' ' + uObj(s.medida) + ' en total</p>' : "") +
        (U.marcas(p).length ? '<h2>Por marca</h2><ul class="marcas marcas-ficha">' + U.marcas(p).map(function (m) {
          return '<li><span>' + esc(m.marca) + '</span><span>' + esc(m.texto) + '</span></li>';
        }).join("") + '</ul>' : "") +
        '<h2>Existencias</h2><ul class="lotes">' + htmlLotes + '</ul>' +
        '<p class="nota">Los botones − y + corrigen errores (ajuste manual). Para registrar una compra usa «Añadir existencias» o el escáner.</p>' +
        '<button class="boton-secundario ancho" id="btnAnadirStock">Añadir existencias</button>' +
        (s.fresco ? '<button class="boton-secundario ancho" id="btnCongelar">Congelar</button>' : "") +
        '<h2>Reposición</h2>' +
        '<p>' + (p.cuenta_aparte ? (p.minimo != null ? "Va aparte: mínimo " + p.minimo + " · ideal " + (p.ideal != null ? p.ideal : "—") : "Va aparte, sin mínimo")
                 : cat.objetivo_medida === "raciones" ? "Cuenta para el objetivo de " + esc(cat.nombre) + " (" + (p.raciones_por_unidad || 0) + " rac. por unidad)"
                 : cat.objetivo_medida ? "Va por categoría: " + esc(cat.nombre) + " pide mínimo " + cat.objetivo_minimo + " e ideal " + cat.objetivo_optimo + " " + uObj(cat.objetivo_optimo)
                 : p.minimo != null ? "Mínimo " + p.minimo + " · ideal " + (p.ideal != null ? p.ideal : "—")
                 : "Sin mínimo") +
          (p.multiplo_compra > 1 ? " · se compra de " + p.multiplo_compra + " en " + p.multiplo_compra : "") +
          (p.tienda || cat.tienda ? " · " + esc(p.tienda || cat.tienda) : "") + '</p>' +
        '<button class="boton-secundario ancho" id="btnLista">Añadir a la lista</button>' +
        '<h2>Códigos de barras</h2><ul class="lotes" id="codigos"><li class="nota">Cargando…</li></ul>' +
        '<h2>Código QR</h2>' +
        '<div class="qr-ficha">' + qrSvg(p.id) + '<div><strong>' + esc(p.id) + '</strong>' +
        '<p class="nota">Identificador fijo. No cambia aunque renombres el producto.</p></div></div>' +
      '</div>');

    c.querySelector("#btnEditar").addEventListener("click", function () { editar(p.id); });
    pintarCodigos(p, c.querySelector("#codigos"));
    c.querySelectorAll("[data-ajuste]").forEach(function (b) {
      b.addEventListener("click", function () {
        b.disabled = true;
        Datos.registrar({ producto: p.id, tipo: "ajuste", cantidad: Number(b.dataset.ajuste), lote: Number(b.dataset.lote), origen: "ficha" })
          .then(function () { return App.recargar(); })
          .then(function () { abrir(p.id); })
          .catch(function (e) { U.aviso(U.mensajeError(e)); b.disabled = false; });
      });
    });
    c.querySelector("#btnAnadirStock").addEventListener("click", function () {
      App.entradaManual(p.id, function () { abrir(p.id); });
    });
    var bc = c.querySelector("#btnCongelar");
    if (bc) bc.addEventListener("click", function () { congelar(p); });
    c.querySelector("#btnLista").addEventListener("click", function () {
      var porDefecto = p.ideal != null ? Math.max(p.ideal - s.medida, 1) : 1;
      U.abrirHoja('<h2>Añadir a la lista · ' + esc(p.nombre) + '</h2>' +
        '<label class="campo">Cantidad' + U.contador(porDefecto) + '</label>' +
        '<div class="botones"><button class="boton-secundario" data-cerrar>Cancelar</button>' +
        '<button class="boton-principal" id="ok">Añadir</button></div>', function (h) {
          U.activarContadores(h);
          h.querySelector("#ok").addEventListener("click", function () {
            Datos.anadirALista(p.id, U.valorContador(h, ".contador")).then(function () {
              U.cerrarHoja(); U.aviso("Añadido a la lista");
            }).catch(function (e) { U.aviso(U.mensajeError(e)); });
          });
        });
    });
  }

  // Códigos de barras del producto. La marca solo se ve y se edita aquí.
  function pintarCodigos(p, ul) {
    Datos.codigosDeProducto(p.id).then(function (cods) {
      if (!cods.length) { ul.innerHTML = '<li class="nota">Ninguno. Se añaden al escanear un código nuevo desde el panel.</li>'; return; }
      ul.innerHTML = cods.map(function (k) {
        return '<li class="lote"><div><strong>' + esc(k.marca || "Sin marca") + '</strong><span>' + esc(k.codigo) +
          ' · cada escaneo suma ' + k.suma_por_escaneo + (k.raciones ? ' · ' + k.raciones + ' rac.' : "") + '</span></div>' +
          '<button class="boton-texto" data-cod="' + esc(k.codigo) + '">Editar</button></li>';
      }).join("");
      ul.querySelectorAll("[data-cod]").forEach(function (b) {
        b.addEventListener("click", function () {
          editarCodigo(p, cods.find(function (k) { return k.codigo === b.dataset.cod; }), ul);
        });
      });
    }).catch(function (e) { ul.innerHTML = '<li class="error">' + esc(U.mensajeError(e)) + '</li>'; });
  }

  function editarCodigo(p, k, ul) {
    U.abrirHoja('<h2>Código ' + esc(k.codigo) + '</h2>' +
      '<label class="campo">Marca<input id="m" value="' + esc(k.marca || "") + '"></label>' +
      '<label class="campo">Cada escaneo suma<input id="s" type="number" inputmode="numeric" min="1" value="' + k.suma_por_escaneo + '"></label>' +
      (App.esEnvase(p) ? '<label class="campo">' + (App.categoria(p).objetivo_unidad === "cuñas" ? "Cuñas" : "Raciones") + ' por ' + (App.formatoEnvase(p) === "paquete" ? "paquete" : "unidad") + '<input id="r" type="number" inputmode="numeric" min="1" value="' + (k.raciones || "") + '"></label>' : "") +
      '<p class="error"></p><div class="botones"><button class="boton-secundario" data-cerrar>Cancelar</button>' +
      '<button class="boton-principal" id="ok">Guardar</button></div>' +
      '<button class="boton-peligro ancho" id="quitar">Quitar este código</button>', function (h) {
        h.querySelector("#ok").addEventListener("click", function () {
          var cambios = { marca: h.querySelector("#m").value.trim() || null,
                          suma_por_escaneo: Math.max(1, Math.round(Number(h.querySelector("#s").value) || 1)) };
          var r = h.querySelector("#r");
          if (r) cambios.raciones = Math.round(Number(r.value)) || null;
          Datos.editarCodigo(k.codigo, cambios).then(function () { U.cerrarHoja(); pintarCodigos(p, ul); })
            .catch(function (e) { h.querySelector(".error").textContent = U.mensajeError(e); });
        });
        h.querySelector("#quitar").addEventListener("click", function () {
          Datos.quitarCodigo(k.codigo).then(function () { U.cerrarHoja(); U.aviso("Código quitado"); pintarCodigos(p, ul); })
            .catch(function (e) { h.querySelector(".error").textContent = U.mensajeError(e); });
        });
      });
  }

  function congelar(p) {
    var frescos = (p.existencias || []).filter(function (e) { return e.zona === "fresco"; });
    var lote = frescos.length === 1 ? frescos[0] : null;
    var html = '<h2>Congelar · ' + esc(p.nombre) + '</h2>';
    if (frescos.length > 1) {
      html += '<p>¿De qué lote?</p><div class="segmentos vertical">' + frescos.map(function (e) {
        return '<button type="button" data-lote="' + e.id + '">' + (U.marca(e) ? esc(U.marca(e)) + ' · ' : '') + U.cantidad(p, e.cantidad) + (e.formato === "paquete" ? " paq." : "") + ' · ' +
          (e.caducidad ? "caduca el " + U.fecha(e.caducidad) : "sin fecha") + '</button>';
      }).join("") + '</div>';
    }
    html += '<label class="campo">Cantidad' + U.contador(1) + '</label>' +
      '<div class="botones"><button class="boton-secundario" data-cerrar>Cancelar</button>' +
      '<button class="boton-principal" id="ok"' + (lote ? "" : " disabled") + '>Congelar</button></div>';
    U.abrirHoja(html, function (h) {
      U.activarContadores(h);
      h.querySelectorAll("[data-lote]").forEach(function (b) {
        b.addEventListener("click", function () {
          lote = frescos.find(function (e) { return e.id === Number(b.dataset.lote); });
          h.querySelectorAll("[data-lote]").forEach(function (x) { x.classList.toggle("activo", x === b); });
          h.querySelector("#ok").disabled = false;
        });
      });
      h.querySelector("#ok").addEventListener("click", function () {
        Datos.congelar(p.id, U.valorContador(h, ".contador"), lote.id).then(function (r) {
          U.cerrarHoja(); U.aviso("Congelado: " + U.cantidad(p, r.congelado));
          return App.recargar();
        }).then(function () { abrir(p.id); }).catch(function (e) { U.aviso(U.mensajeError(e)); });
      });
    });
  }

  // ---------- Alta y edición ----------
  function editar(id) {
    var p = id ? porId(E.productos, id) : { cuenta_por: "unidades", activo: true };
    var nuevo = !id;
    if (!E.categorias.length || !E.ubicaciones.length) {
      U.aviso("Primero crea al menos una categoría y una ubicación en Ajustes.");
      return;
    }
    var opts = function (lista, sel) {
      return lista.map(function (x) {
        return '<option value="' + x.id + '"' + (x.id === sel ? " selected" : "") + '>' + esc(x.nombre) + '</option>';
      }).join("");
    };
    var temporada = p.temporada || [];
    var c = abrirCapa(
      '<header class="cabecera"><button class="boton-texto" data-volver>Cancelar</button>' +
      '<h1 class="titulo-pequeno">' + (nuevo ? "Nuevo producto" : "Editar") + '</h1>' +
      '<button class="boton-texto negrita" id="btnGuardar">Guardar</button></header>' +
      '<form class="formulario" id="form" novalidate>' +
        '<label class="campo">Nombre<input id="f_nombre" required value="' + esc(p.nombre || "") + '"></label>' +
        '<label class="campo">Categoría<select id="f_cat">' + opts(E.categorias, p.categoria_id) + '</select></label>' +
        '<label class="campo">Ubicación<select id="f_ubi">' + opts(E.ubicaciones, p.ubicacion_id) + '</select></label>' +
        // Tienda (D-44): la lista de la compra se agrupa por tiendas.
        '<label class="campo">Dónde se compra<input id="f_tienda" list="tiendas" value="' + esc(p.tienda || "") + '" placeholder="Supermercado, Frutería…"></label>' +
        '<datalist id="tiendas">' + tiendasConocidas().map(function (t) { return '<option value="' + esc(t) + '">'; }).join("") + '</datalist>' +
        '<label class="campo" id="lblNombreUnidad">Nombre de la unidad (opcional)<input id="f_nu" value="' + esc(p.nombre_unidad || "") + '" placeholder="botellas, latas, botes…"></label>' +
        '<label class="campo" id="lblMultiplo">Se compra de … en … (por ejemplo, 6)<input id="f_mult" type="number" inputmode="numeric" min="1" value="' + (p.multiplo_compra || 1) + '"></label>' +
        '<div class="campo" id="campoCuenta">Se cuenta por<div class="segmentos">' +
          '<button type="button" data-cuenta="unidades">Unidades</button><button type="button" data-cuenta="paquetes">Paquetes</button></div></div>' +
        '<label class="campo" id="lblUpp">Unidades por paquete (opcional)<input id="f_upp" type="number" inputmode="numeric" min="1" value="' + (p.unidades_por_paquete || "") + '"></label>' +
        (nuevo ? '<label class="campo">Stock inicial<input id="f_stock" type="number" inputmode="numeric" min="0" value="0"></label>' : "") +
        '<div class="fila-campos" id="campoMinimo">' +
          '<label class="campo">Mínimo<input id="f_min" type="number" inputmode="numeric" min="0" value="' + (p.minimo != null ? p.minimo : "") + '"></label>' +
          '<label class="campo">Ideal<input id="f_ideal" type="number" inputmode="numeric" min="0" value="' + (p.ideal != null ? p.ideal : "") + '"></label>' +
        '</div>' +
        '<fieldset class="solo-raciones"><legend>Fruta y verdura</legend>' +
          '<div class="campo">Se compra por<div class="segmentos">' +
            '<button type="button" data-formas="unidades">Unidades</button><button type="button" data-formas="paquetes">Paquetes</button><button type="button" data-formas="ambos">Las dos</button></div></div>' +
          '<label class="campo-check"><input type="checkbox" id="f_aparte"' + (p.cuenta_aparte ? " checked" : "") + '> Va aparte: tiene su propio mínimo y no cuenta para las raciones de la categoría</label>' +
          '<label class="campo">Raciones por unidad<input id="f_rac" type="number" inputmode="decimal" step="0.001" min="0" value="' + (p.raciones_por_unidad || "") + '"></label>' +
          '<label class="campo">Grupo de la cuadrícula<input id="f_grupo" value="' + esc(p.grupo || "") + '"></label>' +
          '<label class="campo-check"><input type="checkbox" id="f_cuartos"' + (p.admite_cuartos ? " checked" : "") + '> Se registra entera, por mitades o por cuartos</label>' +
          '<div class="campo">Temporada<div class="meses">' + MESES.map(function (m, i) {
            return '<button type="button" data-mes="' + (i + 1) + '" class="' + (temporada.indexOf(i + 1) >= 0 ? "activo" : "") + '">' + m + '</button>';
          }).join("") + '</div></div>' +
        '</fieldset>' +
        '<p class="error" id="f_error"></p>' +
        (!nuevo ? '<button type="button" class="boton-peligro ancho" id="btnDesactivar">Desactivar producto</button>' +
                  '<p class="nota">Un producto desactivado desaparece del inventario, de la lista y de la hoja de QR. Su identificador no se reutiliza.</p>' : "") +
      '</form>');

    var cuenta = p.cuenta_por;
    function marcarCuenta() {
      c.querySelectorAll("[data-cuenta]").forEach(function (b) { b.classList.toggle("activo", b.dataset.cuenta === cuenta); });
    }
    marcarCuenta();
    c.querySelectorAll("[data-cuenta]").forEach(function (b) {
      b.addEventListener("click", function () { cuenta = b.dataset.cuenta; marcarCuenta(); });
    });
    c.querySelectorAll("[data-mes]").forEach(function (b) {
      b.addEventListener("click", function () { b.classList.toggle("activo"); });
    });
    function verRaciones() {
      var cat = porId(E.categorias, Number(c.querySelector("#f_cat").value));
      var r = cat.objetivo_medida === "raciones";
      c.querySelector(".solo-raciones").hidden = !r;
      c.querySelector("#campoCuenta").hidden = r || cat.objetivo_medida === "paquetes";   // fruta y verdura: unidades y paquetes (D-38); embutido: paquetes
      c.querySelector("#campoMinimo").hidden = !!cat.objetivo_medida && !(r && c.querySelector("#f_aparte").checked);   // con objetivo, el mínimo va por categoría (D-43)
      c.querySelector("#lblNombreUnidad").hidden = !!cat.objetivo_medida;
      c.querySelector("#lblUpp").hidden = cat.objetivo_medida === "envase" || cat.objetivo_medida === "paquetes";
      c.querySelector("#lblUpp").firstChild.textContent = r ? "Unidades por paquete estándar (solo para calcular raciones)" : "Unidades por paquete (opcional)";
    }
    c.querySelector("#f_cat").addEventListener("change", verRaciones);
    c.querySelector("#f_aparte").addEventListener("change", verRaciones);
    var formas = App.formas(p);
    function marcarFormas() { c.querySelectorAll("[data-formas]").forEach(function (b) { b.classList.toggle("activo", b.dataset.formas === formas); }); }
    marcarFormas();
    c.querySelectorAll("[data-formas]").forEach(function (b) { b.addEventListener("click", function () { formas = b.dataset.formas; marcarFormas(); }); });
    verRaciones();

    function entero(sel) {
      var v = c.querySelector(sel).value.trim();
      return v === "" ? null : Math.max(0, Math.round(Number(v)));
    }

    c.querySelector("#btnGuardar").addEventListener("click", function () {
      var err = c.querySelector("#f_error");
      var nombre = c.querySelector("#f_nombre").value.trim();
      if (!nombre) { err.textContent = "Falta el nombre."; return; }
      var catId = Number(c.querySelector("#f_cat").value);
      var catSel = porId(E.categorias, catId), esRaciones = catSel.objetivo_medida === "raciones";
      var aparte = esRaciones && c.querySelector("#f_aparte").checked, conObjetivo = !!catSel.objetivo_medida && !aparte;
      if (catSel.objetivo_medida === "paquetes") cuenta = "paquetes";
      var datos = {
        nombre: nombre, categoria_id: catId, ubicacion_id: Number(c.querySelector("#f_ubi").value),
        cuenta_por: esRaciones ? "unidades" : cuenta, unidades_por_paquete: entero("#f_upp") || null,
        minimo: conObjetivo ? null : entero("#f_min"), ideal: conObjetivo ? null : entero("#f_ideal"),
        tienda: c.querySelector("#f_tienda").value.trim() || null,
        nombre_unidad: catSel.objetivo_medida ? null : (c.querySelector("#f_nu").value.trim() || null),
        multiplo_compra: Math.max(1, entero("#f_mult") || 1),
        formas: esRaciones ? formas : null, cuenta_aparte: aparte,
        raciones_por_unidad: esRaciones ? (Number(c.querySelector("#f_rac").value) || null) : null,
        grupo: esRaciones ? (c.querySelector("#f_grupo").value.trim() || null) : null,
        admite_cuartos: esRaciones && c.querySelector("#f_cuartos").checked,
        temporada: esRaciones ? Array.prototype.map.call(c.querySelectorAll("[data-mes].activo"), function (b) { return Number(b.dataset.mes); }) : null
      };
      if (datos.temporada && !datos.temporada.length) datos.temporada = null;
      var stockInicial = nuevo ? entero("#f_stock") : 0;
      this.disabled = true;
      var boton = this;
      var op = nuevo ? Datos.crearProducto(datos) : Datos.editarProducto(id, datos);
      op.then(function (prod) {
        if (nuevo && stockInicial > 0) {
          return Datos.registrar({ producto: prod.id, tipo: "compra", cantidad: stockInicial, origen: "ficha" }).then(function () { return prod; });
        }
        return prod;
      }).then(function (prod) {
        return App.recargar().then(function () {
          U.aviso(nuevo ? "Creado " + prod.id + " · " + prod.nombre : "Guardado");
          abrir(prod.id);
        });
      }).catch(function (e) { err.textContent = U.mensajeError(e); boton.disabled = false; });
    });

    var bd = c.querySelector("#btnDesactivar");
    if (bd) bd.addEventListener("click", function () {
      U.abrirHoja('<h2>¿Desactivar ' + esc(p.nombre) + '?</h2><p>Dejará de verse en el inventario, la lista y la hoja de QR.</p>' +
        '<div class="botones"><button class="boton-secundario" data-cerrar>Cancelar</button>' +
        '<button class="boton-peligro" id="ok">Desactivar</button></div>', function (h) {
          h.querySelector("#ok").addEventListener("click", function () {
            Datos.editarProducto(id, { activo: false }).then(function () {
              U.cerrarHoja(); cerrarCapa(); U.aviso("Desactivado"); return App.recargar();
            }).catch(function (e) { U.aviso(U.mensajeError(e)); });
          });
        });
    });
  }

  App.pantallas.ficha = { abrir: abrir, editar: editar, cerrar: cerrarCapa };
})();
