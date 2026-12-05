# Modelo de datos

Cómo se guarda la información en Supabase (una base de datos PostgreSQL). Explicado de forma sencilla: cada **tabla** es como una hoja de Excel, cada **campo** es una columna y cada fila es un registro.

La regla de oro: **el stock nunca se escribe a mano**. Cada cambio entra como un movimiento y la base de datos actualiza las existencias en el mismo paso (RN-10).

## Esquema general

```
categorias ──< productos >── ubicaciones
                  │
     ┌────────────┼──────────────┬───────────────┐
     │            │              │               │
existencias   codigos_barras  movimientos   lista_compra
 (lotes)                     (libro de E/S)

recetas ──< receta_ingredientes >── productos      (vacías en la v1)
```

`──<` significa «uno a muchos»: una categoría tiene muchos productos; un producto tiene muchos lotes, códigos y movimientos.

## Tablas

### `categorias`

Agrupaciones del inventario (Lácteos, Conservas, Fruta…).

| Campo | Tipo | Notas |
|---|---|---|
| `id` | número | Interno |
| `nombre` | texto | Único |
| `orden` | número | Orden en pantalla |
| `qr_id` | texto | Solo Fruta y Verdura: `CAT-FRUTA`, `CAT-VERDURA` (RN-05). Único |
| `objetivo_medida` | `raciones` / vacío | Solo Fruta y Verdura (RN-42) |
| `objetivo_minimo` | número entero | Ídem |
| `objetivo_optimo` | número entero | Ídem |
| `gramos_racion` | número entero | Fruta 150, Verdura 250 (informativo, editable) |

### `ubicaciones`

| Campo | Tipo | Notas |
|---|---|---|
| `id` | número | Interno |
| `nombre` | texto | «Nevera», «Congelador», «Despensa cocina»… Único |
| `orden` | número | Orden en la hoja de QR y en los filtros |

### `productos`

La ficha de cada producto.

| Campo | Tipo | Notas |
|---|---|---|
| `id` | texto | **`DSP-0001`…** Lo genera la base de datos con un contador que nunca retrocede. No se puede modificar (RN-01) |
| `nombre` | texto | Editable |
| `categoria_id` | → categorias | |
| `ubicacion_id` | → ubicaciones | Ubicación fija (RN-04) |
| `cuenta_por` | `paquetes` / `unidades` | RN-07 |
| `unidades_por_paquete` | número entero, opcional | Informativo |
| `admite_cuartos` | sí / no | Si es sí, el stock se guarda en cuartos (RN-09) |
| `raciones_por_unidad` | número decimal, opcional | Fruta y verdura: raciones que da una unidad o paquete; ⅓ para la ciruela (RN-31). Es un dato de configuración, no de stock |
| `temporada` | lista de meses (1–12), opcional | RN-32 |
| `grupo` | texto, opcional | Fruta y verdura: grupo de la cuadrícula, como «De hueso» (10 piezas como máximo por grupo) |
| `minimo` | número entero, opcional | Vacío en fruta y verdura (RN-42). En la carne, en raciones |
| `ideal` | número entero, opcional | Ídem |
| `activo` | sí / no | Desactivar en vez de borrar (RN-03) |
| `veces_usado` | número entero | Cuántas veces se ha comprado o gastado. Ordena la cuadrícula dentro de cada grupo y la propuesta de fruta y verdura (RN-43). Se actualiza solo |
| `icono` | texto, opcional | Dibujo de la pieza en la cuadrícula: un emoji de Apple (como 🍎) o el nombre de un dibujo propio de la carpeta `iconos/` (como `nispero.svg`) para las piezas sin emoji. Si está vacío (producto nuevo sin dibujo), se muestra la inicial |
| `creado_en` | fecha y hora | |

### `existencias` (lotes)

Lo que hay de cada producto, separado por lotes.

| Campo | Tipo | Notas |
|---|---|---|
| `id` | número | Interno |
| `producto_id` | → productos | |
| `zona` | `fresco` / `congelado` | RN-22 |
| `cantidad` | número entero ≥ 0 | En paquetes, unidades o cuartos |
| `caducidad` | fecha, opcional | Solo fresco (RN-26) |
| `fecha_congelacion` | fecha, opcional | Solo congelado (RN-23) |
| `raciones_por_paquete` | número entero, opcional | Solo carne (RN-35) |
| `creado_en` | fecha y hora | Para mostrar los lotes al preguntar de cuál restar (RN-25) |

Un lote que llega a 0 se borra solo. El stock de un producto es la suma de sus lotes.

### `codigos_barras`

| Campo | Tipo | Notas |
|---|---|---|
| `codigo` | texto | EAN-13 o EAN-8. **Único** (RN-49) |
| `producto_id` | → productos | Varios códigos por producto (RN-48) |
| `marca` | texto | Nombre propuesto por Open Food Facts o escrito a mano |
| `suma_por_escaneo` | número entero | 1 lata, 6 si es un pack… |
| `raciones` | número entero, opcional | Carne: raciones del paquete, para ponerlas solas (RN-35) |

### `movimientos`

El libro de entradas y salidas. Solo se añaden filas: nunca se modifican ni se borran.

| Campo | Tipo | Notas |
|---|---|---|
| `id` | número | Interno |
| `producto_id` | → productos | |
| `existencia_id` | → existencias, opcional | Lote afectado |
| `tipo` | `consumo` / `compra` / `ajuste` / `congelar` | RN-11 |
| `cantidad` | número entero | Positivo si entra, negativo si sale |
| `zona` | `fresco` / `congelado` | |
| `origen` | `qr` / `codigo_barras` / `inventario` / `ficha` / `lista` / `importacion` | Desde dónde se hizo (`inventario` = entrada manual, RN-21) |
| `codigo_leido` | texto, opcional | El QR o código de barras leído |
| `usuario_id` | → cuenta | Quién |
| `dispositivo` | texto | «iPhone de Miquel», «iPad»… |
| `creado_en` | fecha y hora | Cuándo |

### `lista_compra`

| Campo | Tipo | Notas |
|---|---|---|
| `id` | número | Interno |
| `producto_id` | → productos, opcional | Vacío si es texto libre |
| `categoria_id` | → categorias, opcional | Para las líneas de fruta y verdura por categoría (RN-42) |
| `texto` | texto, opcional | Texto libre (RN-45) |
| `cantidad` | número entero, opcional | |
| `origen` | `automatico` / `manual` / `propuesta` | `propuesta` = piezas de fruta y verdura (RN-43) |
| `estado` | `pendiente` / `comprado` / `quitado` | Con la fecha de `cerrado_en`, decide si una línea quitada vuelve al día siguiente (RN-47) |
| `creado_en`, `cerrado_en` | fecha y hora | |

Regla: como mucho una línea `pendiente` por producto y una por categoría (RN-40).

### `recetas` y `receta_ingredientes`

Vacías en la versión 1, preparadas para la siguiente: `recetas (id, nombre)` y `receta_ingredientes (receta_id, producto_id, cantidad)`.

### Cuentas

Las cuentas las gestiona Supabase (servicio de autenticación). No hay tabla propia de usuarios: los movimientos guardan el identificador de la cuenta.

## Lógica que vive en la base de datos

Para que ningún dispositivo pueda saltarse las reglas, estas operaciones son **funciones de la base de datos** y la app solo las llama:

| Función | Qué hace | Reglas |
|---|---|---|
| `registrar_movimiento(producto, tipo, cantidad, zona, lote, caducidad, raciones, origen, codigo, dispositivo)` | Resta del lote elegido (si se quita más de lo que hay, lo deja en 0), guarda el movimiento y actualiza las existencias, todo en un paso. Devuelve el stock que queda y si el producto ha entrado en la lista | RN-10, RN-14, RN-24, RN-25 |
| `congelar(producto, cantidad)` | Pasa stock fresco a un lote congelado con la fecha de hoy | RN-23 |
| `marcar_comprado(linea)` | Suma el stock (movimiento `compra`) y cierra la línea | RN-46 |
| `actualizar_lista(producto)` | Se ejecuta sola tras cada movimiento: añade, actualiza o quita la línea automática | RN-39 a RN-42 |
| `proponer_fruta_verdura(categoria)` | Devuelve piezas de temporada hasta el óptimo | RN-43 |

## Seguridad de los datos

- **Seguridad por filas (RLS):** cada tabla rechaza cualquier lectura o escritura que no venga de una de las dos cuentas de la casa.
- `movimientos` no admite modificaciones ni borrados.
- `productos.id` no se puede cambiar una vez creado.

## Importación inicial

Plantilla de una fila por producto con estas columnas: `nombre`, `categoria`, `ubicacion`, `cuenta_por`, `stock`, `minimo`, `ideal`, `admite_cuartos`, `raciones_por_unidad`, `temporada`. La importación crea los productos (con su ID), y el stock inicial entra como movimiento `compra` con origen `importacion`. Las frutas y verduras del [catálogo](CATALOGO_FRUTA_VERDURA.md) se cargan con sus raciones y temporada ya rellenas.

## Exportación

Un archivo con una hoja por tabla (productos, existencias, códigos, movimientos, lista). Sirve de copia de seguridad y tiene el mismo formato que la importación.
