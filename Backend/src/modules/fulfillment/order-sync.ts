import { prisma } from '../../lib/prisma.js';
import { logger } from '../../lib/logger.js';
import { orderStatusFromUnits } from './order-sync-rules.js';
import { refundResellerOrder } from '../resellers/orders/reseller-refund.js';

/** Recalcula el estado de un pedido pagado según sus recargas. Los finales no se tocan. */
export async function syncOrderStatus(orderId: number): Promise<void> {
  const order = await prisma.order.findUniqueOrThrow({
    where: { id: orderId },
    include: { units: true },
  });
  if (order.status === 'ENTREGADO' || order.status === 'FALLIDO' || order.status === 'PAGO') return;
  const status = orderStatusFromUnits(order.units, order.paidAt);
  if (status === order.status) return;
  await prisma.order.update({
    where: { id: orderId },
    data: { status, ...(status === 'ENTREGADO' && { deliveredAt: new Date() }) },
  });
  if (status === 'FALLIDO' && order.channel === 'RESELLER') {
    // Revendedor: se le devuelve el saldo solo (si falla acá, lo arregla el barrido de 5 min).
    await refundResellerOrder(orderId).catch((err: unknown) =>
      logger.error({ err, code: order.code }, 'No se pudo devolver el saldo al revendedor'),
    );
  } else if (status === 'FALLIDO') {
    logger.error(
      { code: order.code },
      'Pedido FALLIDO: devolver el dinero de lo que no se entregó',
    );
  }
}
