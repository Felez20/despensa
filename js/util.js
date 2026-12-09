// Utilidades compartidas por las pantallas: textos, cantidades, fechas y la hoja inferior.
(function () {
  "use strict";

  function esc(t) {
    return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // Cantidad en pantalla. Los productos con cuartos se guardan en cuartos (RN-09): 6 → «1½».
  function cantidad(p, n) {
    if (!p.admite_cuartos) return String(n);
    var enteras = Math.floor(n / 4), resto = n % 4;
    var frac = ["", "¼", "½", "¾"][resto];
    if (!enteras && frac) return frac;
    return enteras + frac;
  }

  function stock(p) {
    var fresco = 0, congelado = 0, medida = 0, paquetes = 0, unidades = 0;
    (p.existencias || []).forEach(function (e) {
      if (e.zona === "fresco") fresco += e.cantidad; else congelado += e.cantidad;
      if (e.formato === "paquete") paquetes += e.cantidad; else unidades += e.cantidad;
      medida += e.cantidad * (e.raciones_por_paquete || 1);
    });
    return { fresco: fresco, congelado: congelado, total: fresco + congelado, medida: medida, paquetes: paquetes, unidades: unidades };
  }

  // Días que faltan hasta una fecha (YYYY-MM-DD), en la hora del dispositivo.
  function diasHasta(fecha) {
    var hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    var f = new Date(fecha + "T00:00:00");
    return Math.round((f - hoy) / 86400000);
  }

  function caducaPronto(p) {
    return (p.existencias || []).some(function (e) {
      return e.zona === "fresco" && e.caducidad && diasHasta(e.caducidad) <= 3;
    });
  }

  // Marca de un lote: la del código de barras con el que entró (D-45).
  function marca(e) { return (e.codigos_barras && e.codigos_barras.marca) || (e.codigo ? "Sin marca" : ""); }

  // Stock por marca: solo si algún lote entró con código de barras. [{ marca, texto }]
  function marcas(p) {
    var ls = p.existencias || [];
    if (!ls.some(function (e) { return e.codigo; })) return [];
    var g = {}, orden = [];
    ls.forEach(function (e) {
      var m = marca(e) || "Sin marca", k = m + "|" + e.formato;
      if (!g[k]) { g[k] = { marca: m, formato: e.formato, n: 0 }; orden.push(k); }
      g[k].n += e.cantidad;
    });
    return orden.map(function (k) { return g[k]; })
      .sort(function (a, b) { return (a.marca === "Sin marca") - (b.marca === "Sin marca") || a.marca.localeCompare(b.marca); })
      .map(function (x) {
        return { marca: x.marca, texto: cantidad(p, x.n) + (x.formato === "paquete" ? (x.n === 1 ? " paquete" : " paquetes") : "") };
      });
  }

  function enMinimo(p) {
    return p.minimo != null && stock(p).medida <= p.minimo;
  }

  function fecha(f) {
    if (!f) return "";
    return new Date(f + "T00:00:00").toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" });
  }

  // ---------- Hoja inferior (sustituye a los diálogos del navegador) ----------
  var fondo, hoja;
  function abrirHoja(html, alMontar) {
    cerrarHoja();
    fondo = document.createElement("div");
    fondo.className = "hoja-fondo";
    hoja = document.createElement("div");
    hoja.className = "hoja";
    hoja.innerHTML = html;
    fondo.addEventListener("click", function (ev) { if (ev.target === fondo) cerrarHoja(); });
    fondo.appendChild(hoja);
    document.body.appendChild(fondo);
    hoja.querySelectorAll("[data-cerrar]").forEach(function (b) { b.addEventListener("click", cerrarHoja); });
    if (alMontar) alMontar(hoja);
    return hoja;
  }
  function cerrarHoja() {
    if (fondo) fondo.remove();
    fondo = hoja = null;
  }

  // Control − número + para cantidades enteras.
  function contador(valor, min) {
    return '<div class="contador" data-min="' + (min == null ? 1 : min) + '">' +
      '<button type="button" data-paso="-1" class="signo" data-signo="-" aria-label="Menos"></button>' +
      '<output>' + valor + '</output>' +
      '<button type="button" data-paso="1" class="signo" data-signo="+" aria-label="Más"></button></div>';
  }
  function activarContadores(raiz) {
    raiz.querySelectorAll(".contador").forEach(function (c) {
      var out = c.querySelector("output"), min = Number(c.dataset.min);
      c.querySelectorAll("button").forEach(function (b) {
        b.addEventListener("click", function () {
          out.textContent = Math.max(min, Number(out.textContent) + Number(b.dataset.paso));
        });
      });
    });
  }
  function valorContador(raiz, sel) {
    return Number(raiz.querySelector(sel + " output").textContent);
  }

  function aviso(texto) {
    var t = document.createElement("div");
    t.className = "tostada";
    t.textContent = texto;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2600);
  }

  function mensajeError(e) {
    var m = (e && (e.message || e.error_description)) || String(e);
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return "Sin conexión. Inténtalo de nuevo.";
    return m;
  }

  window.U = {
    esc: esc, cantidad: cantidad, stock: stock, diasHasta: diasHasta, caducaPronto: caducaPronto,
    enMinimo: enMinimo, marca: marca, marcas: marcas, fecha: fecha, abrirHoja: abrirHoja, cerrarHoja: cerrarHoja,
    contador: contador, activarContadores: activarContadores, valorContador: valorContador,
    aviso: aviso, mensajeError: mensajeError
  };
})();
