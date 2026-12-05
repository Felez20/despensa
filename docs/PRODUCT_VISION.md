# Visión del producto

## El problema

En casa hay más de 100 productos repartidos entre la nevera, el congelador y los armarios. Saber qué queda obliga a abrir puertas, la lista de la compra se hace de memoria y a veces algo caduca sin que nadie se dé cuenta.

## La idea: un almacén de hospital en casa

En un hospital, cada planta tiene un almacén conectado con uno central. Cada vez que se retira material se registra la salida, las existencias se actualizan y, cuando hace falta, el almacén central repone.

En la Despensa Inteligente:

| Hospital | Casa |
|---|---|
| Almacén de planta | Los armarios, la nevera y el congelador |
| Mostrador de la planta | La app en el iPhone, el iPad o el Mac |
| Almacén central | La base de datos (Supabase) |
| Libro de entradas y salidas | El registro interno de movimientos |
| Pedido de reposición | La lista de la compra automática |

## Objetivo

Saber en todo momento **qué hay, cuánto queda y qué hay que comprar**, con el mínimo esfuerzo posible.

## Usuarios

- **Miquel** y **su pareja**. Dos cuentas con los mismos permisos.
- Uso diario, sobre todo desde el iPhone en la cocina. El iPad y el Mac sirven para revisar el inventario, dar de alta productos e imprimir la hoja de QR.

## Principios

1. **Rápido.** Registrar una salida es enfocar un QR y pulsar un botón. Nada más.
2. **Minimalista.** Pocas pantallas, pocos colores y solo la información que hace falta.
3. **Fiable.** El stock nunca se escribe a mano: cada cambio es un movimiento anotado, así que las cifras siempre cuadran.
4. **Estable en el tiempo.** El identificador y el QR de un producto no cambian nunca, aunque cambie su nombre.
5. **Sin coste ni instalaciones.** Funciona en Safari, con servicios gratuitos.
6. **Un solo inventario.** Las versiones futuras (Mudita Kompakt y Raspberry Pi) se conectarán al mismo inventario, sin copias separadas.

## Cómo sabremos que funciona

- Registrar una salida lleva menos de 5 segundos desde que la app está abierta.
- Después de un mes de uso, el inventario de la app coincide con lo que hay en casa (salvo errores corregidos con ajustes).
- La lista de la compra se genera sola y no hace falta repasar los armarios antes de ir a comprar.
- Ningún producto caduca sin que antes haya salido el aviso de «Caducidad» en rojo.

## Qué no es (por ahora)

- No es una app de nutrición ni cuenta gramos o calorías: las cantidades son siempre números enteros.
- No envía notificaciones al móvil.
- No muestra un historial de movimientos (se guarda, pero no se ve).
- No registra lo que se tira.

Todo esto está apuntado en el [ROADMAP](ROADMAP.md) para más adelante.

## Las tres macrofases

1. **Web en Mac, iPad e iPhone** (prioridad absoluta).
2. **App para Mudita Kompakt**, con pantalla E Ink.
3. **Terminal fijo con Raspberry Pi** y lector de QR como el de un supermercado.

Las tres comparten datos, identificadores y reglas.
