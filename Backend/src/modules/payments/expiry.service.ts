import { env } from '../../config/env.js';
import { prisma } from '../../lib/prisma.js';

/** Job: los pedidos que no se pagaron a tiempo (más la gracia) pasan a VENCIDO. */
export async function expireOverdueOrders(now = new Date()): Promise<number> {
  const limit = new Date(now.getTime() - env.ORDER_GRACE_MINUTES * 60_000);
  const { count } = await prisma.order.updateMany({
    where: { status: 'PAGO', isDemo: false, expiresAt: { lt: limit } },
    data: { status: 'VENCIDO' },
  });
  return count;
}
