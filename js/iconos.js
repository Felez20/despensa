// Dibujo de cada pieza de fruta y verdura (D-35): emoji de Apple o dibujo propio de la carpeta iconos/.
// Si el producto tiene «icono» en su ficha, manda ese. Si no hay nada, se muestra la inicial.
(function () {
  "use strict";
  var MAPA = {
    "sandía": "🍉", "melón piel de sapo": "melon_sapo.svg", "piña": "🍍", "melón cantalupo o galia": "🍈", "uvas": "🍇",
    "fresas o fresones": "🍓", "chirimoya": "chirimoya.svg", "mango (de málaga)": "🥭", "pomelo": "pomelo.svg",
    "membrillo": "membrillo.svg", "granada": "granada.svg", "manzana": "🍎", "pera": "🍐", "naranja": "🍊",
    "melocotón": "🍑", "caqui": "caqui.svg", "nectarina": "nectarina.svg", "aguacate": "🥑", "paraguayo": "paraguayo.svg",
    "plátano de canarias": "🍌", "frambuesas": "frambuesas.svg", "moras": "moras.svg", "arándanos": "🫐",
    "grosellas": "grosellas.svg", "kiwi": "🥝", "mandarina o clementina": "🍊", "higo chumbo": "higo_chumbo.svg",
    "ciruela": "ciruela.svg", "higo": "higo.svg", "breva": "breva.svg", "albaricoque": "albaricoque.svg",
    "níspero": "nispero.svg", "cereza": "🍒",
    "calabaza": "🎃", "col o repollo": "col.svg", "coliflor": "coliflor.svg", "lombarda": "lombarda.svg",
    "acelgas": "acelgas.svg", "cardo": "cardo.svg", "lechuga iceberg": "lechuga_iceberg.svg", "judías verdes": "judias.svg",
    "coles de bruselas": "coles_bruselas.svg", "espinacas": "espinacas.svg", "borraja": "borraja.svg",
    "grelos o berza": "grelos.svg", "romanesco": "romanesco.svg", "apio": "apio.svg", "calçots": "calcots.svg",
    "brócoli": "🥦", "lechuga romana": "🥬", "escarola": "escarola.svg", "espárragos blancos frescos": "esparragos_blancos.svg",
    "berenjena": "🍆", "calabacín": "calabacin.svg", "pepino": "🥒", "boniato": "🍠", "lechuga hoja de roble": "hoja_roble.svg",
    "champiñones": "champinones.svg", "setas": "🍄", "tomate cherry": "tomate_cherry.svg", "pimientos de padrón": "padron.svg",
    "pimiento rojo": "pimiento_rojo.svg", "guisantes frescos": "🫛", "hinojo": "hinojo.svg", "nabo": "nabo.svg",
    "tomate (pera, rama, raf, corazón de buey)": "🍅", "tomate": "🍅", "espárragos trigueros": "trigueros.svg",
    "habas frescas": "habas.svg", "maíz": "🌽", "remolacha": "remolacha.svg", "ensalada de brotes": "brotes.svg",
    "rábanos": "rabanos.svg", "ajos tiernos": "ajos_tiernos.svg", "chirivía": "chirivia.svg",
    "pimiento verde italiano": "pimiento_italiano.svg", "canónigos": "canonigos.svg", "endibia": "endibia.svg",
    "puerro": "puerro.svg", "cogollo de lechuga": "cogollo.svg", "zanahoria": "🥕", "cebolleta": "cebolleta.svg",
    "rúcula": "rucula.svg", "alcachofa": "alcachofa.svg",
    "patatas": "🥔", "cebollas": "🧅", "ajo": "🧄", "limón": "🍋"
  };

  window.Iconos = {
    // Devuelve el HTML del dibujo de un producto.
    html: function (p) {
      var i = p.icono || MAPA[(p.nombre || "").trim().toLowerCase()];
      if (!i) return '<span class="icono inicial">' + U.esc((p.nombre || "?").charAt(0).toUpperCase()) + '</span>';
      if (/\.svg$/.test(i)) return '<img class="icono" src="iconos/' + U.esc(i) + '" alt="">';
      return '<span class="icono emoji">' + i + '</span>';
    },
    nombreArchivo: function (nombre) { return MAPA[(nombre || "").trim().toLowerCase()] || null; }
  };
})();
