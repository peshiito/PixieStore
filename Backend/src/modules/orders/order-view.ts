import type { Order, OrderLine } from '../../generated/prisma/client.js';

/**
 * Vista pública del pedido. El código es corto, así que NUNCA incluye nombre ni teléfono:
 * solo lo que hace falta para seguir la compra.
 */
export function toOrderView(o: Order & { lines: OrderLine[] }) {
  return {
    code: o.code,
    status: o.status.toLowerCase(),
    playerId: o.playerId,
    playerName: o.playerName,
    amount: o.diamonds,
    total: o.totalArs,
    items: o.lines.map((l) => ({ id: l.packageId, qty: l.quantity, unit: l.unitArs })),
    createdAt: o.createdAt.toISOString(),
    expiresAt: o.expiresAt.toISOString(),
    deliveredAt: o.deliveredAt?.toISOString() ?? null,
  };
}
export type OrderView = ReturnType<typeof toOrderView>;

/** "AB790-803" → "AB•••-••3": se reconoce, pero no sirve para abrir el pedido. */
export function maskCode(code: string): string {
  return `${code.slice(0, 2)}•••-••${code.slice(-1)}`;
}

/**
 * Fila del historial por ID de jugador. El ID se ve dentro del juego, así que cualquiera puede
 * buscarlo: por eso NO incluye el código completo (que es lo que abre el pedido) ni datos privados.
 */
export function toOrderSummary(o: Order) {
  return {
    ref: maskCode(o.code),
    status: o.status.toLowerCase(),
    amount: o.diamonds,
    createdAt: o.createdAt.toISOString(),
  };
}
export type OrderSummary = ReturnType<typeof toOrderSummary>;
