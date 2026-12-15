import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../shared/errors/app-error.js';
import type { Permission } from '../admins/permissions.js';
import { orderProfit } from '../finance/profit.calc.js';
import { whyPending } from '../fulfillment/why-pending.js';
import { noteSelect } from './order-notes.routes.js';
import { orderTimeline } from './order-timeline.js';
import { pendingContext } from './orders-pending.js';

const OPEN = ['PENDIENTE', 'DEMORADO', 'REVISION', 'FALLIDO'];

/**
 * Detalle completo: líneas, pagos, recargas, reseña, arrepentimientos, línea de tiempo y, si sigue
 * sin entregar, el motivo. Costos y ganancia SOLO con finance.view.
 */
export async function orderDetail(code: string, permissions: Permission[]) {
  const order = await prisma.order.findUnique({
    where: { code },
    include: {
      lines: true,
      payments: { orderBy: { createdAt: 'asc' } },
      units: { orderBy: { id: 'asc' }, omit: { response: true } },
      review: true,
      revocations: { orderBy: { createdAt: 'desc' } },
      reseller: { select: { id: true, name: true, username: true, whatsapp: true } },
      notes: { orderBy: { createdAt: 'asc' }, select: noteSelect },
    },
  });
  if (!order) throw new AppError(404, 'NOT_FOUND', 'No existe ese pedido');
  const actions = await prisma.adminAction.findMany({
    where: { target: code },
    orderBy: { createdAt: 'asc' },
    select: { createdAt: true, action: true, admin: { select: { name: true } } },
  });
  const finance = permissions.includes('finance.view');
  const { feeArs, units, ...rest } = order;
  return {
    ...rest,
    units: units.map(({ costUsd, usdRate, manualCostArs, ...u }) =>
      finance ? { ...u, costUsd, usdRate, manualCostArs } : u,
    ),
    timeline: orderTimeline({ ...order, actions }),
    pending:
      OPEN.includes(order.status) && !order.refundedAt
        ? whyPending(order, units, await pendingContext())
        : null,
    profit: finance ? orderProfit({ ...order, feeArs }) : null,
  };
}
