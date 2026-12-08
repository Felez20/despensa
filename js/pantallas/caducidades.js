// Pantalla de caducidades (RN-28): todos los lotes con fecha, del más próximo al más lejano.
// Rojo: 3 días o menos (o ya caducado). Amarillo: 8 días o menos. Negro: el resto.
(function () {
  "use strict";
  var esc = U.esc;
  var capa;

  function cuando(d) {
    if (d < -1) return "caducó hace " + (-d) + " días";
    if (d === -1) return "caducó ayer";
    if (d === 0) return "caduca hoy";
    if (d === 1) return "mañana";
    return "en " + d + " días";
  }

  function lotes() {
    var r = [];
    App.estado.productos.forEach(function (p) {
      (p.existencias || []).forEach(function (e) {
        if (e.caducidad && e.cantidad > 0) r.push({ p: p, e: e, d: U.diasHasta(e.caducidad) });
      });
    });
    return r.sort(function (a, b) { return a.d - b.d || a.p.nombre.localeCompare(b.p.nombre); });
  }

  function pintar() {
    if (!capa) return;
    var ls = lotes();
    capa.querySelector(".filas").innerHTML = ls.map(function (x) {
      var clase = x.d <= 3 ? "rojo" : x.d <= 8 ? "amarillo" : "";
      return '<li class="fila ' + clase + '">' +
        '<button class="fila-principal" data-ficha="' + esc(x.p.id) + '">' +
          '<span class="fila-nombre">' + esc(x.p.nombre) + ' · ' + U.cantidad(x.p, x.e.cantidad) + '</span>' +
          '<span class="fila-detalle">' + U.fecha(x.e.caducidad) + ' · ' + cuando(x.d) + '</span>' +
        '</button>' +
      '</li>';
    }).join("") || '<li class="vacio">No hay ningún producto con fecha de caducidad.</li>';
  }

  function abrir() {
    cerrar();
    capa = document.createElement("div");
    capa.className = "capa caducidades";
    capa.innerHTML =
      '<header class="cabecera"><button class="boton-texto" id="cerrarCad">‹ Volver</button>' +
      '<h1 class="titulo-pequeno">Caducidades</h1><span></span></header>' +
      '<ul class="filas compacta"></ul>';
    document.body.appendChild(capa);
    capa.querySelector("#cerrarCad").addEventListener("click", cerrar);
    capa.querySelector(".filas").addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-ficha]");
      if (b) App.pantallas.ficha.abrir(b.dataset.ficha);
    });
    pintar();
  }
  function cerrar() { if (capa) capa.remove(); capa = null; }

  App.caducidades = { abrir: abrir, cerrar: cerrar, pintar: pintar };
})();
