import { prisma } from '../../lib/prisma.js';

/** Cuánto "tarda" la entrega simulada. */
export const FAKE_DELAY_MS = 5000;

/**
 * Entrega simulada (FULFILLMENT_MODE=fake): los pedidos pagados pasan a entregados a los pocos
 * segundos. Sirve para probar la tienda de punta a punta hasta conectar JADH (Etapa D).
 */
export async function deliverFakeOrders(now = new Date()): Promise<number> {
  const { count } = await prisma.order.updateMany({
    where: { status: 'PENDIENTE', paidAt: { lte: new Date(now.getTime() - FAKE_DELAY_MS) } },
    data: { status: 'ENTREGADO', deliveredAt: now },
  });
  return count;
}
