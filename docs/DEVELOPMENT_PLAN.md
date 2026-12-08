# Plan de desarrollo · Macrofase 1

Cómo construiremos la versión 1.0 en tareas pequeñas. Aprobado por Miquel el 5/12, con tres ajustes: prueba de cámara al principio (T-00), plantilla preparada por Claude (P-05a) y primer uso real tras el bloque C.

## Cómo trabajaremos

Para cada tarea:

1. Claude explica qué va a hacer y por qué.
2. Claude escribe el código y lo sube directamente al repositorio de GitHub (D-36). Los guiones SQL también quedan en el repositorio.
3. Miquel pega los guiones SQL en Supabase cuando toque, siguiendo instrucciones paso a paso.
4. Miquel lo prueba en su iPhone con la lista de comprobación de la tarea.
5. Si funciona, se marca como hecha y se actualiza la documentación. Si no, se corrige antes de seguir.

Ninguna tarea cambia algo ya aprobado sin preguntar antes.

## Preparación (antes de programar)

| Tarea | Qué | Quién |
|---|---|---|
| P-01 ✅ | Crear el repositorio público `despensa` en GitHub (la cuenta ya existe) y dar acceso a Claude | Miquel, con guía |
| T-00 ✅ | **Prueba de cámara mínima** (sin Supabase): página que solo lee un QR de 2 cm y un EAN, publicada en GitHub Pages | Claude; prueba Miquel |
| P-02 ✅ | Crear la cuenta gratuita de Supabase y el proyecto (región de la UE) | Miquel, con guía |
| P-03 ✅ | Crear las dos cuentas de usuario en Supabase y cerrar el registro de cuentas nuevas | Miquel, con guía |
| P-04 ✅ | Subir la documentación y la carpeta `iconos/` al repositorio | Claude |
| P-05a ✅ | Preparar la plantilla de importación, ya cargada con el catálogo de fruta y verdura | Claude |
| P-05 | Rellenar la plantilla de importación con la lista de productos | Miquel |

## Tareas de la versión 1.0

Ordenadas por dependencias. Cada bloque termina con algo que se puede probar.

### Bloque A · Cimientos

| Tarea | Qué | Depende de |
|---|---|---|
| T-01 ✅ | Guion SQL 1: tablas, ID automático `DSP-0001` y seguridad por filas | P-02 |
| T-02 ✅ | Guion SQL 2: funciones `registrar_movimiento`, `congelar`, `marcar_comprado`, `actualizar_lista` | T-01 |
| T-03 ✅ | Esqueleto de la app: entrar con contraseña, barra inferior y pantallas vacías, publicado en GitHub Pages | P-01, P-03 |
| T-04 | **Prueba de cámara en el iPhone:** leer un QR de 2 cm y un EAN desde Safari y desde la pantalla de inicio | T-03 |

*Si T-04 falla, nos paramos y revisamos la librería o el tamaño del QR antes de seguir.*

### Bloque B · Productos e inventario

| Tarea | Qué | Depende de |
|---|---|---|
| T-05 ✅ | Inventario: lista, buscador y filtro por ubicación | T-01, T-03 |
| T-06 ✅ | Alta y edición de producto; desactivar | T-05 |
| T-07 ✅ | Ficha: stock fresco y congelado, ajuste manual, congelar | T-02, T-06 |
| T-08 ✅ | Ajustes: categorías, ubicaciones y objetivos | T-05 |
| T-09 | Importación desde la plantilla, con el catálogo de fruta y verdura | T-06, P-05 |

### Bloque C · Escaneo

| Tarea | Qué | Depende de |
|---|---|---|
| T-10 ✅ | Panel: cámara, marco, cantidad, modo − / + y botón central | T-04, T-07 |
| T-11 ✅ | Registrar con QR: tarjeta de resultado, pregunta Nevera / Congelado, sin dobles, aviso de lista | T-10 |
| T-12 ✅ | Modo + con caducidad opcional, y entrada manual desde el inventario | T-11 |
| T-13 ✅ | Códigos de barras: asignación la primera vez y Open Food Facts | T-11 |
| T-14 ✅ | QR de categoría: cuadrícula de fruta y verdura (mitades y cuartos); carne con raciones por paquete | T-11 |
| T-15 | Hoja A4 de QR por ubicación; imprimir y probar con la hoja real | T-06 |

**Primer uso real:** al terminar el bloque C, Miquel empieza a usar la app para restar productos y anota lo que moleste.

### Bloque D · Lista y caducidades

| Tarea | Qué | Depende de |
|---|---|---|
| T-16 ✅ | Lista automática: mínimos, cantidades, comprado, quitar, añadir a mano | T-02, T-05 |
| T-17 ✅ | Objetivos por categoría y propuesta de fruta y verdura con aviso ±20 % y «Preparar compra» | T-16, T-14 |
| T-18 ✅ | «Caducidad» en el panel y pantalla de caducidades | T-12 |

### Bloque E · Cierre

| Tarea | Qué | Depende de |
|---|---|---|
| T-19 | Sin conexión: instalable en pantalla de inicio, copia local y aviso | T-05, T-16 |
| T-20 | Exportar a archivo | T-05 |
| T-21 | Vista de iPad y Mac (menú lateral) | T-05 a T-18 |
| T-22 | Pruebas completas del TEST_PLAN en los tres dispositivos y corrección de errores | Todo |
| T-23 | Carga real de productos, impresión y plastificado de las hojas, puesta en marcha | T-22 |

## Después de la puesta en marcha

- Dos semanas de uso real anotando lo que molesta o falla.
- Revisión conjunta y decisión sobre la versión 1.1 (recetas y buscador).

## Mantener la documentación al día

Cada tarea que cambie una regla, una tabla o una pantalla actualiza el documento correspondiente y, si es una decisión nueva, [DECISIONS](DECISIONS.md).
