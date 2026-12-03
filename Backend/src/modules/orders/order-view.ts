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
    deliveredAt: o.deliveredAt?.toISOString() ?? null,
  };
}
export type OrderView = ReturnType<typeof toOrderView>;
