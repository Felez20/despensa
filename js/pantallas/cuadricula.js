// Cuadrícula de fruta y verdura (T-14, UX_UI §9, D-34, D-38).
// Sobre todo para restar: cada toque quita una pieza; al confirmar se registran todos los movimientos.
(function () {
  "use strict";
  var E = App.estado, esc = U.esc;
  var GRUPOS = ["Cítricos, manzana y pera", "De hueso", "Melón, sandía e higos", "Frutos rojos y uvas", "Tropicales y de otoño",
                "Ensalada", "Hoja verde y coles", "Huerta: tomate, pimiento y calabacín", "Raíces, puerros y cebolletas",
                "Cardo, alcachofa, espárragos y setas", "Guisantes, habas y maíz"];

  var capa, cat, modo, verTodas, sel, historial;

  function racionesLote(p, e) { return App.racionesLote(p, e); }
  function racionesPaso(p, formato, n, peso) { return App.racionesLote(p, { formato: formato, cantidad: n, peso_paquete: peso }); }
  function productosCat() { return E.productos.filter(function (p) { return p.categoria_id === cat.id; }); }
  // Para el objetivo de la categoría no cuentan las piezas «aparte» (tomate, aguacate; D-44).
  function cuentanCat() { return productosCat().filter(function (p) { return !p.cuenta_aparte; }); }
  function racionesEnCasa() {
    return cuentanCat().reduce(function (s, p) {
      return s + (p.existencias || []).reduce(function (a, e) { return a + racionesLote(p, e); }, 0);
    }, 0);
  }
  function disponible(p, formato, lote) {
    return (p.existencias || []).filter(function (e) {
      return (lote ? e.id === lote : true) && (!formato || e.formato === formato);
    }).reduce(function (a, e) { return a + e.cantidad; }, 0);
  }
  function redondear(x) { return Math.round(x * 10) / 10; }
  function fmtRac(x) { return String(redondear(x)).replace(".", ","); }

  // ---------- Pintar ----------
  function visibles() {
    var mes = new Date().getMonth() + 1;
    return productosCat().filter(function (p) {
      if (modo === "-") return U.stock(p).total > 0;
      return verTodas || !p.temporada || p.temporada.indexOf(mes) >= 0 || U.stock(p).total > 0;
    });
  }

  function pintar() {
    var lista = visibles();
    var porGrupo = {};
    lista.forEach(function (p) { var g = p.grupo || "Otras"; (porGrupo[g] = porGrupo[g] || []).push(p); });
    var orden = Object.keys(porGrupo).sort(function (a, b) {
      var ia = GRUPOS.indexOf(a), ib = GRUPOS.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
    });
    var html = orden.map(function (g) {
      var items = porGrupo[g].sort(function (a, b) { return (b.veces_usado || 0) - (a.veces_usado || 0) || a.nombre.localeCompare(b.nombre); });
      return '<h3 class="grupo">' + esc(g) + '</h3><div class="rejilla">' + items.map(casilla).join("") + '</div>';
    }).join("");
    capa.querySelector(".cuadricula-cuerpo").innerHTML = html ||
      '<p class="vacio">' + (modo === "-" ? "No hay " + esc(cat.nombre.toLowerCase()) + " en casa. Cambia a modo + para añadir." : "Nada de temporada. Pulsa «Ver todas».") + '</p>';
    pintarResumen();
  }

  function casilla(p) {
    var s = sel[p.id], st = U.stock(p);
    var hay = st.paquetes && st.unidades ? st.paquetes + " paq. · " + U.cantidad(p, st.unidades)
            : st.paquetes ? st.paquetes + (st.paquetes === 1 ? " paq." : " paq.") : U.cantidad(p, st.unidades);
    var rac = (p.existencias || []).reduce(function (a, e) { return a + racionesLote(p, e); }, 0);
    var insignia = s && s.n ? '<span class="insignia">' + modo + U.cantidad(p, s.n) + (s.formato === "paquete" ? " paq." : "") + '</span>' +
                              '<span class="deshacer" data-deshacer="' + esc(p.id) + '" role="button" aria-label="Deshacer">↺</span>' : "";
    return '<button class="casilla' + (s && s.n ? " marcada" : "") + '" data-p="' + esc(p.id) + '">' + insignia +
      Iconos.html(p) + '<span class="casilla-nombre">' + esc(p.nombre) + '</span>' +
      '<span class="casilla-info">' + (st.total ? "Hay " + hay + " · " + fmtRac(rac) + " rac." : "No hay") + '</span></button>';
  }

  function totalSeleccion() {
    var piezas = 0, rac = 0;
    Object.keys(sel).forEach(function (id) {
      var s = sel[id]; if (!s.n) return;
      var p = E.productos.find(function (x) { return x.id === id; });
      piezas += s.pasos.length;            // cada toque es una pieza (o un paquete)
      if (!p.cuenta_aparte) rac += racionesPaso(p, s.formato, s.n, s.peso);
    });
    return { piezas: piezas, rac: rac };
  }

  function pintarResumen() {
    var antes = racionesEnCasa(), t = totalSeleccion();
    var despues = modo === "-" ? Math.max(0, antes - t.rac) : antes + t.rac;
    var min = cat.objetivo_minimo || 0, opt = cat.objetivo_optimo || Math.max(min, 1);
    var pct = Math.min(100, (despues / Math.max(opt, 1)) * 100), pctMin = Math.min(100, (min / Math.max(opt, 1)) * 100);
    var aviso = modo === "-" && t.piezas && despues <= min && antes > min ? '<p class="aviso-lista">Bajará al mínimo: entrará en la lista de la compra.</p>' : "";
    capa.querySelector(".cuadricula-resumen").innerHTML =
      '<div class="resumen-linea"><span>En casa: ' + fmtRac(antes) + ' rac.' + (t.piezas ? ' → <strong>' + fmtRac(despues) + '</strong>' : "") + '</span>' +
      '<span class="gris">mín. ' + min + ' · ópt. ' + opt + '</span></div>' +
      '<div class="barra-raciones"><div style="width:' + pct + '%"></div><i style="left:' + pctMin + '%"></i></div>' + aviso +
      '<button class="boton-principal" id="confirmar"' + (t.piezas ? "" : " disabled") + '>' +
        (t.piezas ? (modo === "-" ? "Quitar " : "Añadir ") + t.piezas + (t.piezas === 1 ? " pieza" : " piezas") + " · " + fmtRac(t.rac) + " rac." : "Toca las piezas") + '</button>';
    capa.querySelector("#confirmar").addEventListener("click", confirmar);
  }

  // ---------- Tocar una pieza ----------
  function tocar(p) {
    var s = sel[p.id];
    if (s && s.n) return sumar(p, s.formato, s.lote, s.peso);
    elegirForma(p, function (formato, lote, peso) { sumar(p, formato, lote, peso); });
  }

  // Decide de qué se resta (o qué se añade): paquete o unidades y, si hace falta, de qué lote (RN-25, D-38).
  function elegirForma(p, listo) {
    if (modo === "+") {
      // Como diga la ficha (D-44); el paquete pide su peso.
      var conPeso = function () { App.pedirPeso(p, App.pesoHabitual(p), function (g) { listo("paquete", null, g); }); };
      var formas = App.formas(p);
      if (formas === "unidades") return listo("unidad", null);
      if (formas === "paquetes") return conPeso();
      return preguntar(p, [{ t: "Unidades", f: "unidad" }, { t: "Paquetes", f: "paquete" }], function (f) {
        if (f === "paquete") conPeso(); else listo("unidad", null);
      });
    }
    var lotes = (p.existencias || []).filter(function (e) { return e.cantidad > 0; });
    if (lotes.length === 1) return listo(lotes[0].formato, lotes[0].id, lotes[0].peso_paquete);
    preguntar(p, lotes.map(function (e) {
      var t = U.cantidad(p, e.cantidad) + " " + (e.formato === "paquete" ? (e.cantidad === 1 ? "paquete" : "paquetes") : "unidades");
      if (e.zona === "congelado") t += " · congelado";
      if (e.caducidad) t += " · caduca el " + U.fecha(e.caducidad);
      return { t: t, f: e.formato, l: e.id, g: e.peso_paquete };
    }), listo);
  }

  function preguntar(p, opciones, listo) {
    U.abrirHoja('<h2>' + esc(p.nombre) + '</h2><p>' + (modo === "-" ? "¿De cuál quitas?" : "¿Cómo lo añades?") + '</p>' +
      '<div class="segmentos vertical grandes">' + opciones.map(function (o, i) { return '<button data-i="' + i + '">' + esc(o.t) + '</button>'; }).join("") + '</div>' +
      '<div class="botones"><button class="boton-secundario" data-cerrar>Cancelar</button></div>', function (h) {
        h.querySelectorAll("[data-i]").forEach(function (b) {
          b.addEventListener("click", function () { var o = opciones[Number(b.dataset.i)]; U.cerrarHoja(); listo(o.f, o.l || null, o.g || null); });
        });
      });
  }

  // Suma un paso. Las piezas grandes preguntan entera, media o un cuarto (RN-09).
  function sumar(p, formato, lote, peso) {
    if (p.admite_cuartos && formato === "unidad") {
      var max = modo === "-" ? disponible(p, formato, lote) - ((sel[p.id] && sel[p.id].n) || 0) : 99;
      var ops = [{ t: "Entera", q: 4 }, { t: "½", q: 2 }, { t: "¼", q: 1 }].filter(function (o) { return o.q <= max; });
      if (!ops.length) return;
      U.abrirHoja('<h2>' + esc(p.nombre) + '</h2><div class="segmentos grandes">' +
        ops.map(function (o) { return '<button data-q="' + o.q + '">' + o.t + '</button>'; }).join("") + '</div>' +
        '<div class="botones"><button class="boton-secundario" data-cerrar>Cancelar</button></div>', function (h) {
          h.querySelectorAll("[data-q]").forEach(function (b) {
            b.addEventListener("click", function () { U.cerrarHoja(); paso(p, formato, lote, Number(b.dataset.q), peso); });
          });
        });
      return;
    }
    paso(p, formato, lote, 1, peso);
  }

  function paso(p, formato, lote, n, peso) {
    var s = sel[p.id] || (sel[p.id] = { formato: formato, lote: lote, peso: peso || null, n: 0, pasos: [] });
    if (modo === "-" && s.n + n > disponible(p, formato, lote)) { U.aviso("No hay más " + p.nombre.toLowerCase()); return; }
    s.n += n; s.pasos.push(n);
    pintar();
  }

  function deshacer(id) {
    var s = sel[id];
    if (!s || !s.pasos.length) return;
    s.n -= s.pasos.pop();
    if (!s.n) delete sel[id];
    pintar();
  }

  // ---------- Confirmar ----------
  function confirmar() {
    var boton = capa.querySelector("#confirmar");
    boton.disabled = true;
    var ids = Object.keys(sel).filter(function (id) { return sel[id].n; });
    var cadena = Promise.resolve();
    ids.forEach(function (id) {
      var s = sel[id];
      cadena = cadena.then(function () {
        return Datos.registrar({
          producto: id, tipo: modo === "-" ? "consumo" : "compra", cantidad: s.n,
          formato: s.formato, lote: modo === "-" ? s.lote : null, zona: modo === "+" ? "fresco" : null,
          origen: "qr", codigo: cat.qr_id, peso: modo === "+" ? s.peso : null
        }).then(function () { delete sel[id]; });
      });
    });
    cadena.then(function () {
      U.aviso(modo === "-" ? "Quitado" : "Añadido");
      modo = "-";                                   // tras confirmar, vuelve a modo − (UX_UI §9)
      return App.recargar();
    }).then(function () { if (capa) { pintarModo(); pintar(); } })
      .catch(function (e) { U.aviso(U.mensajeError(e)); App.recargar().then(function () { if (capa) pintar(); }); });
  }

  function pintarModo() {
    var b = capa.querySelector("#modoCuadricula");
    b.textContent = modo === "-" ? "Modo −" : "Modo +";
    b.classList.toggle("mas", modo === "+");
    capa.querySelector("#verTodas").hidden = modo === "-";
    capa.querySelector("#verTodas").textContent = verTodas ? "Solo de temporada" : "Ver todas";
  }

  // ---------- Abrir ----------
  function abrir(categoria) {
    cat = categoria; modo = "-"; verTodas = false; sel = {};
    if (capa) capa.remove();
    capa = document.createElement("div");
    capa.className = "capa cuadricula";
    capa.innerHTML =
      '<header class="cabecera"><button class="boton-texto" id="cerrarCuadricula">‹ Volver</button>' +
      '<h1 class="titulo-pequeno">' + esc(cat.nombre) + '</h1>' +
      '<button class="boton-modo" id="modoCuadricula">Modo −</button></header>' +
      '<button class="boton-texto ver-todas" id="verTodas" hidden>Ver todas</button>' +
      '<div class="cuadricula-cuerpo"></div>' +
      '<div class="cuadricula-resumen"></div>';
    document.body.appendChild(capa);
    capa.querySelector("#cerrarCuadricula").addEventListener("click", cerrar);
    capa.querySelector("#modoCuadricula").addEventListener("click", function () {
      modo = modo === "-" ? "+" : "-"; sel = {}; pintarModo(); pintar();
    });
    capa.querySelector("#verTodas").addEventListener("click", function () { verTodas = !verTodas; pintarModo(); pintar(); });
    capa.querySelector(".cuadricula-cuerpo").addEventListener("click", function (ev) {
      var d = ev.target.closest("[data-deshacer]");
      if (d) { ev.stopPropagation(); deshacer(d.dataset.deshacer); return; }
      var b = ev.target.closest("[data-p]");
      if (b) tocar(E.productos.find(function (p) { return p.id === b.dataset.p; }));
    });
    pintarModo();
    pintar();
  }

  function cerrar() { if (capa) capa.remove(); capa = null; }

  App.cuadricula = { abrir: abrir, cerrar: cerrar };
})();
