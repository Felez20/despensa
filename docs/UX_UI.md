# Experiencia y pantallas

Describe las pantallas aprobadas en el [prototipo](https://claude.ai/artifact/1cRHC21nKBynz3gi5jafSo). Si hay dudas sobre el aspecto exacto, manda el prototipo; si hay dudas sobre el comportamiento, mandan las [reglas de negocio](BUSINESS_RULES.md).

## Principios

- **Minimalista y rápida.** Fondo blanco, texto negro, muy pocos elementos.
- **Registrar una salida es lo más importante.** El panel abre directamente la cámara.
- **Colores con significado, y pocos:** verde = modo + (añadir); rojo = caduca en 3 días o menos; amarillo = caduca en 8 días o menos; naranja = en el mínimo o por debajo; gris = inactivo o sin aviso.
- **Nada se mueve sin motivo.** Sin animaciones decorativas; los bloques no saltan al cambiar de modo.
- **Botones grandes** (mínimo 44 px) y texto legible.

## Navegación

Barra inferior fija con cuatro secciones: **Panel · Inventario · Lista · Ajustes**. En iPad y Mac las secciones pasan a una barra arriba, junto al título.

## Pantallas

### 1. Panel (pantalla principal y escáner)

De arriba abajo:

1. Título **«Despensa»** a la izquierda y **«Caducidad»** a la derecha: en rojo si algo caduca en 3 días o menos; en gris si no (RN-27). Al tocarla se abre la pantalla de caducidades.
2. **Visor de la cámara** con un marco. Cuando un QR entra en el marco, el marco se pone verde y se ve el nombre del producto. Solo cuenta el QR que está dentro del marco, aunque se vean otros de la hoja.
3. **Cantidad** con flechas para subir y bajar. Por defecto 1.
4. **Botón central redondo**: blanco con «−» (quitar, por defecto) o verde con «+» (añadir). Las flechas de los lados cambian entre − y +. Al pulsarlo se registra el QR enfocado.
5. **Hueco reservado** debajo del botón: vacío en modo −; en modo + muestra la caducidad opcional. El hueco está siempre reservado para que el bloque no se mueva.
6. Barra inferior.

El bloque central (visor, cantidad y botón) queda centrado en el espacio libre, con un poco más de aire arriba que abajo.

### 2. Estados del escaneo

| Estado | Qué se ve |
|---|---|
| Enfocando | Marco blanco; nada registrado |
| QR en el marco | Marco verde y nombre del producto; aún no se registra |
| Tras pulsar − | Tarjeta abajo «−1 · Yogur natural · Quedan 1 paquete». Desaparece sola a los 2 o 3 s. El QR deja de estar enfocado. Vuelve a −1 |
| Baja del mínimo | Igual, con «Añadido a la lista» |
| Nevera y congelador | Dos botones grandes: «Nevera» y «Congelado» (RN-24) |
| Tras pulsar + | «+2 · Arroz redondo · Ahora hay 3» |
| Se quita más de lo que hay | Resta lo que hay y deja el producto en 0, sin aviso (RN-14) |
| Varios lotes del producto | Lista de los lotes con su caducidad (o raciones, en la carne) para elegir de cuál restar (RN-25) |
| Código de barras nuevo | Pantalla para elegir el producto (o crear uno), nombre sugerido por Open Food Facts, marca y «cada escaneo suma: 1 / 6 (pack) / otro». Botón «Guardar y sumar» |
| Código de barras conocido | Igual que un QR: «+6 · Cerveza · Ahora hay 14». La marca no sale (D-40) |
| QR de Fruta o Verdura | Cuadrícula de piezas (ver apartado 9, en revisión) |
| QR de Carne en modo + | Pide las raciones del paquete. Embutido y Queso funcionan como cualquier producto |
| Sin conexión | Aviso fijo «Sin conexión: puedes consultar, pero no registrar»; botón desactivado |

### 3. Inventario

- Buscador por nombre y filtro por ubicación (Todas, Nevera, Congelador, Despensa cocina…).
- Solo se muestran los productos con stock (D-42). Abajo, «Ver productos sin stock» para abrir los demás.
- Una fila por producto: nombre, ubicación o «2 nevera · 1 congelado», y la cantidad.
- Naranja si está en el mínimo o por debajo; rojo si caduca en 3 días o menos.
- Un único botón «+» arriba para **registrar una entrada a mano** (D-42): se busca el producto y se abre una hoja pequeña con la cantidad (por defecto 1), «Nevera / Congelado» (solo si el producto puede estar en los dos) y la caducidad opcional, y el botón «Añadir». Sirve cuando no hay QR a mano, por ejemplo al colocar la compra desde el iPad.
- Al tocar el resto de la fila se abre la ficha. Arriba, un botón «Nuevo producto» para dar de alta uno.

### 4. Ficha de producto

- Nombre, categoría y ubicación. Stock total grande.
- Fresco y congelado por separado, cada uno con − y + (ajuste manual, RN-20).
- Caducidad del lote fresco y fecha de congelación del congelado.
- Botón «Congelar» (RN-23).
- Mínimo e ideal. Botón «Añadir a la lista».
- QR e identificador, con la nota «Identificador fijo. No cambia aunque renombres el producto».
- Editar y desactivar.

### 5. Alta de producto

Nombre, categoría, ubicación, se cuenta por (unidades o paquetes), stock inicial, mínimo e ideal. En fruta y verdura: raciones por unidad, temporada y si admite mitades y cuartos. Botones «Cancelar» y «Guardar».

### 6. Lista de la compra

- Líneas pendientes con cantidad editable (− / +) y × para quitar.
- Para marcar como comprado se toca el círculo de la línea: se suma al inventario y sale de la lista.
- Bloque de fruta y verdura: propuesta de piezas de temporada con las raciones previstas y aviso si se sale del ±20 %. Botón «Preparar compra».
- Líneas únicas «Carne: 4 raciones», «Embutido: 2 paquetes» y «Queso: 2».
- Añadir a mano: producto del inventario o texto libre.
- Si no hay nada: «No falta nada».

### 7. Caducidades

Lista de todos los lotes con fecha, ordenados de la más próxima a la más lejana, en tres bloques: ≤ 3 días (rojo), ≤ 8 días (amarillo) y resto (negro).

### 8. Ajustes

Cuentas · Ubicaciones · Categorías y objetivos (mínimo y óptimo de fruta y verdura; gramos por ración) · Importar productos · Hoja de códigos QR (imprimir) · Exportar · Recetas (próximamente) · Cerrar sesión.

### 9. Cuadrícula de fruta y verdura (borrador en revisión)

Sirve **sobre todo para restar** lo que se gasta. Las compras entran solas al marcar «Comprado» en la lista; el modo + de la cuadrícula queda para añadir a mano lo que no estaba en la lista. Se abre al leer el QR de Fruta o de Verdura, o desde el inventario. Bocetos en el [prototipo](https://claude.ai/artifact/1cRHC21nKBynz3gi5jafSo), fila «Cuadrícula de fruta y verdura en cada dispositivo».

- **Común a todos:** cada casilla lleva **el dibujo de la pieza** a la izquierda del nombre (emoji de Apple; para las 56 piezas sin emoji, un dibujo propio con el mismo estilo; solo un producto nuevo sin dibujo muestra la inicial en un círculo). Las piezas se ordenan por **grupos de 10 como máximo** y, dentro de cada grupo, **primero las que más usáis** (Cítricos, manzana y pera · De hueso · Ensalada · Raíces, puerros y cebolletas…; lista completa en el [catálogo](CATALOGO_FRUTA_VERDURA.md)). Se abre en modo −. Solo salen las piezas que hay en casa, con «Hay 3 · 1 rac.». Cada toque resta una pieza y la insignia muestra cuántas (−2); un pequeño botón en la esquina deshace una. Las piezas grandes abren una hoja con «Entera · ½ · ¼», limitada a lo que hay. Abajo, las raciones en casa antes y después y una barra con el mínimo; si va a bajar al mínimo, avisa de que entrará en la lista. Botón «Quitar 4 piezas · 3 rac.». El botón «Modo −» cambia a + para añadir a mano (salen las de temporada y «Ver todas»). Tras confirmar, vuelve a modo −.
- **iPhone:** pestañas Fruta / Verdura, 3 columnas con desplazamiento; resumen y botón fijos abajo.
- **iPad:** escáner a la izquierda, cuadrícula de 4 columnas en el centro, con el nombre de cada grupo encima y, a la derecha, «Lo que vas a quitar» con el resumen y el botón.
- **Mac:** sin escáner; se llega desde Inventario. Fruta y verdura se ven a la vez, una al lado de la otra (3 columnas cada una), con buscador y el mismo resumen a la derecha.

## iPad y Mac

La misma app en pantalla ancha: secciones arriba, escáner a la izquierda en el iPad, e inventario y ficha lado a lado. En el Mac la cámara se usa poco: sirve sobre todo para revisar, dar de alta, ajustar la lista e imprimir.

## Hoja de QR (A4)

- Una hoja por ubicación, con el nombre de la ubicación arriba.
- 6 columnas; QR de unos 2 cm con el nombre del producto debajo, en letra legible.
- Unos 32 a 36 códigos por hoja; si una ubicación tiene más, sigue en otra hoja.
- Márgenes de impresión de al menos 1 cm y espacio blanco alrededor de cada QR para que se lea bien.
- Incluye los QR de categoría (Fruta y Verdura). Carne, Embutido y Queso llevan su QR normal de producto.
- Se puede regenerar entera o imprimir solo los productos nuevos. Los ID no cambian nunca.
- Antes de plastificar, se prueba la lectura con la hoja real (TEST_PLAN).

## Interfaces futuras (borrador)

### Mudita Kompakt (E Ink, Macrofase 2)

- Blanco y negro, alto contraste, tipografía grande.
- Sin animaciones ni transiciones; cada pantalla se dibuja de una vez para evitar refrescos.
- Tres pantallas: **Escanear** (si la cámara lo permite), **Inventario** (lista paginada, no con desplazamiento continuo) y **Lista de la compra**.
- Botones grandes de − y +; la cantidad se cambia con botones, no con gestos.
- Se diseñará en detalle cuando se confirme qué permite el dispositivo.

### Terminal Raspberry Pi (Macrofase 3)

- Pantalla táctil fija junto a la despensa, a pantalla completa.
- Por defecto, modo − y cantidad 1. Botones grandes para cambiar a + y la cantidad.
- Se acerca el producto al lector y se registra al momento (el lector físico no ve varios QR a la vez, así que no hace falta pulsar).
- Cuadrícula táctil para elegir la fruta y la verdura tras leer su QR de categoría.
- Indicador claro de conexión y de escaneos pendientes de enviar.
