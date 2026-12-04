import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../shared/errors/app-error.js';
import { markPaid } from '../orders/order-payment.js';
import { kickJadhFulfillment } from '../fulfillment/jadh-fulfillment.js';
import { audit } from './admin-audit.js';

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

/** Pago en revisión que el equipo confirmó (miró que la plata entró completa) → arranca la recarga. */
export async function approvePayment(code: string, adminId: number): Promise<void> {
  const order = await find(code);
  if (order.status !== 'REVISION' || order.refundedAt)
    throw badState('Solo se aprueba un pago en revisión');
  await markPaid(code);
  await audit(adminId, 'order.approve_payment', code);
}

/** La plata se devolvió (por fuera: transferencia o Chytapay). Queda registrado y sale de pendientes. */
export async function markRefunded(code: string, adminId: number, note?: string): Promise<void> {
  const order = await find(code);
  if (!['FALLIDO', 'REVISION', 'VENCIDO'].includes(order.status) || order.refundedAt) {
    throw badState('Solo se marca reembolsado un pedido fallido, en revisión o vencido');
  }
  await prisma.order.update({ where: { id: order.id }, data: { refundedAt: new Date() } });
  await audit(adminId, 'order.refunded', code, note ? { note } : undefined);
}

/**
 * Reintenta las recargas fallidas de un pedido. Cada una sale con una referencia NUEVA (…-R1, -R2):
 * con la misma, JADH devolvería la orden fallida original. Las que ya se entregaron no se tocan.
 */
export async function retryRecharge(code: string, adminId: number): Promise<number> {
  const order = await find(code);
  if (order.status !== 'FALLIDO' || order.refundedAt)
    throw badState('Solo se reintenta un pedido fallido sin reembolsar');
  const failed = await prisma.providerOrder.findMany({
    where: { orderId: order.id, status: 'FAILED' },
  });
  for (const unit of failed) {
    await prisma.providerOrder.update({
      where: { id: unit.id },
      data: {
        externalOrderId: nextRetryReference(unit.externalOrderId),
        ...{ status: 'QUEUED', jadhOrderId: null, nextCheckAt: null, lastError: null, checks: 0 },
      },
    });
  }
  await prisma.order.update({ where: { id: order.id }, data: { status: 'PENDIENTE' } });
  await audit(adminId, 'order.retry_recharge', code, { units: failed.length });
  void kickJadhFulfillment().catch(() => undefined);
  return failed.length;
}
