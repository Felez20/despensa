# Hoja de ruta

Tres macrofases que son etapas de un mismo sistema: un solo inventario, los mismos ID y las mismas reglas. Cada etapa empieza cuando la anterior está consolidada.

## Macrofase 1 · Web en Mac, iPad e iPhone

**Prioridad absoluta.** Sin Claude Code ni herramientas de programación en el Mac: Claude prepara los archivos y Miquel los sube a GitHub desde el navegador.

### Versión 1.0 (MVP)

Todo lo marcado como **MVP** en [REQUIREMENTS](REQUIREMENTS.md):

- Dos cuentas con contraseña.
- Productos con ID fijo y QR permanente; importación inicial desde plantilla.
- Inventario con fresco y congelado, ubicación fija y congelar.
- Panel con cámara: elegir − / + y cantidad, enfocar y pulsar.
- Códigos de barras de marcas, con nombre sugerido por Open Food Facts.
- Fruta y verdura por raciones y temporada; carne, embutido y queso como productos únicos; mitades y cuartos.
- Caducidades con avisos de color.
- Mínimos y lista de la compra automática, con propuesta de fruta y verdura.
- Hoja A4 de QR por ubicación.
- Consulta sin conexión y exportación.

**Termina cuando:** se cumplen los criterios de aceptación del [TEST_PLAN](TEST_PLAN.md) y la hoja de QR está impresa, plastificada y en uso.

### Versión 1.1

- Recetas (las tablas ya existen, vacías).
- Buscador (por definir con Miquel).

### Más adelante

- Notificaciones de caducidad al móvil.
- Historial de movimientos visible.
- Fecha recomendada de consumo para congelados.
- Salida de tipo «tirado».

## Macrofase 2 · App para Mudita Kompakt

Una app propia, desarrollada con Claude Code, conectada al mismo inventario de Supabase.

**Antes de elegir tecnología hay que confirmar** (sin dar nada por supuesto, porque no es un Android convencional):

- Versión de MuditaOS K y en qué versión de Android se basa.
- Cómo se instalan apps de terceros (APK) con los mecanismos que admite Mudita.
- Que no hay servicios de Google (la app no puede depender de ellos; Supabase no los necesita).
- Acceso a la cámara desde una app de terceros y calidad para leer QR de 2 cm y códigos EAN.
- Rendimiento y memoria disponibles.
- Comportamiento de la pantalla E Ink (refrescos, tiempos).

**Alcance previsto:** consultar el inventario y la lista, y registrar salidas y entradas por QR si el hardware lo permite. Diseño E Ink descrito en [UX_UI](UX_UI.md).

**Primer paso:** una prueba mínima instalada en el teléfono (abrir la cámara, leer un QR y llamar a Supabase) antes de construir nada más.

## Macrofase 3 · Terminal con Raspberry Pi

Un terminal fijo junto a la despensa con lector como el de las cajas del supermercado.

**A estudiar:**

- Modelo de Raspberry Pi adecuado y fuente de alimentación.
- **Lector 2D** (no láser 1D, que no lee QR) por USB que funcione como teclado (USB HID), capaz de leer QR y EAN.
- Pantalla táctil, necesaria para elegir la fruta y la verdura.
- Interfaz a pantalla completa con arranque automático.
- **Cola de escaneos sin Internet:** si se corta la conexión, los guarda y los envía al volver, respetando las reglas de la base de datos.
- Recuperación tras cortes de luz y reinicios.
- Ubicación física y montaje.

**Coste:** solo el hardware. El servicio sigue siendo gratis.

## Lo que no cambia entre macrofases

- El ID de producto (`DSP-0042`) y los QR de categoría (`CAT-FRUTA`…).
- Las hojas de QR plastificadas.
- Las tablas y las funciones de Supabase.
- Las reglas de negocio.
