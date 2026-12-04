# Pixie y Eze Recargas — lo que queda (al 3/12/2026)

## Regla fija
**No gastar saldo en JADH.** Todo se prueba con el simulador (`JADH_MODE=mock`). Contra la API real, solo lectura (`npm run jadh:check`). La primera recarga real la decide y la hace el usuario.

## Pedirle a JADH / a Ezequiel
1. Formato de `POST /verify-name` (sin esto el sistema no recarga en real: nunca recarga un ID sin verificar).
2. Ruta para consultar el estado de una orden.
3. Qué producto de Free Fire sirve para cuentas de **Argentina** (hoy está "Freefire Automático", 63).
4. Moneda del saldo/precios y si hay que habilitar la IP del servidor.
5. Precios reales de venta de los 6 paquetes (hoy son de ejemplo).
6. Datos del negocio para las páginas legales (`Frontend/src/data/business.js`): razón social, CUIT, domicilio, email, WhatsApp, horario y plazos. Y revisión de un abogado de términos, privacidad y devoluciones.

## Etapas que siguen
- **E · Primera recarga real** (cuando lleguen los puntos 1–3): completar `/verify-name` y la consulta de orden en `Backend/src/integrations/jadh/jadh.client.ts`, probar con el simulador y que el usuario haga una recarga de 110 💎.
- **Etapa 4 · Pagos con Chytapay**: ✔ hecho en modo **simulado** (cobro por pedido, avisos firmados, revisión de montos, vencimiento). Falta solo lo real: credenciales del Portal de Ezequiel (sandbox para probar sin plata, después live), conexión OAuth de su cuenta y el widget de pago (copiar de StarPage). **Un cobro real mueve plata: nos frenamos ahí.**
- **Etapa 6 · Reseñas**: ✔ se guardan en la base con captura opcional; 1–3 estrellas a moderación (desde el panel), 4–5 se publican solas.
- **Etapa 7 · Panel de administración**: ✔ hecho en `/panel` (pedidos, pagos en revisión, fallidos para devolver o reintentar, saldo de JADH, precios, reseñas, arrepentimientos y equipo con permisos). Falta crear el usuario real de Ezequiel con `npm run admin:create -- --email … --name Ezequiel --owner` (lo hace él, con su contraseña).
- **Etapa 8 · Deploy**: servidor, dominio, HTTPS (Caddy como en StarPage), base en producción sin permisos globales y backups.

## Antes de publicar
- Borrar el usuario de prueba del panel (`dueno@prueba.local`, solo existe en la base local) y usar una dirección del panel difícil de adivinar.
- Sacar la página `/errores`, `/errores/romper` y los enlaces "Simular otro resultado" del pago.
- Quitar el aviso de borrador de las páginas legales cuando estén revisadas.
- Revisar que los pedidos de muestra no estén en la base de producción (el seed ya no los crea con `NODE_ENV=production`).

## Para retomar
- Backend: `cd Backend && docker compose --env-file .env up -d && npm run dev` (API en :4100).
- Frontend: `cd Frontend && npm run dev`.
- Checks: en `Backend/`, `npm run typecheck && npm run lint && npm test`.
- Detalle técnico completo en `CLAUDE.md` y `docs/jadhstore.md`.
