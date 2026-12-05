# Plan de pruebas

Cómo comprobaremos que la versión 1.0 hace lo que debe. Las pruebas las hará Miquel en sus dispositivos, con estas listas. Cada caso cita las reglas (`RN`) o requisitos (`RF`) que comprueba.

## Tipos de prueba

| Tipo | Qué es | Cuándo |
|---|---|---|
| Prueba de tarea | La lista de comprobación de cada tarea del [plan de desarrollo](DEVELOPMENT_PLAN.md) | Al terminar cada tarea |
| Prueba de reglas | Casos que intentan romper el inventario (stock negativo, dobles, duplicados) | Tras T-02 y tras T-11 |
| Prueba de aceptación | Todos los casos de este documento | T-22, antes de la puesta en marcha |
| Regresión | Repetir la lista corta (apartado final) | Tras cualquier cambio posterior |

## Dispositivos

| Dispositivo | Navegador | Qué se prueba sobre todo |
|---|---|---|
| iPhone | Safari y pantalla de inicio | Todo, especialmente el escaneo |
| iPad | Safari | Vista ancha, inventario, lista |
| Mac | Safari | Alta de productos, importación, hoja de QR, exportación |

## Casos de prueba

### Acceso

| Caso | Pasos | Resultado esperado |
|---|---|---|
| A-01 | Entrar con la cuenta de Miquel | Se abre el panel |
| A-02 | Entrar con una contraseña incorrecta | Mensaje de error; no entra |
| A-03 | Intentar crear una cuenta nueva | No es posible (RN-51) |
| A-04 | Cerrar Safari y volver a abrir | Sigue con la sesión abierta |

### Productos

| Caso | Pasos | Resultado esperado |
|---|---|---|
| P-01 | Dar de alta «Garbanzos», por paquetes, stock 3, mínimo 1, ideal 4 | Aparece en el inventario con un ID `DSP-…` |
| P-02 | Renombrar «Garbanzos» a «Garbanzos cocidos» | El ID y el QR no cambian (RN-01) |
| P-03 | Desactivar un producto | Desaparece del inventario, la lista y la hoja; su ID no se vuelve a usar (RN-03) |
| P-04 | Importar la plantilla con 10 productos | Los 10 aparecen con ID y stock correctos |
| P-05 | En el inventario, pulsar «+» en «Garbanzos», cantidad 2, con caducidad | El stock sube 2 con esa caducidad, anotado como compra (RN-21) |

### Escaneo

| Caso | Pasos | Resultado esperado |
|---|---|---|
| E-01 | Poner un QR en el marco sin pulsar | Marco verde y nombre; el stock no cambia (RN-16) |
| E-02 | Con −1, pulsar el botón | El stock baja 1; tarjeta «−1 · … · Quedan …»; vuelve a −1 (RN-17, RN-18) |
| E-03 | Pulsar dos veces seguidas sin volver a enfocar | Solo se registra una vez (RN-19) |
| E-04 | Con la hoja delante, enfocar un QR con otros alrededor | Solo cuenta el del marco |
| E-05 | Cambiar a +, cantidad 2, poner caducidad y pulsar | El stock sube 2 con esa caducidad; vuelve a −1 (RN-21) |
| E-06 | Al pasar de − a +, observar el bloque | No se mueve; la caducidad aparece en su hueco |
| E-07 | Producto con stock en nevera y congelador, pulsar − | Pregunta «Nevera / Congelado» y resta de la elegida (RN-24) |
| E-08 | Con 2 en stock, restar 3 | Queda en 0, sin aviso; el movimiento anota lo que se ha quitado (RN-14) |
| E-17 | Producto con dos lotes en nevera, pulsar − | Pregunta de qué lote restar (RN-25) |
| E-09 | Restar hasta llegar al mínimo | Aviso «Añadido a la lista»; aparece en la lista (RN-39) |
| E-10 | Escanear un código de barras nuevo | Pregunta producto y cuánto suma; propone nombre; al guardar suma (RN-50) |
| E-11 | Volver a escanear ese código | Suma directamente sin preguntar |
| E-12 | Intentar asignar el mismo código a otro producto | No se permite (RN-49) |
| E-13 | Escanear el QR de Fruta en modo +, tocar 1 melón y 4 manzanas | Suben esos productos; se ven las raciones previstas (RN-30) |
| E-14 | Registrar media sandía | Se guarda como 2 cuartos y se muestra «½ sandía» (RN-09) |
| E-15 | Entrada de carne con el QR de Carne | Pide las raciones del paquete (RN-35) |
| E-16 | Leer un QR de 2 cm de la hoja real impresa y plastificada, con la luz de la despensa | Se lee en menos de 2 segundos |

### Ficha y congelado

| Caso | Pasos | Resultado esperado |
|---|---|---|
| F-01 | Ajuste manual −1 desde la ficha | El stock baja 1 y queda anotado como ajuste (RN-20) |
| F-02 | Congelar 2 de 3 paquetes frescos | 1 fresco, 2 congelados con la fecha de hoy y sin caducidad (RN-23) |

### Caducidades

| Caso | Pasos | Resultado esperado |
|---|---|---|
| C-01 | Ningún lote caduca en 3 días | «Caducidad» en gris |
| C-02 | Un lote caduca mañana | «Caducidad» en rojo (RN-27) |
| C-03 | Abrir la pantalla con lotes a 2, 6 y 20 días | Orden por fecha; rojo, amarillo y negro (RN-28) |

### Lista de la compra

| Caso | Pasos | Resultado esperado |
|---|---|---|
| L-01 | Producto con mínimo 1 e ideal 4 llega a 1 | Aparece en la lista con 3 (RN-39) |
| L-02 | Volver a restar ese producto | La línea no se duplica; la cantidad pasa a 4 (RN-40) |
| L-03 | Marcar como comprado | El stock sube y la línea desaparece (RN-46) |
| L-04 | Añadir texto libre «pilas» | Aparece; al marcarlo, desaparece |
| L-05 | La fruta en casa baja a 5 raciones | Aparece la propuesta de temporada hasta 15 (RN-42, RN-43) |
| L-06 | Quitar piezas de la propuesta hasta quedar por debajo de 8 de 10 raciones | Avisa de que se queda corta (±20 %) |
| L-07 | La carne baja a 2 raciones | Línea «Carne: 4 raciones» (RN-44) |
| L-09 | Queda 1 cuña de queso | Línea «Queso: 2» (RN-37, RN-44) |
| L-10 | Quitar una línea automática con × y esperar al día siguiente sin reponer | La línea vuelve (RN-47) |
| L-11 | Quitar piezas de la propuesta de fruta y esperar al día siguiente | Las piezas quitadas no vuelven (RN-47) |
| L-08 | Botón «Preparar compra» con fruta por encima del mínimo | Muestra igualmente la propuesta |

### Sincronización, sin conexión y datos

| Caso | Pasos | Resultado esperado |
|---|---|---|
| S-01 | Registrar en el iPhone y abrir el iPad | El iPad muestra el cambio |
| S-02 | Modo avión y abrir la app | Se ve el inventario y la lista; aviso «Sin conexión»; botón desactivado (RN-52) |
| S-03 | Exportar desde Ajustes | Se descarga un archivo con todos los datos (RN-53) |
| S-04 | Sin sesión, intentar leer los datos desde otro navegador | No se ve nada (RN-51) |

### Hoja de QR

| Caso | Pasos | Resultado esperado |
|---|---|---|
| Q-01 | Generar la hoja de una ubicación | A4, 6 columnas, QR ≈ 2 cm con nombre, márgenes ≥ 1 cm |
| Q-02 | Añadir un producto y regenerar | El nuevo aparece; los demás QR son idénticos a los anteriores (RN-01) |
| Q-03 | Imprimir solo los nuevos | Sale solo la etiqueta del producto nuevo |

## Criterios de aceptación de la versión 1.0

- Todos los casos anteriores dan el resultado esperado en el iPhone; los de vista, lista e impresión también en el iPad y el Mac.
- Ningún caso deja el stock y los movimientos descuadrados.
- E-16 funciona con la hoja real.
- Miquel da su visto bueno tras usarla una semana.

## Regresión (lista corta)

Tras cualquier cambio: A-01, P-05, E-01, E-02, E-05, E-07, E-09, L-01, L-03, C-02, S-01, S-02.
