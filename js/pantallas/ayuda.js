// Ayuda (petición de Miquel, 8/12): cómo funciona la app y todas sus reglas.
// Se abre desde Ajustes. Cada apartado se despliega al tocarlo.
(function () {
  "use strict";

  var APARTADOS = [
    ["Qué es Despensa",
     "<p>Despensa sabe qué alimentos hay en casa, cuántos quedan y qué hay que comprar. Funciona como el almacén de un hospital: " +
     "cada vez que entra o sale algo se apunta, y cuando algo baja de su mínimo pasa solo a la lista de la compra.</p>" +
     "<p>Los datos se guardan en internet y se ven igual en el iPhone, el iPad y el Mac.</p>"],

    ["Las cuatro pantallas",
     "<ul><li><strong>Panel</strong>: la cámara para escanear. Es lo que más se usa.</li>" +
     "<li><strong>Inventario</strong>: lo que hay en casa (solo lo que tiene stock). Arriba, el <strong>+</strong> registra una entrada a mano y «Nuevo producto» crea uno. Abajo, «Ver productos sin stock».</li>" +
     "<li><strong>Lista</strong>: la lista de la compra, agrupada por tiendas.</li>" +
     "<li><strong>Ajustes</strong>: ubicaciones, categorías y sus objetivos, esta ayuda y la cuenta.</li></ul>"],

    ["Escanear (Panel)",
     "<ul><li>Apunta al código y espera medio segundo: <strong>se registra solo</strong>. No vuelve a contar el mismo código hasta que sale del marco y vuelve a entrar.</li>" +
     "<li>El botón redondo cambia entre <strong>−</strong> (consumir) y <strong>+</strong> (añadir una compra).</li>" +
     "<li>Las flechas ‹ › cambian la cantidad de cada escaneo. Los botones de zoom ayudan con códigos pequeños.</li>" +
     "<li>Lee tres tipos de código: el <strong>QR</strong> de cada producto (DSP-0001…), el QR de <strong>Fruta</strong> o <strong>Verdura</strong> (abre la cuadrícula) y los <strong>códigos de barras</strong> de los envases.</li>" +
     "<li>Si hay de dónde elegir (fresco o congelado, varios lotes, unidades o paquetes), la app pregunta de cuál restar.</li>" +
     "<li>Para deshacer un error, abre la ficha del producto y corrige con − o + (queda apuntado como ajuste).</li></ul>"],

    ["Códigos de barras",
     "<ul><li>La primera vez que escaneas un código de barras, la app pregunta qué producto es (o crea uno nuevo). Open Food Facts sugiere el nombre y la marca.</li>" +
     "<li>Se indica cuánto suma cada escaneo (1, un pack de 6…).</li>" +
     "<li><strong>Carne, pescado y queso</strong>: cuántas raciones (o cuñas) es ese envase.</li>" +
     "<li><strong>Fruta y verdura</strong>: el peso del paquete, para calcular sus raciones.</li>" +
     "<li>Todo eso se guarda en el código: la próxima vez ya no pregunta.</li>" +
     "<li><strong>Stock por marca:</strong> cada entrada escaneada con código de barras recuerda su marca. En el inventario, la flechita junto a la cantidad despliega cuánto hay de cada marca; en la ficha está el apartado «Por marca». Al quitar escaneando un código de barras, se resta de esa marca; con el QR del armario, si hay varias marcas, la app pregunta cuál.</li>" +
     "<li>Al añadir a mano desde el inventario un producto con códigos de barras, eliges la marca. «Marca nueva» te lleva al panel en modo + para escanear su código; el producto ya sale elegido.</li></ul>"],

    ["Fruta y verdura: la cuadrícula",
     "<ul><li>Escanea el QR de Fruta o de Verdura (los de la nevera) y sale una cuadrícula con dibujos.</li>" +
     "<li>En modo <strong>−</strong> solo salen las piezas que hay en casa: cada toque quita una. En modo <strong>+</strong> salen las de temporada («Ver todas» enseña el resto).</li>" +
     "<li>Las piezas grandes (melón, sandía, piña, calabaza, col…) preguntan entera, media o un cuarto.</li>" +
     "<li>Abajo se ven las raciones antes y después y si vas a quedar por debajo del mínimo. Nada se guarda hasta pulsar «Confirmar».</li></ul>"],

    ["Stock: unidades y paquetes",
     "<ul><li><strong>Stock = entradas − salidas ± ajustes</strong>. Cada cambio queda registrado, con quién y cuándo.</li>" +
     "<li>Cada producto se cuenta por <strong>unidades</strong> (latas, botellas, yogures…) o por <strong>paquetes</strong> (arroz, pasta, harina…). Un paquete empezado se resta cuando se acaba.</li>" +
     "<li>«Botellas», «latas», «botes», «cabezas»… son solo el nombre que se muestra: todas cuentan 1.</li>" +
     "<li>Fuera de la fruta y la verdura, una unidad y un paquete valen lo mismo (1). Por ejemplo, el queso tierno: cuña o paquete, 1.</li>" +
     "<li>En la fruta y la verdura, unidades y paquetes se guardan por separado. Cada pieza se compra como diga su ficha: solo por unidades, solo por paquetes o de las dos formas.</li></ul>"],

    ["Mínimo, ideal y lista: por producto",
     "<p>Es la regla de la mayoría de productos (leche, arroz, salsas, especias, vino…).</p>" +
     "<ul><li>Cuando el stock <strong>S</strong> llega al mínimo <strong>m</strong> (S ≤ m), el producto va a la lista con la cantidad <strong>ideal − S</strong>.</li>" +
     "<li><strong>Se compra de N en N</strong>: la cantidad se redondea hacia arriba. Leche, Actimel y huevos van de 6 en 6. Por ejemplo, faltan 4 huevos → «Huevos · 6».</li></ul>"],

    ["Mínimo, ideal y lista: por categoría",
     "<p>En estas categorías el mínimo y el ideal son de la categoría entera. La app suma la medida <strong>M</strong> de todos sus productos y, si M ≤ mínimo, pone en la lista «Categoría · (ideal − M)». Qué comprar exactamente lo decides en la tienda.</p>" +
     "<table class='ayuda-tabla'><tr><th>Categoría</th><th>Medida</th><th>Cuánto vale cada cosa</th></tr>" +
     "<tr><td>Fruta</td><td>raciones</td><td>unidad: según el catálogo (manzana 1, kiwi ½…); paquete: peso ÷ 150 g</td></tr>" +
     "<tr><td>Verdura</td><td>raciones</td><td>unidad: según el catálogo; paquete: peso ÷ gramos por ración de verdura</td></tr>" +
     "<tr><td>Carne</td><td>raciones</td><td>las de su código de barras</td></tr>" +
     "<tr><td>Pescado</td><td>raciones</td><td>las de su código de barras</td></tr>" +
     "<tr><td>Queso</td><td>cuñas</td><td>las de su código de barras</td></tr>" +
     "<tr><td>Embutido</td><td>paquetes</td><td>1 paquete = 1</td></tr></table>" +
     "<p>Los mínimos e ideales de cada categoría se cambian en Ajustes › Categorías.</p>"],

    ["Excepciones",
     "<ul><li><strong>Tomate y aguacate</strong>: van aparte, con su propio mínimo e ideal. No suman raciones de verdura ni de fruta.</li>" +
     "<li><strong>Patatas y cebollas</strong>: tienen su propia categoría, con mínimo propio.</li>" +
     "<li><strong>Quesitos, queso fresco, queso tierno, tranchetes, mozzarella o burrata y queso rallado</strong>: van en Lácteos, con mínimo propio. No cuentan para «Queso».</li>" +
     "<li><strong>Limón, lima, perejil y cilantro</strong>: en Condimentos, con mínimo propio.</li>" +
     "<li>En la ficha de una fruta o verdura, la casilla «Va aparte» convierte cualquier pieza en excepción.</li></ul>"],

    ["La lista de la compra",
     "<ul><li>Está <strong>agrupada por tiendas</strong> (Supermercado, Frutería, Carnicería, Pescadería, Charcutería…). Lo escrito a mano va en «Otros».</li>" +
     "<li>Las líneas aparecen solas al llegar al mínimo, se actualizan mientras consumes y desaparecen solas al volver a tener más del mínimo.</li>" +
     "<li><strong>Círculo</strong>: comprado (se suma al inventario). <strong>− +</strong>: cambia la cantidad. <strong>×</strong>: quitar; si sigue faltando, vuelve al día siguiente.</li>" +
     "<li><strong>+</strong> de arriba: añade un producto o un texto libre (por ejemplo, «pilas»).</li>" +
     "<li><strong>Fruta y Verdura</strong>: al tocar su línea, la app propone piezas de temporada, variadas y empezando por las que más usáis, hasta llegar al ideal. Avisa si te pasas o te quedas corto en más de un 20 %. «Preparar compra» abajo hace lo mismo aunque no se haya llegado al mínimo.</li></ul>"],

    ["Ficha de un producto",
     "<ul><li>Toca un producto en el inventario para ver su stock, sus lotes (fresco o congelado, con caducidad), su reposición, sus códigos de barras y su QR.</li>" +
     "<li><strong>− +</strong> en un lote: corrige errores (ajuste manual).</li>" +
     "<li><strong>Editar</strong>: nombre, categoría, ubicación, tienda, nombre de la unidad, de cuántos en cuántos se compra, mínimo e ideal. En fruta y verdura: cómo se compra, si va aparte, raciones por unidad, cuartos y temporada.</li>" +
     "<li>Un producto no se borra nunca: se desactiva. Su código DSP no se reutiliza.</li></ul>"],

    ["Congelar y caducidades",
     "<ul><li>No compráis congelados (salvo las pizzas, en la categoría Congelados). El botón <strong>Congelar</strong> de la ficha pasa a «congelado» lo que tú congelas: pan, elaboraciones… El stock no cambia; solo se apunta la fecha.</li>" +
     "<li>Si hay fresco y congelado del mismo producto, la app pregunta de cuál restar.</li>" +
     "<li>La palabra <strong>Caducidad</strong> del panel se pone en rojo si algo caduca en 3 días o menos. Tócala para ver todos los lotes con fecha, del más próximo al más lejano: <span style=\"color:#ff3b30\">rojo</span> 3 días o menos, <span style=\"color:#b38600\">amarillo</span> 8 días o menos, negro el resto. Toca uno para abrir su ficha.</li></ul>"],

    ["Etiquetas QR",
     "<ul><li>Las etiquetas son de 70 × 34 mm, 24 por hoja A4. Se imprimen a tamaño real (100 %), sin «Ajustar a la página».</li>" +
     "<li>Cada producto conserva su código para siempre: se pueden imprimir etiquetas nuevas sin cambiar las que ya están pegadas.</li></ul>"]
  ];

  var capa;
  function abrir() {
    cerrar();
    capa = document.createElement("div");
    capa.className = "capa ayuda";
    capa.innerHTML =
      '<header class="cabecera"><button class="boton-texto" id="cerrarAyuda">‹ Volver</button>' +
      '<h1 class="titulo-pequeno">Cómo funciona</h1><span></span></header>' +
      '<div class="ayuda-cuerpo">' + APARTADOS.map(function (a) {
        return '<details><summary>' + a[0] + '</summary><div class="ayuda-texto">' + a[1] + '</div></details>';
      }).join("") + '</div>';
    document.body.appendChild(capa);
    capa.querySelector("#cerrarAyuda").addEventListener("click", cerrar);
  }
  function cerrar() { if (capa) capa.remove(); capa = null; }

  App.ayuda = { abrir: abrir, cerrar: cerrar };
})();
