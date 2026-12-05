# Despensa

Inventario doméstico de alimentos con códigos QR, lista de la compra automática y avisos de caducidad.

App web estática (HTML, CSS y JavaScript sin compilación) publicada en GitHub Pages, con los datos en Supabase.

Este repositorio solo contiene código. Nunca datos ni claves secretas.

## Estado

- `prueba-camara/`: prueba de lectura de QR de 2 cm y códigos EAN en el iPhone (tarea T-00).

## Librerías incluidas (`js/vendor/`)

- [zxing-wasm](https://github.com/Sec-ant/zxing-wasm) 3.1.8 (MIT): lectura de QR y códigos de barras.
- [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 2.0.4 (MIT): generación de QR.
