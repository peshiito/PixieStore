import { logger } from '../../../lib/logger.js';
import { prisma } from '../../../lib/prisma.js';
import { applyMovement } from '../wallet/wallet.service.js';

/**
 * Devuelve el saldo de las recargas FALLIDAS de un pedido de revendedor, todo en UNA transacción:
 * 1) reclama el pedido (FALLIDO y sin `refundedAt` → `refundedAt`): si "Reintentar" o "Ya lo cargué"
 *    lo tomaron antes, acá no pasa nada (y al revés: ellos exigen `refundedAt` vacío);
 * 2) relee las recargas adentro y devuelve cada FAILED con referencia `refund:unit:<id>`: nunca dos
 *    veces. El revendedor no puede quedar con la recarga Y el saldo. Devuelve cuánto devolvió.
 */
export async function refundResellerOrder(orderId: number): Promise<number> {
  const refunded = await prisma.$transaction(async (tx) => {
    const now = new Date();
    const claim = await tx.order.updateMany({
      where: { id: orderId, channel: 'RESELLER', status: 'FALLIDO', refundedAt: null },
      data: { refundedAt: now },
    });
    if (claim.count !== 1) return null;
    const o = await tx.order.findUniqueOrThrow({
      where: { id: orderId },
      include: { units: true, lines: true },
    });
    if (!o.resellerId) return null;
    const priceOf = (id: string) => o.lines.find((l) => l.packageId === id)?.unitArs ?? 0;
    let total = 0;
    for (const u of o.units.filter((x) => x.status === 'FAILED' && !x.refundedAt)) {
      const amount = priceOf(u.packageId);
      if (amount <= 0) continue;
      await tx.providerOrder.update({ where: { id: u.id }, data: { refundedAt: now } });
      await applyMovement(tx, {
        ...{ resellerId: o.resellerId, amountArs: amount, direction: 'in', type: 'REFUND' },
        reference: `refund:unit:${u.id}`,
        reason: `No se pudo cargar · ID ${o.playerId} (${o.code})`,
      });
      total += amount;
    }
    return { code: o.code, total };
  });
  if (refunded?.total) logger.info(refunded, 'Saldo devuelto al revendedor');
  return refunded?.total ?? 0;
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
