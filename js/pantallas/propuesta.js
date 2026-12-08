// Propuesta de fruta y verdura (T-17, RN-43, RN-47).
// La app propone piezas de temporada hasta llegar al óptimo, variadas y empezando por las que
// más se usan. Se pueden cambiar, quitar y añadir; al guardar pasan a la lista de la compra.
(function () {
  "use strict";
  var E = App.estado, esc = U.esc;
  var capa, cat, faltan, piezas, alTerminar;

  function prod(id) { return E.productos.find(function (p) { return p.id === id; }); }
  function productosCat() { return E.productos.filter(function (p) { return p.categoria_id === cat.id && p.activo !== false && !p.cuenta_aparte; }); }
  function deTemporada(p) { var mes = new Date().getMonth() + 1; return !p.temporada || !p.temporada.length || p.temporada.indexOf(mes) >= 0; }
  // Lo que vale cada pieza propuesta: una unidad o, si solo se compra en paquetes, un paquete (D-44).
  function racUnidad(p) {
    if (App.formas(p) === "paquetes") {
      var g = App.pesoHabitual(p);
      return g ? g / ((cat.gramos_racion) || 150) : (Number(p.raciones_por_unidad) || 1) * (p.unidades_por_paquete || 1);
    }
    return Number(p.raciones_por_unidad) || 1;
  }
  function forma(p, n) { return App.formas(p) === "paquetes" ? (n === 1 ? " paquete" : " paquetes") : ""; }
  function racionesLote(p, e) { return App.racionesLote(p, e); }
  function enCasa() {
    return productosCat().reduce(function (s, p) {
      return s + (p.existencias || []).reduce(function (a, e) { return a + racionesLote(p, e); }, 0);
    }, 0);
  }
  function rac(x) { return fmt(x) + (Math.round(x * 10) / 10 === 1 ? " ración" : " raciones"); }
  function fmt(x) { return String(Math.round(x * 10) / 10).replace(".", ","); }
  function total() { return piezas.reduce(function (s, x) { return s + x.n * racUnidad(prod(x.id)); }, 0); }
  function porUso(a, b) { return (b.veces_usado || 0) - (a.veces_usado || 0) || a.nombre.localeCompare(b.nombre); }

  // Reparto por turnos entre las piezas más usadas para que haya variedad.
  function calcular() {
    var cand = productosCat().filter(deTemporada).sort(porUso).slice(0, 8);
    var n = {}, t = 0, tope = faltan * 1.2, avanza = true;
    while (t < faltan && avanza) {
      avanza = false;
      cand.forEach(function (p) {
        var r = racUnidad(p);
        if (t >= faltan || t + r > tope) return;
        n[p.id] = (n[p.id] || 0) + 1; t += r; avanza = true;
      });
    }
    piezas = cand.filter(function (p) { return n[p.id]; }).map(function (p) { return { id: p.id, n: n[p.id] }; });
  }

  function pintar() {
    var t = total(), fuera = faltan > 0 && Math.abs(t - faltan) > faltan * 0.2;
    capa.querySelector(".propuesta-resumen").innerHTML =
      (faltan > 0 ? '<div class="resumen-linea"><span>Faltan</span><strong>' + rac(faltan) + '</strong></div>'
        : '<p class="gris">Ya tenéis el óptimo de ' + esc(cat.nombre.toLowerCase()) + '. Si queréis comprar más, añade piezas con +.</p>') +
      '<div class="resumen-linea"><span>Con esta propuesta</span><strong>' + rac(t) + '</strong></div>' +
      (fuera ? '<p class="aviso-lista">' + (t > faltan ? "Te pasas" : "Te quedas corto") + ' en más de un 20 % (lo razonable es entre ' +
        fmt(Math.ceil(faltan * 0.8)) + ' y ' + fmt(Math.floor(faltan * 1.2)) + ').</p>' : "") +
      '<button class="boton-principal" id="guardarPropuesta"' + (piezas.length ? "" : " disabled") + '>Guardar en la lista</button>';
    capa.querySelector("#guardarPropuesta").addEventListener("click", guardar);
    capa.querySelector(".filas").innerHTML = piezas.map(function (x) {
      var p = prod(x.id);
      return '<li class="linea">' + Iconos.html(p) +
        '<div class="linea-texto"><span class="fila-nombre">' + esc(p.nombre) + '</span><span class="fila-detalle">' +
        rac(x.n * racUnidad(p)) + '</span></div>' +
        '<div class="linea-cantidad"><button class="signo" data-signo="-" data-menos="' + esc(p.id) + '" aria-label="Menos"></button>' +
        '<span>' + x.n + forma(p, x.n) + '</span><button class="signo" data-signo="+" data-mas="' + esc(p.id) + '" aria-label="Más"></button></div>' +
        '<button class="quitar" data-quitar="' + esc(p.id) + '" aria-label="Quitar">×</button></li>';
    }).join("") || '<li class="vacio">No hay piezas. Añade alguna.</li>';
  }

  function anadirPieza() {
    var usados = piezas.map(function (x) { return x.id; });
    var ls = productosCat().filter(function (p) { return usados.indexOf(p.id) < 0; })
      .sort(function (a, b) { return (deTemporada(b) - deTemporada(a)) || porUso(a, b); });
    U.abrirHoja('<h2>Añadir pieza</h2><div class="segmentos vertical lista-piezas">' + ls.map(function (p) {
      return '<button data-p="' + esc(p.id) + '">' + esc(p.nombre) + (deTemporada(p) ? "" : ' <span class="gris">· fuera de temporada</span>') + '</button>';
    }).join("") + '</div><div class="botones"><button class="boton-secundario" data-cerrar>Cancelar</button></div>', function (h) {
      h.querySelector(".lista-piezas").addEventListener("click", function (ev) {
        var b = ev.target.closest("[data-p]");
        if (!b) return;
        piezas.push({ id: b.dataset.p, n: 1 });
        U.cerrarHoja(); pintar();
      });
    });
  }

  function guardar() {
    var b = capa.querySelector("#guardarPropuesta");
    b.disabled = true;
    Datos.guardarPropuesta(cat.id, piezas.map(function (x) { return { producto: x.id, cantidad: x.n }; }))
      .then(function () { U.aviso("Propuesta guardada en la lista"); cerrar(); if (alTerminar) alTerminar(); })
      .catch(function (e) { b.disabled = false; U.aviso(U.mensajeError(e)); });
  }

  function abrir(categoria, cantidad, despues) {
    cat = categoria; alTerminar = despues;
    var opt = cat.objetivo_optimo || Math.max(cat.objetivo_minimo || 0, 1);
    faltan = cantidad || Math.max(0, Math.ceil(opt - enCasa()));
    calcular();
    if (capa) capa.remove();
    capa = document.createElement("div");
    capa.className = "capa propuesta";
    capa.innerHTML =
      '<header class="cabecera"><button class="boton-texto" id="cerrarPropuesta">‹ Volver</button>' +
      '<h1 class="titulo-pequeno">Propuesta · ' + esc(cat.nombre) + '</h1>' +
      '<button class="boton-mas signo" data-signo="+" id="anadirPieza" aria-label="Añadir pieza"></button></header>' +
      '<p class="gris propuesta-nota">Piezas de temporada, empezando por las que más usáis. Cambia lo que quieras.</p>' +
      '<ul class="filas"></ul><div class="cuadricula-resumen propuesta-resumen"></div>';
    document.body.appendChild(capa);
    capa.querySelector("#cerrarPropuesta").addEventListener("click", cerrar);
    capa.querySelector("#anadirPieza").addEventListener("click", anadirPieza);
    capa.querySelector(".filas").addEventListener("click", function (ev) {
      var b = ev.target.closest("button");
      if (!b) return;
      var id = b.dataset.mas || b.dataset.menos || b.dataset.quitar;
      var x = piezas.find(function (y) { return y.id === id; });
      if (!x) return;
      if (b.dataset.mas) x.n++;
      if (b.dataset.menos) x.n = Math.max(1, x.n - 1);
      if (b.dataset.quitar) piezas.splice(piezas.indexOf(x), 1);
      pintar();
    });
    pintar();
  }

  function cerrar() { if (capa) capa.remove(); capa = null; }

  App.propuesta = { abrir: abrir, cerrar: cerrar };
})();
