import { logger } from '../../../lib/logger.js';
import { prisma } from '../../../lib/prisma.js';
import { applyMovement } from '../wallet/wallet.service.js';

/**
 * Devuelve el saldo de las recargas FALLIDAS de un pedido de revendedor. Cada recarga se reclama con
 * un update condicional (`refundedAt`) y se devuelve con referencia `refund:unit:<id>` en la MISMA
 * transacción: nunca dos veces. Al final el pedido queda con `refundedAt` → ya no se puede reintentar
 * ni "cargar a mano" (si no, el revendedor tendría la recarga Y el saldo). Devuelve cuánto devolvió.
 */
export async function refundResellerOrder(orderId: number): Promise<number> {
  const o = await prisma.order.findUnique({
    where: { id: orderId },
    include: { units: true, lines: true },
  });
  if (!o?.resellerId || o.channel !== 'RESELLER' || o.status !== 'FALLIDO') return 0;
  const resellerId = o.resellerId;
  const priceOf = (packageId: string) =>
    o.lines.find((l) => l.packageId === packageId)?.unitArs ?? 0;
  const refunded = await prisma.$transaction(async (tx) => {
    let total = 0;
    const now = new Date();
    for (const u of o.units.filter((x) => x.status === 'FAILED' && !x.refundedAt)) {
      const claimed = await tx.providerOrder.updateMany({
        where: { id: u.id, status: 'FAILED', refundedAt: null },
        data: { refundedAt: now },
      });
      const amount = priceOf(u.packageId);
      if (claimed.count !== 1 || amount <= 0) continue;
      await applyMovement(tx, {
        ...{ resellerId, amountArs: amount, direction: 'in', type: 'REFUND' },
        reference: `refund:unit:${u.id}`,
        reason: `No se pudo cargar · ID ${o.playerId} (${o.code})`,
      });
      total += amount;
    }
    await tx.order.updateMany({ where: { id: o.id, refundedAt: null }, data: { refundedAt: now } });
    return total;
  });
  if (refunded) logger.info({ code: o.code, refunded }, 'Saldo devuelto al revendedor');
  return refunded;
}

/** Red de seguridad (cada 5 min): pedidos de revendedor fallidos a los que les falta la devolución. */
export async function sweepResellerRefunds(): Promise<number> {
  const rows = await prisma.order.findMany({
    where: { channel: 'RESELLER', status: 'FALLIDO', refundedAt: null },
    select: { id: true },
    take: 200,
  });
  for (const r of rows) await refundResellerOrder(r.id);
  return rows.length;
}
