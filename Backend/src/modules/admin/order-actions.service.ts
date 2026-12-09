import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../shared/errors/app-error.js';
import { emitOrderPaid } from '../fulfillment/fulfillment-trigger.js';
import { kickJadhFulfillment } from '../fulfillment/jadh-fulfillment.js';
import { audit } from './admin-audit.js';
import { refundResellerOrder } from '../resellers/orders/reseller-refund.js';

/** AB790-803-1 → AB790-803-1-R1 → AB790-803-1-R2… (una referencia nueva por reintento). */
export function nextRetryReference(ref: string): string {
  const [base, retry] = ref.split('-R');
  return `${base}-R${Number(retry ?? 0) + 1}`;
}

const find = async (code: string) => {
  const order = await prisma.order.findUnique({ where: { code } });
  if (!order) throw new AppError(404, 'NOT_FOUND', 'No existe ese pedido');
  return order;
};
const badState = (msg: string) => new AppError(409, 'INVALID_ORDER_STATE', msg);

/**
 * Pago en revisión que el equipo confirmó → arranca la recarga. Chequeo y cambio en UNA sola
 * operación: si otra persona lo reembolsó o aprobó al mismo tiempo, esta no pasa.
 */
export async function approvePayment(code: string, adminId: number): Promise<void> {
  const { count } = await prisma.order.updateMany({
    where: { code, status: 'REVISION', refundedAt: null },
    data: { status: 'PENDIENTE', paidAt: new Date() },
  });
  if (count !== 1) throw badState('Solo se aprueba un pago en revisión (y sin reembolsar)');
  emitOrderPaid(code);
  await audit(adminId, 'order.approve_payment', code);
}

/** La plata se devolvió (por fuera). Atómico: no se marca dos veces ni pisa una aprobación. */
export async function markRefunded(code: string, adminId: number, note?: string): Promise<void> {
  const order = await find(code);
  if (order.channel === 'RESELLER') {
    // Revendedor: se le devuelve el SALDO (no plata por fuera), una sola vez.
    if (order.status !== 'FALLIDO' || order.refundedAt)
      throw badState('Ya se le devolvió el saldo');
    const amount = await refundResellerOrder(order.id);
    await audit(adminId, 'order.refunded_balance', code, { amount, ...(note && { note }) });
    return;
  }
  const { count } = await prisma.order.updateMany({
    where: { code, status: { in: ['FALLIDO', 'REVISION', 'VENCIDO'] }, refundedAt: null },
    data: { refundedAt: new Date() },
  });
  if (count !== 1)
    throw badState('Solo se marca reembolsado un pedido fallido, en revisión o vencido');
  await audit(adminId, 'order.refunded', code, note ? { note } : undefined);
}

/**
 * Reintenta las recargas fallidas. Primero pasa el pedido de FALLIDO (sin reembolsar) a PENDIENTE en
 * una sola operación, y en la misma transacción les da a las recargas una referencia NUEVA (…-R1):
 * con la misma, JADH devolvería la orden fallida original. Las entregadas no se tocan.
 */
export async function retryRecharge(code: string, adminId: number): Promise<number> {
  const order = await find(code);
  const retried = await prisma.$transaction(async (tx) => {
    const { count } = await tx.order.updateMany({
      where: { id: order.id, status: 'FALLIDO', refundedAt: null },
      data: { status: 'PENDIENTE' },
    });
    if (count !== 1) throw badState('Solo se reintenta un pedido fallido sin reembolsar');
    const failed = await tx.providerOrder.findMany({
      // Una recarga cuyo saldo ya se devolvió (revendedor) nunca se vuelve a mandar.
      where: { orderId: order.id, status: 'FAILED', refundedAt: null },
    });
    for (const unit of failed) {
      await tx.providerOrder.update({
        where: { id: unit.id },
        data: {
          externalOrderId: nextRetryReference(unit.externalOrderId),
          ...{ status: 'QUEUED', jadhOrderId: null, nextCheckAt: null, lastError: null, checks: 0 },
        },
      });
    }
    return failed.length;
  });
  await audit(adminId, 'order.retry_recharge', code, { units: retried });
  void kickJadhFulfillment().catch(() => undefined);
  return retried;
}
