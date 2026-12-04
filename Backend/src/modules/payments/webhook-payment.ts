import { logger } from '../../lib/logger.js';
import { prisma } from '../../lib/prisma.js';
import { markPaid } from '../orders/order-payment.js';
import { maskedCuil, type PaymentReceived } from './webhook.payload.js';

/**
 * Entró plata a un cobro. Se aprueba SOLO si el pedido espera el pago, Chytapay dice que se pagó el
 * total y es EXACTAMENTE el precio del pedido. Parcial, otro monto o tarde → revisión en el panel.
 */
export async function onPaymentReceived(p: PaymentReceived, webhookId: string): Promise<void> {
  const order = await prisma.order.findUnique({ where: { code: p.referenceId } });
  if (!order) {
    logger.error({ ref: p.referenceId, amount: p.paidAmount }, 'Pago de Chytapay sin pedido');
    return;
  }
  if (!['PAGO', 'REVISION', 'VENCIDO'].includes(order.status)) {
    // Ya estaba pagado: si es el mismo cobro no es plata nueva; si no, que lo mire una persona.
    const known = await prisma.payment.count({ where: { orderId: order.id } });
    if (!known) logger.error({ code: order.code }, 'Pago de Chytapay para un pedido ya pagado');
    return;
  }
  await prisma.payment.create({
    data: {
      orderId: order.id,
      amountArs: Math.round(p.thisPaymentAmount ?? p.paidAmount),
      kind: p.stateType,
      payer: maskedCuil(p.reconciledPayerCuil),
      webhookId: webhookId.slice(0, 100),
    },
  });
  const exact = p.stateType === 'total_payment' && p.paidAmount === order.totalArs;
  if (exact && order.status !== 'VENCIDO') return markPaid(order.code);
  await prisma.order.updateMany({
    where: { id: order.id, status: { in: ['PAGO', 'VENCIDO'] } },
    data: { status: 'REVISION' },
  });
  logger.warn({ code: order.code, kind: p.stateType }, 'Pago de Chytapay para revisar en el panel');
}

/** El cobro venció sin pagarse: el pedido vence ya. */
export async function onExpired(referenceId: string): Promise<void> {
  await prisma.order.updateMany({
    where: { code: referenceId, status: 'PAGO' },
    data: { status: 'VENCIDO' },
  });
}
