# Requisitos

Qué debe hacer la Despensa Inteligente. Cada requisito tiene un código (`RF` funcional, `RNF` no funcional) y una prioridad:

- **MVP**: imprescindible para la versión 1 (Macrofase 1).
- **Siguiente**: recomendable para una versión posterior.
- **Opcional**: estaría bien, sin fecha.
- **Fuera**: fuera del alcance actual.

Las reglas detalladas están en [BUSINESS_RULES](BUSINESS_RULES.md) (`RN-xx`) y las pruebas en [TEST_PLAN](TEST_PLAN.md).

## 1. Alcance de la versión 1

Una web para Safari (Mac, iPad e iPhone) con: acceso con contraseña, alta y gestión de productos, inventario con fresco y congelado, escaneo de QR y códigos de barras para salidas y entradas, caducidades, mínimos, lista de la compra automática (incluida la propuesta de fruta y verdura), hoja de QR imprimible, importación inicial y exportación.

## 2. Usuarios y permisos

| Usuario | Permisos |
|---|---|
| Miquel | Todos |
| Su pareja | Todos (los mismos) |
| Cualquier otra persona | Ninguno: no puede ni leer |

## 3. Requisitos funcionales

### Acceso

| Código | Requisito | Prioridad | Reglas |
|---|---|---|---|
| RF-01 | Entrar con correo y contraseña. La sesión queda abierta en cada dispositivo. | MVP | RN-51 |
| RF-02 | Cerrar sesión desde Ajustes. | MVP | |

### Productos

| Código | Requisito | Prioridad | Reglas |
|---|---|---|---|
| RF-10 | Dar de alta un producto: nombre, categoría, ubicación, forma de contar (paquetes o unidades), stock inicial, mínimo e ideal. El ID se asigna solo. | MVP | RN-01, RN-07 |
| RF-11 | Editar un producto sin que cambien su ID ni su QR. | MVP | RN-01 |
| RF-12 | Desactivar un producto (no se borra). | MVP | RN-03 |
| RF-13 | Ver la ficha: stock fresco y congelado, caducidad, mínimo, ideal, QR e ID. | MVP | |
| RF-14 | Ajuste manual del stock desde la ficha (− / +), anotado como movimiento. | MVP | RN-20 |
| RF-15 | Congelar una parte del stock fresco desde la ficha. | MVP | RN-23 |
| RF-16 | Añadir un producto a la lista a mano desde su ficha. | MVP | RN-45 |
| RF-17 | Para fruta y verdura: raciones por unidad o paquete, meses de temporada y si admite mitades y cuartos. | MVP | RN-09, RN-31, RN-32 |
| RF-18 | Gestionar categorías y ubicaciones desde Ajustes. | MVP | |
| RF-19 | Importar la lista inicial de productos desde una plantilla (Excel o CSV). | MVP | |

### Inventario

| Código | Requisito | Prioridad | Reglas |
|---|---|---|---|
| RF-20 | Ver todos los productos activos con su stock, filtrando por ubicación. | MVP | |
| RF-21 | Buscar por nombre. | MVP | |
| RF-22 | Marcar en naranja lo que está en el mínimo o por debajo, y en rojo lo que caduca en 3 días o menos. | MVP | RN-27, RN-39 |
| RF-23 | Buscador avanzado (por definir). | Siguiente | |
| RF-24 | Entrada manual desde el inventario: botón «+» en cada producto que abre cantidad, zona (fresco o congelado) y caducidad opcional. | MVP | RN-21 |

### Escaneo y movimientos

| Código | Requisito | Prioridad | Reglas |
|---|---|---|---|
| RF-30 | Leer QR con la cámara dentro de Safari, mostrando el nombre del producto enfocado. | MVP | RN-16 |
| RF-31 | Elegir modo (− por defecto, + con las flechas) y cantidad (1 por defecto) antes de registrar. | MVP | RN-15 |
| RF-32 | Registrar al pulsar el botón central; mostrar «−1 · Yogur · Quedan 1» durante 2 o 3 segundos. | MVP | RN-17 |
| RF-33 | Volver a modo − y cantidad 1 tras cada registro. | MVP | RN-18 |
| RF-34 | Evitar registros dobles. | MVP | RN-19 |
| RF-35 | Preguntar «Nevera / Congelado» cuando haya stock en las dos zonas. | MVP | RN-24 |
| RF-36 | En modo +, permitir fecha de caducidad opcional. | MVP | RN-21, RN-26 |
| RF-37 | Avisar «Añadido a la lista» cuando una salida deja el producto en el mínimo. | MVP | RN-39 |
| RF-38 | Leer códigos de barras EAN-13 y EAN-8 y asignarlos la primera vez, con nombre sugerido por Open Food Facts. | MVP | RN-48 a RN-50 |
| RF-39 | QR de categoría para Fruta y Verdura, que abre una cuadrícula para elegir la pieza. Carne, Embutido y Queso: un único producto y QR cada uno. | MVP | RN-05, RN-30, RN-35 a RN-37 |
| RF-40 | Mitades y cuartos en las piezas grandes. | MVP | RN-09 |
| RF-41 | Al dar entrada a carne, pedir las raciones del paquete (o ponerlas solas si el código es conocido). | MVP | RN-35 |
| RF-42 | Vibración breve al registrar (si el dispositivo lo permite). | Opcional | |
| RF-43 | Historial de movimientos visible. | Siguiente | RN-13 |
| RF-44 | Salida de tipo «tirado» para saber qué se desperdicia. | Siguiente | |

### Caducidades

| Código | Requisito | Prioridad | Reglas |
|---|---|---|---|
| RF-50 | «Caducidad» en rojo/gris en el panel. | MVP | RN-27 |
| RF-51 | Pantalla de caducidades ordenada por fecha, con colores. | MVP | RN-28 |
| RF-52 | Notificaciones al móvil. | Siguiente | RN-29 |
| RF-53 | Fecha recomendada de consumo para congelados. | Siguiente | |

### Lista de la compra

| Código | Requisito | Prioridad | Reglas |
|---|---|---|---|
| RF-60 | Lista automática a partir de los mínimos. | MVP | RN-39 a RN-41 |
| RF-61 | Objetivos por categoría para fruta y verdura. | MVP | RN-42 |
| RF-62 | Propuesta de fruta y verdura de temporada, editable, con aviso de ±20 %, y botón «Preparar compra». | MVP | RN-43 |
| RF-63 | Líneas únicas para carne, embutido y queso. | MVP | RN-44 |
| RF-64 | Añadir productos o texto libre a mano. | MVP | RN-45 |
| RF-65 | Cambiar la cantidad de una línea. | MVP | |
| RF-66 | Marcar como comprado: suma al stock y sale de la lista. | MVP | RN-46 |
| RF-67 | Quitar una línea. | MVP | RN-47 |

### Hoja de QR

| Código | Requisito | Prioridad | Reglas |
|---|---|---|---|
| RF-70 | Generar una hoja A4 por ubicación: 6 columnas, QR de unos 2 cm con el nombre debajo, márgenes de impresión. Unos 32 a 36 códigos por hoja. | MVP | RN-02, RN-04 |
| RF-71 | Incluir los QR de categoría. | MVP | RN-05 |
| RF-72 | Regenerar la hoja completa o imprimir solo los productos nuevos, sin cambiar ningún ID. | MVP | RN-01 |

### Ajustes, copias y sin conexión

| Código | Requisito | Prioridad | Reglas |
|---|---|---|---|
| RF-80 | Editar los objetivos por categoría y los pesos de ración. | MVP | RN-31, RN-42 |
| RF-81 | Exportar todo a un archivo (Excel o CSV). | MVP | RN-53 |
| RF-82 | Consultar el inventario y la lista sin conexión, con aviso claro de que no se puede registrar. | MVP | RN-52 |
| RF-83 | Recetas. | Siguiente | |
| RF-84 | Registrar movimientos sin conexión y enviarlos al volver. | Fuera (web) / Macrofase 3 (Raspberry) | |

## 4. Requisitos no funcionales

| Código | Requisito |
|---|---|
| RNF-01 | **Dispositivos:** Safari actual en macOS, iPadOS e iOS. Debe poder añadirse a la pantalla de inicio. |
| RNF-02 | **Rapidez:** registrar una salida con la app abierta lleva menos de 5 segundos; la respuesta tras pulsar llega en menos de 1 segundo con buena conexión. |
| RNF-03 | **Sencillez:** cuatro secciones en la barra inferior (Panel, Inventario, Lista, Ajustes). Botones de al menos 44 px. |
| RNF-04 | **Integridad:** el stock y los movimientos siempre cuadran (RN-10). Nunca hay stock negativo. |
| RNF-05 | **Sincronización:** un cambio hecho en un dispositivo se ve en los demás al abrir o recargar la app (en segundos). |
| RNF-06 | **Seguridad:** HTTPS; solo dos cuentas; la base de datos rechaza todo lo que no venga de ellas. |
| RNF-07 | **Privacidad:** no se envían datos personales a terceros. A Open Food Facts solo se envía el número del código de barras. |
| RNF-08 | **Coste:** 0 € al mes en la Macrofase 1. |
| RNF-09 | **Mantenimiento:** sin servidor propio. Actualizar la app es subir archivos a GitHub desde el navegador. Sin herramientas de programación en el Mac. |
| RNF-10 | **Capacidad:** más de 100 productos y años de movimientos dentro del plan gratuito. |
| RNF-11 | **Evolución:** los datos, los ID y las reglas deben servir sin cambios a la app del Mudita y al terminal de la Raspberry Pi. |
| RNF-12 | **Legibilidad:** contraste suficiente (4,5:1 en texto), tipografía clara, en castellano. |

## 5. Fuera del alcance actual

Gramos y mililitros, varias casas o inventarios, más de dos usuarios, permisos distintos por usuario, historial visible, notificaciones, salida «tirado», recetas, registro sin conexión en la web, apps nativas de la App Store.
