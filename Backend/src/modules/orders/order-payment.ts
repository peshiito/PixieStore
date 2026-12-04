import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../shared/errors/app-error.js';
import { emitOrderPaid } from '../fulfillment/fulfillment-trigger.js';
import { currentFeeFor } from '../finance/fees.js';

/**
 * Marca el pedido como pagado. Hoy lo llama el botón de prueba; en la Etapa 4 lo llamará el webhook
 * de Chytapay. Solo pasa de PAGO o REVISION a PENDIENTE (nunca dos veces).
 */
export async function markPaid(code: string): Promise<void> {
  const order = await prisma.order.findUnique({ where: { code }, select: { totalArs: true } });
  // La comisión queda guardada con los ajustes de hoy (si después cambia, este pedido no cambia).
  const feeArs = order ? await currentFeeFor(order.totalArs) : 0;
  const { count } = await prisma.order.updateMany({
    // Un pedido ya reembolsado nunca vuelve a pagarse.
    where: { code, status: { in: ['PAGO', 'REVISION'] }, refundedAt: null },
    data: { status: 'PENDIENTE', paidAt: new Date(), feeArs },
  });
  if (count === 0) {
    const exists = await prisma.order.count({ where: { code } });
    if (!exists) throw new AppError(404, 'NOT_FOUND', 'No encontramos ese pedido');
    throw new AppError(409, 'INVALID_ORDER_STATE', 'El pedido ya estaba pagado');
  }
  emitOrderPaid(code);
}
