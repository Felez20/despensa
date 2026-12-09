// Panel (T-10, T-11): cámara, cantidad y modo − / +.
// Se elige cantidad y modo, y al enfocar un código se registra solo (D-41, sustituye a D-21):
// el código tiene que estar quieto dentro del marco medio segundo, para no registrar los QR vecinos al mover el móvil.
(function () {
  "use strict";
  var E = App.estado, esc = U.esc;
  var raiz, escaner;
  var modo = "-", cantidad = 1;
  var esperaMarca = null;    // producto del que se va a escanear una marca nueva (entrada manual)
  var enfocado = null;           // { texto, producto?, tipo } del código dentro del marco
  var bloqueado = null;          // código recién registrado: hay que sacarlo del marco para volver a usarlo
  var ultimo = { texto: null, hora: 0 };
  var ocupado = false;
  var ESPERA = 500;              // ms que el código debe estar dentro del marco antes de registrarse
  var vistoDesde = 0;

  function $(sel) { return raiz.querySelector(sel); }

  // ---------- Qué es lo que se ha leído ----------
  function identificar(texto) {
    if (/^DSP-\d{4,}$/.test(texto)) {
      var p = E.productos.find(function (x) { return x.id === texto; });
      return Promise.resolve(p ? { texto: texto, tipo: "producto", producto: p } : { texto: texto, tipo: "desconocido" });
    }
    if (/^CAT-[A-Z]+$/.test(texto)) {
      var c = E.categorias.find(function (x) { return x.qr_id === texto; });
      return Promise.resolve({ texto: texto, tipo: "categoria", categoria: c });
    }
    if (/^\d{8}$|^\d{13}$/.test(texto)) {
      return Datos.codigoBarras(texto).then(function (cb) {
        var p = cb && E.productos.find(function (x) { return x.id === cb.producto_id; });
        return p ? { texto: texto, tipo: "producto", producto: p, codigo: cb } : { texto: texto, tipo: "codigo_nuevo" };
      });
    }
    return Promise.resolve({ texto: texto, tipo: "desconocido" });
  }

  var leyendo = null;
  function alLeer(texto) {
    if (!texto) {
      if (bloqueado) bloqueado = null;   // el código ha salido del marco
      if (enfocado) { enfocado = null; pintarEnfoque(); }
      return;
    }
    if (texto === bloqueado) return;
    if (enfocado && enfocado.texto === texto) {
      if (!ocupado && !document.querySelector(".hoja") && Date.now() - vistoDesde >= ESPERA) registrarAuto();
      return;
    }
    if (leyendo === texto) return;
    leyendo = texto;
    identificar(texto).then(function (r) {
      leyendo = null;
      enfocado = r;
      vistoDesde = Date.now();
      pintarEnfoque();
    }).catch(function () { leyendo = null; });
  }

  function pintarEnfoque() {
    var marco = $("#marco"), nombre = $("#enfocado");
    marco.classList.toggle("visto", !!enfocado);
    if (!enfocado) { nombre.textContent = ""; actualizarBoton(); return; }
    var t = enfocado.tipo === "producto" ? enfocado.producto.nombre
          : enfocado.tipo === "categoria" ? (enfocado.categoria ? enfocado.categoria.nombre : enfocado.texto)
          : enfocado.tipo === "codigo_nuevo" ? "Código de barras nuevo"
          : "Código desconocido";
    nombre.textContent = t;
    actualizarBoton();
  }

  // ---------- Controles ----------
  function pintarControles() {
    $("#cantidad").textContent = cantidad;
    var b = $("#botonCentral");
    b.dataset.signo = modo;
    b.classList.toggle("mas", modo === "+");
    $("#hueco").classList.toggle("visible", modo === "+");
    actualizarBoton();
  }

  function actualizarBoton() {
    var b = $("#botonCentral");
    b.disabled = false;
    $("#sinConexion").hidden = navigator.onLine;
  }

  function volverANormal() {
    modo = "-"; cantidad = 1;                         // RN-18
    esperaMarca = null;
    $("#cad").value = "";
    pintarControles();
  }

  function tarjeta(texto, extra) {
    var t = $("#tarjeta");
    t.innerHTML = '<strong>' + esc(texto) + '</strong>' + (extra ? '<span>' + esc(extra) + '</span>' : "");
    t.hidden = false;
    clearTimeout(t._temp);
    t._temp = setTimeout(function () { t.hidden = true; }, 2800);
  }

  // ---------- Registrar ----------
  function registrarAuto() {
    if (!navigator.onLine || !enfocado || document.querySelector(".capa")) return;
    bloqueado = enfocado.texto;          // no se repite hasta que el código salga del marco
    pulsar();
  }

  function pulsar() {
    if (!enfocado) return;
    var ahora = Date.now();
    if (enfocado.texto === ultimo.texto && ahora - ultimo.hora < 3000) return;   // RN-19
    var e = enfocado;
    if (e.tipo === "categoria") {
      if (e.categoria) App.cuadricula.abrir(e.categoria);
      else U.aviso("Esta categoría no existe en la despensa.");
      return;
    }
    if (e.tipo === "codigo_nuevo") {
      // Se asigna una vez y se registra con el modo y la cantidad elegidos (RN-50).
      var sug = esperaMarca ? E.productos.find(function (x) { return x.id === esperaMarca; }) : null;
      esperaMarca = null;
      App.codigoNuevo(e.texto, function (prod, cb) {
        enfocado = { texto: e.texto, tipo: "producto", producto: prod, codigo: cb };
        pulsar();
      }, sug);
      return;
    }
    if (e.tipo !== "producto") { U.aviso("Este código no es de la despensa."); return; }

    var p = e.producto;
    var base = {
      producto: p.id,
      tipo: modo === "-" ? "consumo" : "compra",
      cantidad: cantidad * (modo === "+" && e.codigo ? e.codigo.suma_por_escaneo : 1),
      origen: e.codigo ? "codigo_barras" : "qr",
      codigo: e.texto
    };
    if (modo === "+") {
      prepararEntrada(p, e, base);
    } else {
      enviar(p, base);
    }
  }

  // En modo +: zona por defecto según la ubicación; fruta y verdura preguntan unidades o paquetes;
  // carne y queso usan las raciones o cuñas del código de barras (o las preguntan); embutido, paquetes.
  function prepararEntrada(p, e, base) {
    var ubi = E.ubicaciones.find(function (u) { return u.id === p.ubicacion_id; });
    base.zona = ubi && /congel/i.test(ubi.nombre) ? "congelado" : "fresco";
    if (base.zona === "fresco" && $("#cad").value) base.caducidad = $("#cad").value;

    if (App.esRaciones(p)) {
      // Fruta y verdura (D-44): cada pieza se compra como dice su ficha. Un código de barras es
      // siempre un paquete, con el peso guardado en ese código (se pregunta la primera vez).
      var paquete = function (pesoGuardado, alPreguntar) {
        base.formato = "paquete";
        if (pesoGuardado) { base.peso = pesoGuardado; enviar(p, base); return; }
        App.pedirPeso(p, App.pesoHabitual(p), function (g) { base.peso = g; if (alPreguntar) alPreguntar(g); enviar(p, base); });
      };
      if (e.codigo) {
        paquete(e.codigo.peso_gramos, function (g) {
          e.codigo.peso_gramos = g;
          Datos.editarCodigo(e.codigo.codigo, { peso_gramos: g }).catch(function () {});
        });
        return;
      }
      var formas = App.formas(p);
      if (formas === "unidades") { base.formato = "unidad"; enviar(p, base); return; }
      if (formas === "paquetes") { paquete(null); return; }
      U.abrirHoja('<h2>' + esc(p.nombre) + ' · +' + base.cantidad + '</h2><div class="segmentos grandes">' +
        '<button data-f="unidad">Unidades</button><button data-f="paquete">Paquetes</button></div>' +
        '<div class="botones"><button class="boton-secundario" data-cerrar>Cancelar</button></div>', function (h) {
          h.querySelectorAll("[data-f]").forEach(function (b) {
            b.addEventListener("click", function () {
              U.cerrarHoja();
              if (b.dataset.f === "paquete") paquete(null);
              else { base.formato = "unidad"; enviar(p, base); }
            });
          });
        });
      return;
    }
    if (App.esPaquetesCat(p)) base.formato = "paquete";
    if (App.esEnvase(p)) {
      // Carne y queso (D-43): las raciones o cuñas vienen del código de barras; si no, se preguntan.
      base.formato = App.formatoEnvase(p);
      if (e.codigo && e.codigo.raciones) { base.raciones = e.codigo.raciones; enviar(p, base); return; }
      var cat = App.categoria(p), forma = base.formato === "paquete" ? "paquete" : "unidad";
      var previo = (p.existencias || []).map(function (x) { return x.raciones_por_paquete; }).filter(Boolean)[0] || 2;
      U.abrirHoja('<h2>' + esc(p.nombre) + ' · +' + base.cantidad + '</h2>' +
        '<label class="campo">' + (cat.objetivo_unidad === "cuñas" ? "Cuñas" : "Raciones") + ' por ' + forma + U.contador(previo) + '</label>' +
        '<div class="botones"><button class="boton-secundario" data-cerrar>Cancelar</button>' +
        '<button class="boton-principal" id="ok">Añadir</button></div>', function (h) {
          U.activarContadores(h);
          h.querySelector("#ok").addEventListener("click", function () {
            base.raciones = U.valorContador(h, ".contador"); U.cerrarHoja(); enviar(p, base);
          });
        });
      return;
    }
    enviar(p, base);
  }

  function enviar(p, o) {
    ocupado = true; actualizarBoton();
    Datos.registrar(o).then(function (r) {
      ocupado = false;
      ultimo = { texto: o.codigo, hora: Date.now() };
      bloqueado = o.codigo; enfocado = null; pintarEnfoque();      // hay que volver a enfocarlo (RN-19)
      var signo = r.cantidad > 0 ? "+" : "−";
      var forma = o.formato === "paquete" ? (Math.abs(r.cantidad) === 1 ? " paquete" : " paquetes") : "";
      var txt = signo + U.cantidad(p, Math.abs(r.cantidad)) + forma + " · " + p.nombre;
      var extra = (o.tipo === "consumo" ? "Quedan " : "Ahora hay ") + U.cantidad(p, r.quedan);
      if (r.cantidad === 0) { txt = p.nombre; extra = "No quedaba nada que quitar"; }
      if (r.en_lista && o.tipo === "consumo") extra += " · Añadido a la lista";
      tarjeta(txt, extra);
      volverANormal();
      App.recargar();
    }).catch(function (err) {
      ocupado = false; actualizarBoton();
      if (err.hint === "ELEGIR_ZONA") return elegirZona(p, o);
      if (err.hint === "ELEGIR_LOTE") return elegirLote(p, o);
      U.aviso(U.mensajeError(err));
    });
  }

  // Hay en la nevera y en el congelador (RN-24).
  function elegirZona(p, o) {
    U.abrirHoja('<h2>' + esc(p.nombre) + '</h2><p>¿De dónde lo sacas?</p><div class="segmentos grandes">' +
      '<button data-z="fresco">Nevera</button><button data-z="congelado">Congelado</button></div>' +
      '<div class="botones"><button class="boton-secundario" data-cerrar>Cancelar</button></div>', function (h) {
        h.querySelectorAll("[data-z]").forEach(function (b) {
          b.addEventListener("click", function () { U.cerrarHoja(); o.zona = b.dataset.z; enviar(p, o); });
        });
      });
  }

  // Varios lotes: paquete y unidades, o distintas caducidades (RN-25, D-38).
  function elegirLote(p, o) {
    var lotes = (p.existencias || []).filter(function (x) { return !o.zona || x.zona === o.zona; });
    U.abrirHoja('<h2>' + esc(p.nombre) + '</h2><p>¿De cuál quitas?</p><div class="segmentos vertical">' +
      lotes.map(function (x) {
        var forma = x.formato === "paquete" ? (x.cantidad === 1 ? "paquete" : "paquetes") : (App.esRaciones(p) ? "unidades" : "");
        var info = [U.cantidad(p, x.cantidad) + " " + forma];
        if (U.marca(x)) info.unshift(U.marca(x));
        if (x.zona === "congelado") info.push("congelado");
        if (x.caducidad) info.push("caduca el " + U.fecha(x.caducidad));
        if (x.raciones_por_paquete) info.push(x.raciones_por_paquete + " rac./paquete");
        return '<button data-l="' + x.id + '">' + esc(info.join(" · ")) + '</button>';
      }).join("") + '</div><div class="botones"><button class="boton-secundario" data-cerrar>Cancelar</button></div>', function (h) {
        h.querySelectorAll("[data-l]").forEach(function (b) {
          b.addEventListener("click", function () {
            var lote = lotes.find(function (x) { return x.id === Number(b.dataset.l); });
            U.cerrarHoja(); o.lote = lote.id; o.formato = lote.formato; enviar(p, o);
          });
        });
      });
  }

  // ---------- Montaje ----------
  function arrancarCamara() {
    $("#activarCamara").hidden = true;
    escaner.iniciar().catch(function (e) {
      if (e && e.message === "parado") return;
      $("#activarCamara").hidden = false;
      $("#activarCamara").textContent = e && e.name === "NotAllowedError"
        ? "Safari no tiene permiso de cámara. Toca para reintentar." : "Toca para abrir la cámara";
    });
  }

  App.pantallas.panel = {
    montar: function (el) {
      raiz = el;
      el.innerHTML =
        '<header class="cabecera"><h1>Despensa</h1><button id="avisoCaducidad" class="caducidad boton-texto">Caducidad</button></header>' +
        '<div class="panel">' +
          '<div class="visor" id="visor"><video id="video" playsinline muted></video><div id="marco" class="marco"></div>' +
            '<button id="activarCamara" class="activar-camara" hidden>Toca para abrir la cámara</button>' +
            '<div class="zooms"><button data-z="1" class="activo">1×</button><button data-z="2">2×</button><button data-z="3">3×</button></div>' +
          '</div>' +
          '<p class="enfocado" id="enfocado"></p>' +
          '<div class="cantidad-panel"><button id="menos" aria-label="Menos">‹</button><output id="cantidad">1</output><button id="mas" aria-label="Más">›</button></div>' +
          '<div class="modo-panel"><button id="modoIzq" aria-label="Cambiar modo">‹</button>' +
            '<button id="botonCentral" class="boton-central signo" data-signo="-" aria-label="Cambiar entre quitar y añadir"></button>' +
            '<button id="modoDer" aria-label="Cambiar modo">›</button></div>' +
          '<div id="hueco" class="hueco"><label>Caducidad (opcional) <input type="date" id="cad"></label></div>' +
          '<p id="sinConexion" class="sin-conexion" hidden>Sin conexión: puedes consultar, pero no registrar.</p>' +
          '<p class="nota centrada">Enfoca un código y se registra solo.</p>' +
        '</div>' +
        '<div id="tarjeta" class="tarjeta" hidden></div>';

      escaner = new Escaner({ video: $("#video"), marco: $("#marco"), visor: $("#visor") }, alLeer);
      $("#activarCamara").addEventListener("click", arrancarCamara);
      el.querySelectorAll(".zooms button").forEach(function (b) {
        b.addEventListener("click", function () {
          escaner.ponerZoom(Number(b.dataset.z));
          el.querySelectorAll(".zooms button").forEach(function (x) { x.classList.toggle("activo", x === b); });
        });
      });
      $("#menos").addEventListener("click", function () { cantidad = Math.max(1, cantidad - 1); pintarControles(); });
      $("#mas").addEventListener("click", function () { cantidad += 1; pintarControles(); });
      function cambiarModo() { modo = modo === "-" ? "+" : "-"; pintarControles(); }
      $("#modoIzq").addEventListener("click", cambiarModo);
      $("#modoDer").addEventListener("click", cambiarModo);
      $("#botonCentral").addEventListener("click", cambiarModo);   // el botón redondo solo cambia − / +
      $("#avisoCaducidad").addEventListener("click", function () { App.caducidades.abrir(); });
      window.addEventListener("online", actualizarBoton);
      window.addEventListener("offline", actualizarBoton);
      pintarControles();
    },
    mostrar: function () { if (escaner) arrancarCamara(); },
    // Entrada manual con una marca nueva: el panel queda en modo + con la cantidad elegida.
    marcaNueva: function (id, n) {
      App.ir("panel");
      modo = "+"; cantidad = n || 1; esperaMarca = id; pintarControles();
      tarjeta("Escanea el código de barras de la marca nueva", (E.productos.find(function (x) { return x.id === id; }) || {}).nombre || "");
    },
    ocultar: function () { if (escaner) escaner.parar(); },
    pintar: function () { if (raiz) actualizarBoton(); }
  };
})();
