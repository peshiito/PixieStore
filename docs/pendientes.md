# Pixie y Eze Recargas — lo que queda (al 15/12/2026)

## Regla fija
**No gastar saldo en JADH.** Todo se prueba con el simulador (`JADH_MODE=mock`). Contra la API real, solo lectura (`npm run jadh:check`). La primera recarga real la decide y la hace el usuario.

## Pedirle a JADH / a Ezequiel
1. ~~Formato de `/verify-name` y ruta de consulta de órdenes~~: ✔ averiguados consultando la API (ver `docs/jadhstore.md`). Para Free Fire JADH no verifica nombres; la tienda pide al comprador confirmar su ID y frena sola si se acumulan fallas.
3. Qué producto de Free Fire sirve para cuentas de **Argentina** (hoy está "Freefire Automático", 63).
4. Moneda del saldo/precios y si hay que habilitar la IP del servidor.
5. Precios reales de venta de los 6 paquetes (hoy son de ejemplo).
6. Datos del negocio para las páginas legales (`Frontend/src/data/business.js`): razón social, CUIT, domicilio, email, WhatsApp, horario y plazos. Y revisión de un abogado de términos, privacidad y devoluciones.

## Etapas que siguen
- **E · Primera recarga real**: el código ya está listo. Falta saber qué producto de Free Fire sirve para Argentina (punto 3) y que el usuario haga UNA recarga de 110 💎 a su propio ID para confirmar el formato real de las respuestas.
- **Etapa 4 · Pagos con Chytapay**: ✔ hecho en modo **simulado** (cobro por pedido, avisos firmados, revisión de montos, vencimiento). Falta solo lo real: credenciales del Portal de Ezequiel (sandbox para probar sin plata, después live), conexión OAuth de su cuenta y el widget de pago (copiar de StarPage). **Un cobro real mueve plata: nos frenamos ahí.**
- **Etapa 6 · Reseñas**: ✔ se guardan en la base con captura opcional; 1–3 estrellas a moderación (desde el panel), 4–5 se publican solas.
- **Etapa 7 · Panel de administración**: ✔ hecho en `/panel` (pedidos, pagos en revisión, fallidos para devolver o reintentar, saldo de JADH, precios, reseñas, arrepentimientos y equipo con permisos). Falta crear el usuario real de Ezequiel con `npm run admin:create -- --email … --name Ezequiel --owner` (lo hace él, con su contraseña).
- **Panel de Ezequiel (finanzas y control)**: ✔ backend y frontend (Sin entregar, Finanzas con Excel y por canal, Tienda con cargas/mantenimiento/dólar/comisión/stock). ✔ Stock según el saldo de JADH y carrito con tope. ✔ La tienda muestra el mantenimiento. ✔ Probado en el navegador (15/12): la caída simulada de JADH pone la tienda y el portal en mantenimiento solos y vuelven solos; un ayudante sin permisos no ve ni entra a Finanzas, Paquetes, Tienda ni Revendedores.
- **Panel, extras (15/12)**: ✔ notas internas por pedido, ✔ Equipo → Actividad (quién hizo qué), ✔ reordenar paquetes, ✔ sector Revendedores con resumen, cuentas, precios y pedidos.
- **Revendedores (R1–R8)**: ✔ todo hecho con saldo cargado a mano y JADH simulado, incluida la demo (R8). ✔ **Carga de saldo por Binance** (17/12, decidido: revendedores por Binance, la tienda por Chytapay) hecha y probada con Binance SIMULADO. Para usarla de verdad falta: una clave de API de Binance de Ezequiel **solo lectura** (historial de Binance Pay) en el `.env` del servidor con `BINANCE_MODE=live` (guía para él: `docs/binance-guia.html`; control: `npm run binance:check`; después, una carga real mínima de prueba), y que cargue su Binance ID en Revendedores → Productos y precios. Falta también el "olvidé mi contraseña" por email (hoy se resuelve por WhatsApp con Ezequiel).
- **Avisos por WhatsApp/email a Ezequiel**: quedan para cuando haya dominio y cuenta de envío.
- **Etapa 8 · Deploy**: servidor, dominio, HTTPS (Caddy como en StarPage), base en producción sin permisos globales y backups.

## Antes de publicar
- Borrar el usuario de prueba del panel (`dueno@prueba.local`, solo existe en la base local) y usar una dirección del panel difícil de adivinar.
- ~~Sacar `/errores`, `/errores/romper` y "Simular otro resultado"~~: ✔ desde el 15/12 solo existen en desarrollo y en la demo.
- Borrar el ayudante de prueba `ayudante.pedidos@prueba.local` (solo base local).
- Quitar el aviso de borrador de las páginas legales cuando estén revisadas.
- Revisar que los pedidos de muestra no estén en la base de producción (el seed ya no los crea con `NODE_ENV=production`).

## Para retomar
- Backend: `cd Backend && docker compose --env-file .env up -d && npm run dev` (API en :4100).
- Frontend: `cd Frontend && npm run dev`. Panel: `cd Panel && npm run dev` (:5181).
- Si `docker compose up` dice que el 3312 está ocupado, MySQL ya corre en Docker Desktop: usar `docker --context desktop-linux …`.
- Checks: en `Backend/`, `npm run typecheck && npm run lint && npm test`.
- Detalle técnico completo en `CLAUDE.md` y `docs/jadhstore.md`.
