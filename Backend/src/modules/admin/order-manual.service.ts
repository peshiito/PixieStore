import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../shared/errors/app-error.js';
import { ensureUnits } from '../fulfillment/units.repository.js';
import { audit } from './admin-audit.js';

const badState = (msg: string) => new AppError(409, 'INVALID_ORDER_STATE', msg);
const IN_JADH = {
  in: ['SENDING', 'PROCESSING', 'REVIEW'] as ('SENDING' | 'PROCESSING' | 'REVIEW')[],
};

/**
 * "Ya lo cargué": el equipo cargó el pedido por su cuenta. Primero pasa a MANUAL las recargas en
 * cola o fallidas (así el motor ya no las puede tomar) y DESPUÉS mira que ninguna esté en JADH: si
 * alguna está, se deshace todo (cargarla a mano sería cargar dos veces). Todo en una transacción.
 */
export async function markManuallyDelivered(code: string, adminId: number, costArs?: number) {
  const order = await prisma.order.findUnique({ where: { code } });
  if (!order) throw new AppError(404, 'NOT_FOUND', 'No existe ese pedido');
  if (order.isDemo) throw badState('Es un pedido de muestra');
  await ensureUnits(order.id);
  const IN_JADH_MSG =
    'Hay una recarga en curso en JADH: esperá a que termine para no cargar dos veces';
  // Aviso claro antes de empezar (la verificación que cuenta es la de adentro de la transacción).
  if (await prisma.providerOrder.count({ where: { orderId: order.id, status: IN_JADH } })) {
    throw badState(IN_JADH_MSG);
  }
  const units = await prisma.$transaction(async (tx) => {
    const pending = await tx.providerOrder.count({
      where: { orderId: order.id, status: { in: ['QUEUED', 'FAILED'] } },
    });
    const each = costArs === undefined || pending === 0 ? null : Math.round(costArs / pending);
    const { count } = await tx.providerOrder.updateMany({
      where: { orderId: order.id, status: { in: ['QUEUED', 'FAILED'] } },
      data: { status: 'MANUAL', nextCheckAt: null, lastError: null, manualCostArs: each },
    });
    if (count === 0) throw badState('No hay recargas para cargar a mano');
    const busy = await tx.providerOrder.count({ where: { orderId: order.id, status: IN_JADH } });
    if (busy) {
      throw badState(
        'Hay una recarga en curso en JADH: esperá a que termine para no cargar dos veces',
      );
    }
    const done = await tx.order.updateMany({
      where: {
        id: order.id,
        status: { in: ['PENDIENTE', 'DEMORADO', 'FALLIDO'] },
        refundedAt: null,
      },
      data: { status: 'ENTREGADO', deliveredAt: new Date() },
    });
    if (done.count !== 1) throw badState('Solo se carga a mano un pedido pagado y sin reembolsar');
    return count;
  });
  await audit(adminId, 'order.manual_delivery', code, { units, costArs: costArs ?? null });
  return units;
}
