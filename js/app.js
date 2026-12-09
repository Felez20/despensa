// Arranque de la app: estado compartido, entrar y navegación entre secciones.
// Las pantallas (js/pantallas/*.js) se registran en App.pantallas.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };

  var App = window.App = {
    estado: { productos: [], categorias: [], ubicaciones: [] },
    pantallas: {},
    usuario: "",
    estadoConexion: "",
    actual: "panel",

    // Vuelve a leer todo de la base de datos y repinta la sección visible.
    recargar: function () {
      return Promise.all([Datos.productos(), Datos.categorias(), Datos.ubicaciones()]).then(function (r) {
        App.estado.productos = r[0];
        App.estado.categorias = r[1];
        App.estado.ubicaciones = r[2];
        App.estadoConexion = "Conectado · " + r[0].length + " productos, " + r[1].length + " categorías, " + r[2].length + " ubicaciones.";
        pintarActual();
        pintarCaducidad();
        if (App.caducidades) App.caducidades.pintar();
      }).catch(function (e) {
        App.estadoConexion = "Sin conexión con la base de datos (" + U.mensajeError(e) + ").";
        pintarActual();
      });
    },

    esRaciones: function (p) {
      var c = App.estado.categorias.find(function (x) { return x.id === p.categoria_id; });
      return !!c && c.objetivo_medida === "raciones";
    },

    categoria: function (p) {
      return App.estado.categorias.find(function (x) { return x.id === p.categoria_id; }) || null;
    },
    // Carne y queso (D-43): cada paquete o unidad vale las raciones (o cuñas) que lleva su
    // código de barras; el mínimo, el ideal y la lista van por categoría.
    esEnvase: function (p) { var c = App.categoria(p); return !!c && c.objetivo_medida === "envase"; },
    // Embutido (D-43): stock, mínimo, ideal y lista en paquetes, por categoría.
    esPaquetesCat: function (p) { var c = App.categoria(p); return !!c && c.objetivo_medida === "paquetes"; },
    // Nombre de la medida de la categoría: raciones, cuñas, paquetes.
    unidadObjetivo: function (c, n) {
      var u = (c && c.objetivo_unidad) || "raciones";
      if (n === 1) u = u === "cuñas" ? "cuña" : u === "paquetes" ? "paquete" : "ración";
      return u;
    },
    // Fruta y verdura (D-44): cómo se compra cada pieza: 'unidades', 'paquetes' o 'ambos'.
    formas: function (p) { return p.formas || "ambos"; },
    // Raciones de un lote de fruta o verdura: el paquete con peso cuenta peso ÷ gramos por ración.
    racionesLote: function (p, e) {
      if (e.formato === "paquete" && e.peso_paquete) {
        var c = App.categoria(p);
        return e.cantidad * e.peso_paquete / ((c && c.gramos_racion) || 150);
      }
      var r = (p.raciones_por_unidad || 0) * e.cantidad * (e.formato === "paquete" ? (p.unidades_por_paquete || 1) : 1);
      return p.admite_cuartos ? r / 4 : r;
    },
    // Peso del último paquete que entró, para proponerlo.
    pesoHabitual: function (p) {
      return (p.existencias || []).map(function (x) { return x.peso_paquete; }).filter(Boolean)[0] || null;
    },
    // Pregunta el peso de un paquete de fruta o verdura (en gramos).
    pedirPeso: function (p, inicial, listo) {
      U.abrirHoja('<h2>' + U.esc(p.nombre) + ' · paquete</h2>' +
        '<label class="campo">Peso del paquete (gramos)<input id="peso" type="number" inputmode="numeric" min="1" value="' + (inicial || "") + '" placeholder="Por ejemplo, 500"></label>' +
        '<p class="nota">Sirve para calcular las raciones. Se guarda en su código de barras, si lo tiene.</p><p class="error"></p>' +
        '<div class="botones"><button class="boton-secundario" data-cerrar>Cancelar</button><button class="boton-principal" id="okPeso">Aceptar</button></div>', function (h) {
          var i = h.querySelector("#peso");
          setTimeout(function () { i.focus(); }, 50);
          h.querySelector("#okPeso").addEventListener("click", function () {
            var g = Math.round(Number(i.value));
            if (!(g > 0)) { h.querySelector(".error").textContent = "Escribe el peso en gramos."; return; }
            U.cerrarHoja(); listo(g);
          });
        });
    },
    // Formato del lote al dar entrada a carne, queso o embutido.
    formatoEnvase: function (p) { return p.cuenta_por === "paquetes" || App.esPaquetesCat(p) ? "paquete" : "unidad"; }
  };

  function pintarActual() {
    var p = App.pantallas[App.actual];
    if (p && p.pintar) p.pintar();
  }

  // «Caducidad» en rojo si algún lote fresco caduca en 3 días o menos (RN-27).
  function pintarCaducidad() {
    var alerta = App.estado.productos.some(U.caducaPronto);
    var el = $("avisoCaducidad");
    if (el) el.classList.toggle("alerta", alerta);
  }

  App.ir = function (s) { ir(s); };
  function ir(seccion) {
    var antes = App.pantallas[App.actual];
    if (antes && antes.ocultar && seccion !== App.actual) antes.ocultar();
    App.actual = seccion;
    document.querySelectorAll(".seccion").forEach(function (s) { s.hidden = s.id !== seccion; });
    document.querySelectorAll(".barra button").forEach(function (x) { x.classList.toggle("activo", x.dataset.ir === seccion); });
    if (App.pantallas.ficha) App.pantallas.ficha.cerrar();
    var p = App.pantallas[seccion];
    if (p && p.mostrar) p.mostrar();
    pintarActual();
  }

  var montado = false;
  function mostrar(sesion) {
    $("entrar").hidden = !!sesion;
    $("app").hidden = !sesion;
    if (!sesion) return;
    App.usuario = sesion.user.email;
    if (!montado) {
      montado = true;
      Object.keys(App.pantallas).forEach(function (k) {
        var el = $(k);
        if (el && App.pantallas[k].montar) App.pantallas[k].montar(el);
      });
    }
    App.recargar();
    var p = App.pantallas[App.actual];
    if (p && p.mostrar) p.mostrar();
  }

  // Entrar
  $("formEntrar").addEventListener("submit", function (ev) {
    ev.preventDefault();
    $("errorEntrar").textContent = "";
    Datos.entrar($("correo").value.trim(), $("clave").value).catch(function () {
      $("errorEntrar").textContent = "Correo o contraseña incorrectos.";
    });
  });

  document.querySelectorAll(".barra button").forEach(function (b) {
    b.addEventListener("click", function () { ir(b.dataset.ir); });
  });

  // Al volver a la app (por ejemplo, desde otra pestaña o desde el iPad) se recargan los datos.
  // La cámara se apaga cuando la app no se ve, para ahorrar batería.
  document.addEventListener("visibilitychange", function () {
    var p = App.pantallas[App.actual];
    if (document.hidden) { if (p && p.ocultar) p.ocultar(); return; }
    if (!$("app").hidden) { App.recargar(); if (p && p.mostrar) p.mostrar(); }
  });

  // Se arranca cuando todos los scripts de pantallas se han cargado.
  window.addEventListener("DOMContentLoaded", function () {
    Datos.alCambiarSesion(mostrar);
    Datos.sesion().then(mostrar);
  });
})();
