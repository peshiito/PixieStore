# JADH Store — proveedor de recargas (Etapa 5)

Estado al 3/12/2026: **sin documentación todavía; no se hizo ninguna compra ni llamada de compra.**

## Lo que sabemos
- El cliente pasó una **clave de API** (prefijo `jadh_`). Está en `PixieShop/.env` como `JADH_API_KEY` (archivo ignorado por Git: el repo es público, **nunca** subir la clave).
- El sitio del proveedor es **`https://jadh.shop`** (el dominio resuelve a `187.124.230.146`). `jadhstore.com` no existe.
- Desde nuestra conexión **`jadh.shop` no responde** (timeout en 443 y 80). Posibles causas: caído, o solo acepta IPs habilitadas (como RecargasAmérica, que tiene `IP_NOT_ALLOWED`).
- No hay documentación pública de la API en internet.

## Referencia encontrada (no oficial)
Un proyecto público (`github.com/leomarbriceno25-a11y/gamersrevender`, archivo `jadh_api.py`) se integra con `jadh.shop` **sin API**: inicia sesión con email/contraseña (`POST /login`) y compra **pines** de Free Fire (`POST /purchase` con `item_id` y `package_id`, ej. ítem 32 = "freefire-chile", paquetes 150–155 para 100–5000 diamantes) leyendo los códigos de la página de confirmación. Eso es scraping: **no lo usamos**. Sirve solo para saber que JADH vende Free Fire (al menos como pines) y que hay paquetes por ID.

## Qué falta pedir al proveedor / a Ezequiel
1. La documentación de la API (URL base, cómo se manda la clave, endpoints).
2. Si hay que habilitar la IP del servidor (lista blanca).
3. Si la recarga es **directa por ID de jugador** o por **pines** (código que después se canjea). Cambia el flujo de entrega.
4. Endpoints de solo lectura para probar sin gastar: saldo, catálogo/precios, consultar estado de un pedido, validar ID.

## Reglas al integrar (Etapa 5)
- La clave va solo en el backend (variable de entorno), nunca en el frontend.
- Probar primero solo endpoints de lectura. **No comprar nada** sin permiso explícito.
- Guardar en nuestra base cada pedido al proveedor con su respuesta completa e idempotencia (ver `../StarPage/docs/recargasamerica-api.md` como modelo).
