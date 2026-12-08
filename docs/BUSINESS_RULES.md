# Reglas de negocio

Estas reglas mandan sobre cualquier pantalla o dispositivo. La web, el Mudita y la Raspberry Pi las aplicarán igual. Siempre que se pueda, las aplica la propia base de datos, para que ningún dispositivo pueda saltárselas.

Cada regla tiene un código (`RN-xx`) para poder citarla en los requisitos y en las pruebas.

## 1. Productos e identificadores

- **RN-01 · ID fijo.** Cada producto recibe un ID con el formato `DSP-0001`, `DSP-0002`… Lo asigna la base de datos al crearlo y no cambia nunca, aunque cambien el nombre, la categoría o la ubicación.
- **RN-02 · El QR solo lleva el ID.** El QR contiene el texto del ID (por ejemplo `DSP-0042`) y nada más: ni direcciones web ni datos que caduquen. Así lo leen igual el iPhone, el Mudita y el lector de la Raspberry Pi.
- **RN-03 · Los productos no se borran.** Un producto que ya no se usa se **desactiva**: desaparece del inventario, de la lista y de la hoja de QR, pero su ID no se reutiliza nunca.
- **RN-04 · Ubicación fija.** Cada producto tiene una ubicación habitual (por ejemplo «Despensa cocina»). La hoja de QR se agrupa por ubicación.
- **RN-05 · QR de categoría.** Fruta y Verdura tienen además un QR propio de categoría que abre la cuadrícula (ver RN-30). Su formato es `CAT-FRUTA` y `CAT-VERDURA`. Carne, Embutido y Queso no lo necesitan: son categorías cuyos productos se identifican por su código de barras o su QR normal (RN-35 a RN-37b, D-43).

## 2. Cantidades

- **RN-06 · Siempre enteros.** Las cantidades son números enteros. Nunca se usan gramos ni mililitros.
- **RN-07 · Paquetes o unidades.** Cada producto se cuenta de una sola forma: por **paquetes** o por **unidades**. Se elige en su ficha. Excepción: la fruta y la verdura se pueden registrar de las dos formas. El stock se guarda tal cual (paquetes y unidades por separado); se resta lo que se pica y, si hay de los dos, la app pregunta. El paquete estándar solo sirve para calcular raciones (D-38).
- **RN-08 · Granel.** Un producto a granel (arroz, harina…) se cuenta por paquetes y se resta cuando el paquete se acaba.
- **RN-09 · Mitades y cuartos.** Sandía, melones, piña, calabaza, col, lombarda y coliflor se pueden registrar enteras, por mitades o por cuartos. La app las guarda como **cuartos enteros** (media sandía = 2 cuartos; una entera = 4), así que las cuentas siguen siendo enteras. En pantalla se muestran como piezas: «1½ sandías».

## 3. Movimientos

- **RN-10 · Todo cambio es un movimiento.** El stock nunca se escribe directamente. Cada cambio se guarda como un movimiento y la base de datos actualiza las existencias en el mismo paso. Si una de las dos cosas falla, no se guarda ninguna.
- **RN-11 · Tipos de movimiento.** `consumo` (salida), `compra` (entrada), `ajuste` (corrección manual) y `congelar` (paso de fresco a congelado).
- **RN-12 · Qué se anota.** Producto, lote, tipo, cantidad, quién, cuándo y desde qué dispositivo.
- **RN-13 · Sin historial visible.** En la versión 1 los movimientos se guardan pero no se muestran.
- **RN-14 · Sin stock negativo.** Una salida no puede dejar el stock por debajo de 0. Si se intenta quitar más de lo que hay (por ejemplo, hay 2 y se quitan 3), la app quita lo que hay, deja el producto en 0 y lo anota, sin avisar.

## 4. Registrar salidas y entradas (escaneo)

- **RN-15 · Primero la cantidad, después el escaneo.** Antes de escanear se elige el modo (− o +) y la cantidad. Por defecto: modo − y cantidad 1.
- **RN-16 · Se registra al enfocar.** La cámara solo identifica el código que está dentro del marco. Cuando lleva medio segundo quieto dentro, se registra solo, sin pulsar nada (D-41). El botón redondo solo cambia entre − y +.
- **RN-17 · Se registra al momento.** Al enfocar, el movimiento se guarda sin pantalla de confirmación.
- **RN-18 · Vuelta a lo normal.** Tras cada registro, la cantidad vuelve a 1 y el modo vuelve a −.
- **RN-19 · Lecturas dobles.** Después de registrar, el QR deja de estar «enfocado»: hay que volver a enfocarlo para registrar otra vez. Además, si llega el mismo código dos veces en menos de 3 segundos (por ejemplo desde un lector físico), la segunda se ignora.
- **RN-20 · Sin deshacer.** No hay botón de deshacer. Un error se corrige con un **ajuste manual** desde la ficha del producto, que también queda anotado.
- **RN-21 · Dos formas de registrar una entrada.** (a) Con el modo + al escanear. (b) A mano desde el inventario, con el botón «+» de cada producto: se elige cantidad, zona (fresco o congelado) y caducidad opcional. Las dos guardan un movimiento `compra`, igual que al marcar «Comprado» en la lista. No hay que confundirlas con el **ajuste manual** de la ficha (RN-20), que sirve para corregir errores.

## 5. Fresco y congelado

- **RN-22 · Lotes.** Las existencias de un producto se guardan por lotes: cada lote tiene zona (fresco o congelado), cantidad, caducidad opcional y, si está congelado, fecha de congelación.
- **RN-23 · Congelar.** Desde la ficha se puede pasar una parte del stock fresco a congelado. Se anota la fecha de congelación. Lo congelado no tiene caducidad.
- **RN-24 · Elegir zona al sacar.** Si un producto tiene stock fresco y congelado, al pulsar − la app pregunta «Nevera» o «Congelado». Si solo tiene en una zona, resta de esa sin preguntar.
- **RN-25 · Varios lotes: la app pregunta.** Si un producto tiene varios lotes en la misma zona (por ejemplo, dos paquetes de carne o dos yogures con distinta caducidad), al quitar la app pregunta siempre de cuál, mostrando su caducidad o sus raciones. Si solo hay un lote, no pregunta.

## 6. Caducidad

- **RN-26 · Caducidad opcional.** Solo se pide al registrar una entrada (con + o a mano desde el inventario), y no es obligatoria. Al marcar «Comprado» en la lista no se pide.
- **RN-27 · Aviso en el panel.** Arriba a la derecha del panel aparece la palabra **«Caducidad»**: en **rojo** si algún lote fresco caduca en 3 días o menos (o ya ha caducado); en **gris** si no. No dice cuál.
- **RN-28 · Pantalla de caducidades.** Lista todos los lotes con fecha, ordenados de la más próxima a la más lejana: **rojo** si faltan 3 días o menos, **amarillo** si faltan 8 o menos y **negro** el resto.
- **RN-29 · Sin notificaciones.** En la versión 1 no se envían avisos al móvil.

## 7. Fruta, verdura, carne, embutido y queso

- **RN-30 · Productos propios con QR de categoría.** Cada fruta o verdura es un producto propio (manzana, melón, calabacín…). Para no llenar la casa de QR, al escanear `CAT-FRUTA` o `CAT-VERDURA` se abre una cuadrícula con lo que hay en casa para **restar** las piezas gastadas. Las compras entran al marcar «Comprado» en la lista (RN-46); la cuadrícula también permite añadir a mano con el modo +. Las que traen código de barras se pueden escanear directamente.
- **RN-31 · Raciones.** Cada fruta y verdura sabe cuántas raciones da por unidad o paquete (1 ración de fruta = 150 g comestibles; de verdura = 250 g). Las piezas pequeñas cuentan como fracción: si hacen falta 3 ciruelas para una ración, cada ciruela suma ⅓. Los valores iniciales están en el [catálogo](CATALOGO_FRUTA_VERDURA.md) y se pueden cambiar en Ajustes.
- **RN-32 · Temporada.** Cada fruta y verdura tiene sus meses de temporada. Solo se usan para proponer qué comprar.
- **RN-33 · Patatas y cebollas.** Son dos productos aparte, contados pieza por pieza, cada uno con su QR, su mínimo y su línea en la lista.
- **RN-34 · Condimentos.** Limón, ajo, perejil, cilantro, hierbabuena, albahaca y guindilla son productos normales, por unidades o paquetes, con su propio mínimo.
- **RN-35 · Carne (D-43).** Es una categoría. Cada tipo de carne (pechuga de pollo, hamburguesa de ternera…) es un producto que se crea al escanear su código de barras por primera vez; en ese momento se indica si se guarda por paquetes o por unidades y cuántas raciones es cada envase. Las raciones van unidas al código de barras, porque el mismo producto puede venir en envases distintos. El stock se guarda tal cual (paquetes o unidades); la app lo convierte en raciones para el mínimo y el ideal de la categoría.
- **RN-36 · Embutido (D-43).** Es una categoría. Cada embutido (pavo en lonchas, jamón cocido…) es un producto. Todo va en paquetes: el stock, el mínimo, el ideal y la lista; cada paquete cuenta como 1 (D-39).
- **RN-37 · Queso (D-43).** Es una categoría que funciona como la carne, pero la medida son **cuñas**: al crear cada queso (un brie, un manchego…) se indica cuántas cuñas es cada envase. Excepción: los **quesitos** van aparte, como producto propio con su stock, mínimo e ideal en paquetes, y no cuentan para la categoría Queso (igual que patatas y cebollas respecto a Verdura).
- **RN-37b · Paquete empezado.** Un paquete de carne o de embutido, o una cuña de queso, se resta cuando se acaba, aunque antes se haya usado una parte.

## 8. Stock mínimo y lista de la compra

- **RN-38 · Mínimo e ideal por producto.** Cada producto (salvo fruta y verdura) tiene un **mínimo** y un **ideal**. En la carne se miden en raciones (suma de las raciones de sus paquetes).
- **RN-39 · Entrada automática en la lista.** Si el stock total (fresco + congelado) es **igual o menor** que el mínimo, el producto entra en la lista con la cantidad que falta hasta el ideal.
- **RN-40 · Sin duplicados.** Un producto aparece como mucho una vez en la lista. Si ya está, se actualiza su cantidad.
- **RN-41 · Salida automática de la lista.** Si el stock vuelve a superar el mínimo por otra vía (por ejemplo, una entrada con + o desde el inventario), la línea automática desaparece sola. Si sigue corto, se queda con la cantidad que falta.
- **RN-42 · Objetivo por categoría.** Fruta y Verdura no tienen mínimo por producto, sino por categoría. La app suma las raciones de todos sus productos. Si el total es igual o menor que el mínimo, propone comprar hasta el óptimo. Carne, Embutido y Queso funcionan igual (D-43): sus productos no tienen mínimo propio y la app suma raciones, paquetes o cuñas de toda la categoría. Valores iniciales, editables en Ajustes:

  | Qué | Mínimo | Óptimo | Medida |
  |---|---|---|---|
  | Verdura | 3 | 10 | raciones |
  | Fruta | 5 | 15 | raciones |
  | Carne | 2 | 6 | raciones |
  | Embutido | 0 | 2 | paquetes |
  | Queso | 1 | 3 | cuñas |

- **RN-43 · Propuesta de fruta y verdura.** La app propone piezas concretas de temporada hasta llegar al óptimo, variadas y empezando por las que más se compran. Se pueden quitar y añadir piezas. La app muestra las raciones previstas y avisa si la propuesta se pasa o se queda corta en más de un 20 % (si faltan 10 raciones, vale entre 8 y 12). Aparece sola al bajar del mínimo y también con el botón «Preparar compra».
- **RN-44 · Carne, embutido y queso en la lista.** Una sola línea cada uno: «Carne: 4 raciones», «Embutido: 2 paquetes», «Queso: 2». Qué comprar exactamente se decide en la tienda.
- **RN-45 · Añadir a mano.** Se pueden añadir a la lista productos del inventario (con cantidad) o texto libre («pilas»).
- **RN-46 · Comprado = entra en casa.** Al marcar una línea como comprada, la cantidad se suma al stock en ese momento (movimiento `compra`) y la línea sale de la lista. No hay un estado intermedio «comprado pero no recibido». El texto libre simplemente se tacha y desaparece.
- **RN-47 · Eliminar de la lista.** Cualquier línea se puede quitar con ×. Una línea automática quitada vuelve a aparecer **al día siguiente** si el producto sigue en el mínimo o por debajo. Excepción: la propuesta de fruta y verdura se queda tal como la hayas modificado; las piezas quitadas no vuelven al día siguiente.

## 9. Códigos de barras

- **RN-48 · Varios códigos por producto.** Un producto general (por ejemplo «Cerveza») puede tener muchos códigos de barras, uno por marca o formato. Todos suman al mismo stock y a la misma línea de la lista.
- **RN-49 · Un código, un producto.** Un código de barras solo puede pertenecer a un producto.
- **RN-50 · Código desconocido.** La primera vez que se escanea un código, la app pregunta a qué producto pertenece (o crea uno) y cuánto suma cada escaneo (por ejemplo 6 si es un pack). Open Food Facts propone el nombre de la marca. Se guarda para siempre y no vuelve a preguntar.

## 10. Acceso y datos

- **RN-51 · Solo dos cuentas.** Solo pueden leer o escribir las dos cuentas de la casa. El registro de cuentas nuevas está cerrado.
- **RN-52 · Sin conexión.** Sin Internet se puede consultar el último inventario y la lista guardados en el dispositivo, pero no se registran movimientos. La app lo avisa claramente.
- **RN-53 · Exportar.** Desde Ajustes se puede exportar todo a un archivo. Se recomienda hacerlo una vez al mes.

## Cambios del 8/12 (D-44)
- **RN-50 · Tienda.** Cada producto tiene una tienda («Dónde se compra»); las líneas de categoría usan la de su categoría (Fruta y Verdura: Frutería; Carne: Carnicería; Pescado: Pescadería; Queso y Embutido: Charcutería). La lista se agrupa por tiendas; lo escrito a mano va en «Otros».
- **RN-51 · Múltiplo de compra.** La cantidad de la lista se redondea hacia arriba al múltiplo del producto: cantidad = ⌈(ideal − stock) / múltiplo⌉ × múltiplo. Leche, Actimel y huevos: 6.
- **RN-52 · Nombre de la unidad.** Botellas, latas, botes, cabezas… solo cambian cómo se muestra; todas cuentan 1. Fuera de la fruta y la verdura, unidad y paquete valen lo mismo (1).
- **RN-53 · Fruta y verdura por formas.** Cada pieza se compra solo por unidades, solo por paquetes o de las dos formas, según su ficha. Un código de barras es siempre un paquete. El paquete vale peso ÷ gramos por ración de su categoría; el peso se indica una vez por código de barras y se recuerda.
- **RN-54 · Piezas aparte.** Tomate y aguacate tienen mínimo e ideal propios y no suman a las raciones de Verdura y Fruta (igual que patatas y cebollas).
- **RN-55 · Pescado y Congelados.** Pescado funciona igual que la carne (raciones por código de barras; objetivo inicial 2–6). Congelados es una categoría normal; de momento solo pizzas (unidades, mínimo 1, ideal 3).
