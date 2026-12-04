# JADH Store — API del proveedor de recargas (Etapa 5)

Fuente: documentación del panel de JADH (pegada por el usuario el 3/12/2026). Probado el 3/12 **solo con endpoints de lectura** (`/balance` y `/products`): responden bien con nuestra clave. **No se hizo ninguna recarga.**

- **URL base:** `https://jadh.co/api/v1` (solo HTTPS). Ojo: no es `jadh.shop` (ese es el sitio web, que además no responde desde acá).
- **Auth:** header `X-API-Key: <clave>` (también acepta `Authorization: Bearer <clave>`). La clave está en `PixieShop/.env` como `JADH_API_KEY` (ignorado por Git; **nunca** subirla: el repo es público). Va solo en el backend.
- La API usa **el mismo saldo y precios** que la cuenta en la web. Los precios del catálogo son de costo (moneda de la cuenta, aparentemente USD): **no copiarlos al repo**.

## Endpoints

| Método | Ruta | Uso |
|---|---|---|
| GET | `/balance` | `{ ok, user: { user_id, name, balance } }` |
| GET | `/products` | Catálogo habilitado para la cuenta, con nuestro precio de costo. `products[]`: `product_id`, `name`, `slug`, `category`, `mode`, `fields[]`, `packages[]` (`package_id`, `name`, `price`, `available`, `stock?`) |
| POST | `/verify-name` | Cuerpo `{ player_id, product_id }` (sin `player_id` → 400 `id_invalido`). **Para Free Fire (63, 59 y 57) JADH la tiene APAGADA**: responde 503 `verificacion_no_disponible` ("No afecta a las recargas: puedes recargar igualmente"). Límite 15/min |
| POST | `/recharge` | Crea una orden (ver abajo). **Gasta saldo** |
| GET | `/orders/{order_id}` | Estado de una orden (id inexistente → 404 `orden_no_encontrada`). Consultar cada 2–3 s como mínimo |
| GET | `/orders?external_order_id=…` | Lista (`{ ok, orders: [], page, has_more }`); también acepta `order_id` y `status`. Sirve para encontrar una orden por nuestra referencia |

`mode`: `"id"` recarga directa a un ID de jugador · `"pin"` entrega códigos · `"solicitud"` lo procesa un operador.
`fields` dice qué mandar. `player_id2` (zona/servidor) es obligatorio si aparece. Un campo con `options` solo acepta uno de sus `value`. Un campo `fields.clave` va dentro del objeto `fields`. `available: false` = sin stock o pausado → la recarga se rechaza.

### POST /recharge
| Campo | Tipo | Requerido | Notas |
|---|---|---|---|
| `package_id` | number | Sí | del catálogo |
| `product_id` | number | Recomendado | valida que el paquete sea de ese producto |
| `player_id` | string | en `mode: "id"` | solo números, 5–20 dígitos |
| `player_id2` | string | si el producto lo pide | zona/servidor |
| `quantity` | number | No | solo `pin`, 1–20 |
| `external_order_id` | string | **Siempre** | nuestra referencia única (letras, números, `_ . : -`, máx. 64). Da idempotencia: reintentar con el mismo valor devuelve la orden original sin cobrar dos veces. Usar nuestro código de pedido (`AB790-803`) |
| `fields` | object | en `solicitud` | |
| `wait` | boolean | No | `false` = 202 inmediato sin esperar |

Respuesta: si termina en menos de 8 s → **200** con el resultado; si no → **202** y se consulta el estado. **Nunca reenviar una orden que recibió 202.** Saldo insuficiente (contando lo que ya está en cola) → **402**.

## Cómo funciona la cola
- Cada recarga entra a una cola y se procesa en orden. Las recargas por ID del mismo juego van **de a una por cuenta**.
- El saldo se descuenta cuando la orden sale de la cola. Si falla, se **reembolsa solo**.
- Tiempo máximo en cola: 15 min (después se cancela sin cobro).

## Estados de una orden → nuestros estados
| JADH | Significado | En Pixie y Eze |
|---|---|---|
| `en_cola` | esperando turno, todavía sin cobrar | Pedido pendiente |
| `procesando` | en proceso con el proveedor | Pedido pendiente |
| `en_revision` | el proveedor no confirmó; se revisa a mano y termina en completada o fallida. **No reenviar** | Entrega demorada (`demorado`) |
| `completada` | entregada | Pedido entregado |
| `fallida` | no se hizo; ver `error_code`; si se cobró, `refunded: true` | Revisar: reintentar o devolver el dinero al cliente |

## Límites (por cuenta salvo que diga IP)
| Límite | Valor |
|---|---|
| Solicitudes totales | 60/min |
| Recargas (`POST /recharge`) | 20/min |
| Órdenes en cola o en proceso | 30 a la vez |
| Solicitudes simultáneas | 3 |
| Recargas con ID inválido | 10 cada 10 min → **pausa las recargas por ID de la cuenta** |
| Verificación de nombre | 15/min |
| Por IP | 120/min |
| Autenticación fallida | 20 cada 5 min por IP → bloqueo temporal |
| Cuerpo | 4096 bytes JSON |

Al pasarse: **429** con `Retry-After`, `X-RateLimit-Limit`, `X-RateLimit-Remaining`.
⚠️ 10 recargas con ID inválido en 10 min pausan las recargas por ID de la cuenta. Como para Free Fire no hay verificación, nos cuidamos así: (1) el comprador tiene que tildar "Revisé mi ID" en el carrito cuando no se puede verificar; (2) `failure-guard.ts` pausa nuestras recargas si hay 5 fallidas en 10 min. Si algún día JADH activa la verificación, un ID inválido no se recarga nunca.

## Catálogo de Free Fire (3/12/2026)
Los 6 paquetes de la tienda (110, 341, 572, 1166, 2398, 6160) existen en JADH. Productos de Free Fire disponibles:

| product_id | Nombre | mode | package_id (110 → 6160) |
|---|---|---|---|
| 63 | Freefire Automático | id | 314, 315, 316, 317, 318, 319 |
| 59 | Freefire Latam | id | 277, 278, 279, 280, 281, 282 (+ Pase Booyah, tarjetas semanal/mensual, pases de nivel) |
| 57 | Freefire Recargas Directas | id | 269–274 (100+10, 310+31, 520+52, 1060+106, 2160+218, 5600+560) |
| 55 | Freefire Paquetes | id | 262 Tarjeta Semanal, 263 Tarjeta Mensual |
| 32 | Freefire Chile | **pin** | 150–155 (códigos, con stock) |

Además hay otros juegos (Bloodstrike, Mobile Legends, Honor of Kings, PUBG, Marvel Rivals, Arena Breakout) y gift cards (Netflix, Nintendo, Razer, Roblox, Steam).

## Pendiente de confirmar con el proveedor
1. **Cuál producto de Free Fire sirve para cuentas de Argentina** (región/servidor): "Automático" (63), "Latam" (59) o "Recargas Directas" (57). Diferencias entre los tres.
3. Moneda de los precios y del saldo.
4. Si hay que habilitar la IP del servidor.

## Reglas al integrar
- Probar solo lectura (`/balance`, `/products`, `/verify-name` cuando sepamos el formato). **No llamar a `/recharge` sin permiso explícito.**
- Guardar en nuestra base cada orden enviada con su `external_order_id` y la respuesta completa.
- Un pedido del cliente con varios paquetes = varias órdenes (una por paquete), cada una con `external_order_id` propio (ej. `AB790-803-1`).

## Estado de la integración (3/12/2026)
- Etapas A–D listas y probadas contra el **JADH simulado** (`JADH_MODE=mock`): pedidos, verificación del ID, recarga automática con cola, seguimiento, reintentos idempotentes y todos los estados (al toque, 202 lenta, revisión, fallida, sin saldo, ID inválido). Código en `Backend/src/integrations/jadh/` y `Backend/src/modules/fulfillment/`.
- Con el JADH real solo se probó lectura (`npm run jadh:check`).
- **Etapa E (primera recarga real) bloqueada hasta tener:** formato de `/verify-name`, ruta de consulta de una orden, confirmación del producto para Argentina y **permiso explícito** para gastar saldo. Sin `/verify-name` el motor no recarga (por seguridad, nunca se recarga un ID sin verificar).

## Averiguado consultando la API (4/12/2026, solo lectura, sin gastar)
- `POST /verify-name` existe y pide `{ player_id, product_id }`, pero para Free Fire está apagada (503 `verificacion_no_disponible`). El formato de la respuesta cuando está activa no se pudo ver (el cliente acepta `name`, `player_name`, `nickname` o `nick`).
- `GET /orders/{order_id}` y `GET /orders?external_order_id=` existen. La cuenta todavía no tiene órdenes por API, así que el formato exacto de una orden se confirma con la primera recarga real.
- Quedan pendientes solo: qué producto sirve para Argentina, la moneda y si hay que habilitar la IP del servidor.
