# Arquitectura

Resumen técnico de cómo está montada la Despensa Inteligente. Recoge la arquitectura aprobada en la fase 4 ([documento original](https://claude.ai/artifact/LwQUqXkjte5a4Pvo4zevEm)) y añade los detalles necesarios para programar.

## En una frase

Una página web estática publicada gratis en **GitHub Pages** que lee y escribe directamente en **Supabase** (base de datos gratuita), y que se abre en Safari en el Mac, el iPad y el iPhone.

## Piezas del sistema

```
  iPhone ─┐
  iPad   ─┼──  Safari ── App web (HTML + CSS + JavaScript)
  Mac    ─┘                 │   publicada en GitHub Pages (HTTPS)
                            │
                            ▼
                ┌───────────────────────────┐
                │  Supabase                 │
                │  · Cuentas (2)            │
                │  · Base de datos          │
                │  · Reglas y funciones     │
                └───────────────────────────┘
                     ▲               ▲
       - - - - - - - ┘               └ - - - - - - -
       Macrofase 2: app Mudita       Macrofase 3: Raspberry Pi
       (Android, sin Google)         (lector 2D USB + pantalla táctil)

  Open Food Facts ◄── solo para sugerir el nombre de un código de barras nuevo
```

GitHub Pages solo entrega los archivos de la página. Todo lo que se lee o se registra va directamente a Supabase.

## Capas

Se separan cuatro capas para que las macrofases 2 y 3 reutilicen todo lo posible:

| Capa | Qué contiene | ¿Se reutiliza en Mudita / Raspberry? |
|---|---|---|
| **Datos y reglas** | Tablas, funciones y seguridad en Supabase | Sí, tal cual |
| **Acceso a datos** | Un módulo de JavaScript que llama a las funciones de Supabase | La idea sí; el código se reescribe para Android |
| **Lectura de códigos** | Cámara + librería de lectura (web), cámara del Mudita o lector USB (Raspberry) | No: cada dispositivo tiene la suya, pero todas entregan el mismo texto (`DSP-0042`, `CAT-FRUTA` o un EAN) |
| **Interfaz** | Pantallas | No: cada dispositivo tiene su diseño |

Como las reglas viven en la base de datos (ver [DATA_MODEL](DATA_MODEL.md)), un dispositivo nuevo solo tiene que leer un código y llamar a `registrar_movimiento`.

## Tecnologías

| Pieza | Elección | Por qué |
|---|---|---|
| Alojamiento de la app | GitHub Pages | Gratis, con HTTPS (Safari solo deja usar la cámara con HTTPS), sin servidor que mantener |
| Base de datos y cuentas | Supabase, plan gratuito | PostgreSQL con reglas por filas, cuentas incluidas, datos exportables, sin dependencia de Google (necesario para el Mudita) |
| Lenguaje de la app | HTML, CSS y JavaScript sin paso de compilación | Los archivos se pueden subir a GitHub desde el navegador. No hace falta instalar nada en el Mac |
| Conexión con Supabase | Librería oficial `supabase-js`, incluida como archivo en el proyecto | No depende de servicios externos para cargar |
| Lectura de QR y códigos de barras | Librería de código abierto basada en ZXing compilada a WebAssembly (por ejemplo `zxing-wasm`), incluida en el proyecto | Safari en iOS no trae lector propio para webs. La misma librería lee QR, EAN-13 y EAN-8. *Se confirmará con una prueba en el iPhone (tarea T-04)* |
| Generación de QR | Librería pequeña de código abierto (por ejemplo `qrcode-generator`) | Genera los QR de la hoja dentro de la propia página |
| Sin conexión | Web instalable (manifiesto + *service worker*) y copia local del último inventario | Permite abrirla desde la pantalla de inicio y consultar sin Internet |
| Nombres de marcas | API pública de Open Food Facts | Gratis, sin cuenta, 15 consultas por minuto; solo se consulta la primera vez que entra un código |

Todas las librerías se guardan dentro del proyecto (no se cargan de otras webs), con su licencia.

## Flujos principales

### Registrar una salida con QR

1. La cámara está abierta en el panel. El usuario elige modo y cantidad (por defecto −1).
2. La librería lee el QR que está dentro del marco y la app muestra el nombre del producto. No se registra nada todavía.
3. Al pulsar el botón central, la app llama a `registrar_movimiento`.
4. La base de datos comprueba el stock, guarda el movimiento, actualiza el lote y, si hace falta, la lista de la compra. Todo en un paso.
5. La app muestra «−1 · Yogur natural · Quedan 1» y, si corresponde, «Añadido a la lista». Vuelve a −1.

### Sincronización entre dispositivos

No hay copias que sincronizar: los tres dispositivos leen y escriben en la misma base de datos. Cada vez que se abre o se vuelve a la app, se recargan los datos. Como mejora opcional, Supabase puede avisar en tiempo real de los cambios.

### Sin conexión

- La app guarda en el dispositivo una copia del último inventario y de la lista.
- Sin Internet, se puede consultar esa copia y la app muestra un aviso claro: «Sin conexión: puedes consultar, pero no registrar».
- Los botones de registro se desactivan. No hay cola de movimientos pendientes en la web (sí la habrá en la Raspberry Pi).

## Seguridad y privacidad

- **Cuentas:** correo y contraseña para cada uno. El registro de cuentas nuevas está cerrado en Supabase.
- **Reglas por filas (RLS):** la base de datos rechaza cualquier lectura o escritura que no venga de una de las dos cuentas.
- **Clave pública:** la app lleva la clave pública («anon») de Supabase, que está pensada para ir en el navegador. Sin una de las dos cuentas no da acceso a nada. La clave secreta («service role») **nunca** se sube a GitHub.
- **Repositorio público:** GitHub Pages gratuito exige que el repositorio sea público. Solo contiene el código de la app, nunca datos ni contraseñas.
- **Terceros:** a Open Food Facts solo se envía el número del código de barras.
- **Sesión:** queda abierta en cada dispositivo para no escribir la contraseña cada vez. Si se pierde un móvil, se cambia la contraseña y se cierran sus sesiones desde Supabase.

## Copias de seguridad y mantenimiento

- **Copias:** el plan gratuito no ofrece copias descargables. La app tiene un botón «Exportar» en Ajustes que descarga todo en un archivo. Recomendación: una vez al mes, guardado en iCloud.
- **Pausa por inactividad:** Supabase pausa los proyectos gratuitos tras 7 días sin uso. Con uso diario no ocurre. Si ocurre (vacaciones), se reactiva con un clic desde su web sin perder datos.
- **Actualizar la app:** subir los archivos nuevos al repositorio desde el navegador. GitHub Pages la publica en uno o dos minutos.
- **Cambios en la base de datos:** se hacen pegando un guion SQL en el editor de la web de Supabase. Cada cambio se guarda numerado en la carpeta `supabase/` del repositorio.

## Costes

| Macrofase | Coste mensual |
|---|---|
| 1. Web | 0 € (GitHub Pages + Supabase gratis) |
| 2. Mudita Kompakt | 0 € |
| 3. Raspberry Pi | Solo el hardware (Raspberry, lector 2D, pantalla táctil, fuente) |

El plan gratuito de Supabase sobra para más de 100 productos y años de movimientos. Solo tendría sentido pagar el plan Pro si no se quiere la pausa por inactividad.

## Estructura prevista del repositorio

```
/                     ← publicado por GitHub Pages
├── index.html        la app
├── css/              estilos
├── iconos/           56 dibujos propios (SVG) de fruta y verdura sin emoji
├── js/
│   ├── datos.js      acceso a Supabase
│   ├── escaner.js    cámara y lectura de códigos
│   ├── pantallas/    panel, inventario, ficha, lista, caducidades, ajustes
│   └── vendor/       librerías incluidas (supabase-js, lector, generador de QR)
├── manifest.json     para instalar en la pantalla de inicio
├── sw.js             funcionamiento sin conexión
├── supabase/         guiones SQL numerados (tablas, funciones, seguridad, datos iniciales)
├── plantillas/       plantilla de importación
├── docs/             esta documentación
└── README.md
```

## Riesgos conocidos

| Riesgo | Qué haremos |
|---|---|
| iOS vuelve a pedir permiso de cámara de vez en cuando cuando la app se abre desde la pantalla de inicio | Probarlo en el iPhone en la primera versión (T-04). Si molesta, usarla desde Safari normal |
| La lectura de QR de 2 cm en la hoja es lenta con poca luz | Probarlo con la hoja real impresa (T-04, T-15) y ajustar tamaño o nivel de corrección |
| Pausa de Supabase en vacaciones | Avisos por correo de Supabase; reactivar con un clic |
| Se pierde el acceso a la cuenta de Supabase | Exportación mensual y cuenta de recuperación |
