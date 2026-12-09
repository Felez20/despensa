# Registro de decisiones

Todas las decisiones del proyecto, con su motivo. Las tomó Miquel en las fases 1 a 5.

## Decisiones aprobadas

| Nº | Decisión | Motivo | Fase |
|---|---|---|---|
| D-01 | Dos cuentas (Miquel y su pareja) con los mismos permisos | Los dos usan la despensa | 1 |
| D-02 | Más de 100 productos; carga inicial desde una plantilla | Evitar dar de alta uno a uno | 1 |
| D-03 | ID inmutable y QR permanente por producto | Las hojas plastificadas no se rehacen | 1 |
| D-04 | Ubicación fija por producto | Simplifica la hoja de QR y la búsqueda | 1 |
| D-05 | Se elige cantidad (por defecto 1) y modo antes de escanear; se registra al momento, sin confirmación | Rapidez | 1 |
| D-06 | Sin deshacer; los errores se corrigen con ajuste manual | Rapidez; el ajuste queda anotado | 1 |
| D-07 | Se ignora la doble lectura del mismo código en menos de 3 s; cantidad y modo vuelven a 1 y − | Evitar dobles registros | 1 |
| D-08 | Cantidades enteras, por paquetes o unidades; nunca g ni ml | Sencillez | 1 |
| D-09 | Congelar: parte del stock pasa a congelado con fecha de congelación y sin caducidad; si hay fresco y congelado, la app pregunta | Reflejar cómo se usa el congelador | 1 |
| D-10 | Caducidad opcional en las entradas | No obligar a escribir fechas | 1 |
| D-11 | «Caducidad» en rojo si algo caduca en ≤ 3 días (gris si no); pantalla ordenada con rojo ≤ 3, amarillo ≤ 8, resto negro | Petición de Miquel | 1 y 3 |
| D-12 | Sin notificaciones push por ahora | Sencillez | 1 |
| D-13 | Lista automática: stock total ≤ mínimo → rellenar hasta el ideal | Regla de reposición | 1 |
| D-14 | «Comprado» suma el stock al momento | Evitar un paso «recibido» | 1 |
| D-15 | Añadir a la lista productos y texto libre a mano | Cosas que no están en el inventario | 1 |
| D-16 | Acceso desde cualquier sitio con contraseña; consulta sin conexión | Consultar en la tienda | 1 |
| D-17 | Hoja A4 de QR por ubicación, 6 columnas, QR ≈ 2 cm, 32–36 por hoja, regenerable sin cambiar ID | Caben muchos QR por armario | 3 |
| D-18 | Movimientos guardados internamente, sin historial visible | Trazabilidad sin complicar la app | 4 |
| D-19 | Supabase + GitHub Pages, gratis | Datos propios y exportables; sirve para Mudita (sin Google) y Raspberry | 4 |
| D-20 | Diseño minimalista: panel = cámara + cantidad + botón −/+; barra Panel, Inventario, Lista, Ajustes | Dibujo de Miquel | 3 |
| D-21 | ~~No se registra al ver el QR: hay que pulsar el botón central~~ Sustituida por D-41 | La hoja tiene muchos QR juntos | 3 |
| D-22 | Las entradas se registran de dos formas: con el modo + al escanear, o a mano desde el inventario (botón «+» en cada producto, con cantidad, zona y caducidad opcional). No hay pantalla aparte de entradas | Rápido al escanear y cómodo cuando no hay QR a mano | 3 (revisada el 5/12) |
| D-23 | Códigos de barras: varios por producto, un código pertenece a un solo producto, se asigna la primera vez; nombre sugerido por Open Food Facts | Escanear productos de marca sin QR | 4 |
| D-24 | Fruta y verdura: productos propios por unidades o paquetes, con raciones (fruta 150 g, verdura 250 g) y temporada; QR de categoría con cuadrícula (diseño por dispositivo en revisión, ver UX_UI apartado 9) | Un melón no es una cereza | 4 |
| D-25 | Mitades y cuartos para sandía, melones, piña, calabaza, col, lombarda y coliflor, guardados como cuartos | Se compran a trozos | 4 |
| D-26 | Patatas y cebollas: productos aparte, pieza por pieza | Petición de Miquel | 4 |
| D-27 | Carne por paquetes con raciones por paquete; embutido por paquetes; el paquete se resta al acabarse | Sencillez | 4 |
| D-28 | Objetivos por categoría editables: verdura 3–10, fruta 5–15, carne 2–6 raciones, embutido 0–2 paquetes | Petición de Miquel | 4 |
| D-29 | Propuesta de fruta y verdura de temporada con aviso ±20 %; aparece sola al bajar del mínimo y con «Preparar compra» | Petición de Miquel | 4 |
| D-30 | Sin salida «tirado» por ahora | Más adelante | 4 |
| D-31 | La Raspberry Pi necesitará pantalla táctil y lector 2D USB (no láser 1D) | Elegir fruta y leer QR | 4 |
| D-33 | Carne, Embutido y Queso son un único producto cada uno, con un solo QR. Carne por paquetes (sin especificar cuál) con raciones; embutido por paquetes; queso por cuñas o paquetes, que cuentan igual, con mínimo 1 y óptimo 3 | Petición de Miquel | 5 |
| D-34 | Cuadrícula de fruta y verdura pensada sobre todo para restar; grupos de 10 piezas como máximo; cada casilla con el dibujo de la pieza | Petición de Miquel | 5 |
| D-35 | Las piezas con emoji de Apple lo mantienen; las 56 que no tienen emoji llevan un dibujo propio (SVG) con el mismo estilo, guardado en la carpeta `iconos/` de la app | Petición de Miquel | 5 |
| D-36 | En la Macrofase 1, Claude sube el código directamente al repositorio de GitHub. Miquel solo crea el repositorio público `despensa`, da acceso a Claude y prueba. Sigue sin instalarse nada en el Mac | Petición de Miquel (5/12): más cómodo que subir archivos a mano | 6 |
| D-37 | El escáner abre con zoom 1× (revisado el 5/12 por Miquel; antes 2×) (botones 1×, 2×, 3×) y un marco pequeño; solo se lee lo que está dentro del marco | Prueba T-00 (5/12): el iPhone no enfoca de cerca y la hoja tiene muchos QR juntos. Con zoom lee bien a 15–20 cm | 6 |
| D-38 | Toda la fruta y verdura se puede registrar por unidades o por paquetes. El stock se guarda tal cual (paquetes y unidades por separado); se resta lo que se pica y, si hay de los dos, la app pregunta. Cada pieza tiene un paquete estándar (tabla en el catálogo) que solo sirve para calcular raciones: mínimo, óptimo y propuesta de la lista | Petición de Miquel (5/12): simplificar | 6 |
| D-39 | Stock: fruta y verdura en unidades y paquetes; carne y embutido en paquetes. Mínimo, ideal y lista en raciones para fruta y verdura (por categoría) y carne (raciones de cada paquete). El embutido va siempre por paquetes, también en el mínimo, el ideal y la lista (0–2 paquetes) | Petición de Miquel (5/12) | 6 |
| D-40 | La marca de un código de barras se indica al asignarlo por primera vez (Open Food Facts la sugiere) y se ve y edita solo en la ficha del producto. En el resto de la app nunca sale la marca | Petición de Miquel (5/12) | 6 |
| D-41 | El escáner registra solo al enfocar un código (sustituye a D-21): el código tiene que estar medio segundo quieto dentro del marco, y no se repite hasta que sale del marco. El botón redondo pasa a cambiar entre − y + | Petición de Miquel (5/12): más cómodo | 6 |
| D-42 | El inventario muestra solo los productos con stock; el resto queda oculto (con un enlace discreto «Ver productos sin stock» abajo, para poder abrir su ficha). Un único «+» arriba registra entradas manuales: se busca el producto entre todos y se indica cantidad, zona y caducidad. Desaparece el «+» de cada fila | Petición de Miquel (5/12) | 6 |
| D-43 | Carne, Queso y Embutido pasan a ser categorías con objetivo, como Fruta y Verdura. Carne: stock en paquetes o unidades, mínimo, ideal y lista en raciones; las raciones de cada envase van unidas a su código de barras. Queso: igual, en cuñas. Embutido: todo en paquetes. La lista dice «Carne · 6 raciones», «Queso · 2 cuñas», «Embutido · 1 paquete». Los quesitos van aparte con su propio mínimo. Sustituye a RN-35 a RN-37 originales | Petición de Miquel (6/12): más sencillo e intuitivo | 6 |
| D-44 | Plantilla de Miquel (8/12): Pescado como la carne (raciones por código de barras); categoría Congelados (pizzas 1–3); tienda por producto y categoría, y la lista se agrupa por tiendas; múltiplo de compra (leche, Actimel y huevos de 6 en 6); nombre de la unidad solo para mostrar (botellas, latas, botes, cabezas); fruta y verdura: cada pieza se compra por unidades, paquetes o las dos, y el paquete cuenta peso ÷ gramos por ración, con el peso guardado en su código de barras; tomate y aguacate van aparte con mínimo propio; página de Ayuda en Ajustes | Petición de Miquel (8/12) | 6 |
| D-45 | Stock por marca: cada lote guarda el código de barras con el que entró (la marca sale del código). Flechita en el inventario y apartado «Por marca» en la ficha. Al quitar con código de barras se resta de esa marca; con QR, si hay varias, se pregunta | Aprobado |
| D-32 | Siguiente versión: recetas y buscador. Más adelante: notificaciones, historial, consumo de congelados, «tirado», Mudita, Raspberry | Priorización | 1 |

## Supuestos revisados con Miquel (5/12)

Detalles que no se habían hablado y que Claude propuso al escribir la documentación. Miquel los revisó uno a uno.

| Nº | Resultado | Estado |
|---|---|---|
| S-01 | Los QR de categoría llevan los textos `CAT-FRUTA` y `CAT-VERDURA` | Aprobado |
| S-02 | Si un producto tiene varios lotes en la misma zona, la app **pregunta siempre** de cuál restar | Cambiado por Miquel (la propuesta era restar el que caduca antes) |
| S-03 | Si se quita más de lo que hay, la app quita lo que hay y deja el producto en 0, sin avisar | Cambiado por Miquel (la propuesta era avisar y no registrar) |
| S-04 | Una línea automática quitada vuelve al día siguiente si el producto sigue en el mínimo. La propuesta de fruta y verdura modificada no vuelve a salir | Cambiado por Miquel |
| S-05 | Una línea automática desaparece sola si el stock vuelve a superar el mínimo por otra vía | Aprobado |
| S-06 | Dos tablas pequeñas además de las siete de la arquitectura: `ubicaciones` y `receta_ingredientes` | Aprobado |
| S-07 | La app se escribe en HTML, CSS y JavaScript sin compilación, con las librerías dentro del proyecto | Aprobado |
| S-08 | El repositorio de GitHub es público (lo exige GitHub Pages gratuito). Solo contiene código, nunca datos ni claves secretas | Aprobado |
| S-09 | El terminal de la Raspberry Pi registra al acercar el producto, sin pulsar | Aprobado |
| S-10 | Dentro de cada grupo de la cuadrícula salen primero las piezas que más se usan | Aprobado |
