import type { Reseller } from '../../../generated/prisma/client.js';
import { prisma } from '../../../lib/prisma.js';

/** Lo que ve el panel de una cuenta (nunca el hash ni los contadores de login). */
export function toResellerAdminView(r: Reseller) {
  return {
    ...{ id: r.id, username: r.username, name: r.name, whatsapp: r.whatsapp, email: r.email },
    ...{ notes: r.notes, active: r.active, balanceArs: r.balanceArs, binanceName: r.binanceName },
    mustChangePassword: r.mustChangePassword,
    locked: Boolean(r.lockedUntil && r.lockedUntil > new Date()),
    lastLoginAt: r.lastLoginAt,
    createdAt: r.createdAt,
  };
}

/** Compras de los últimos 30 días y última compra de cada revendedor. */
export async function resellerStats() {
  const since = new Date(Date.now() - 30 * 86_400_000);
  const [month, spent, last] = await Promise.all([
    prisma.order.groupBy({
      by: ['resellerId'],
      where: { channel: 'RESELLER', paidAt: { gte: since } },
      _count: { _all: true },
    }),
    // Gastado de verdad = compras menos lo que se le devolvió.
    prisma.resellerMovement.groupBy({
      by: ['resellerId'],
      where: { type: { in: ['PURCHASE', 'REFUND'] }, createdAt: { gte: since } },
      _sum: { amountArs: true },
    }),
    prisma.order.groupBy({
      by: ['resellerId'],
      where: { channel: 'RESELLER' },
      _max: { paidAt: true },
    }),
  ]);
  return (id: number) => {
    const m = month.find((x) => x.resellerId === id);
    return {
      orders30d: m?._count._all ?? 0,
      spent30dArs: -(spent.find((x) => x.resellerId === id)?._sum.amountArs ?? 0),
      lastOrderAt: last.find((x) => x.resellerId === id)?._max.paidAt ?? null,
    };
  };
}
