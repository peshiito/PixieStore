import { prisma } from '../../lib/prisma.js';
import { aggregateReport } from './report-aggregate.js';
import type { ReportRange } from './report-range.js';
import { channelTotals } from './report-channels.js';
import type { OrderChannel } from '../../generated/prisma/client.js';

/**
 * Informe del período: pedidos PAGADOS en el rango (los de muestra nunca cuentan). `channel` filtra
 * tienda o revendedores; sin él van los dos (y `channels` los separa).
 */
export async function financeReport(range: ReportRange, channel?: OrderChannel) {
  const orders = await prisma.order.findMany({
    where: {
      isDemo: false,
      paidAt: { gte: range.start, lt: range.end },
      ...(channel && { channel }),
    },
    orderBy: { paidAt: 'asc' },
    select: {
      ...{ code: true, playerId: true, paidAt: true, totalArs: true, feeArs: true },
      ...{ refundedAt: true, status: true, channel: true },
      lines: { select: { packageId: true, quantity: true, unitArs: true } },
      units: {
        select: {
          packageId: true,
          status: true,
          costUsd: true,
          usdRate: true,
          manualCostArs: true,
          refundedAt: true,
        },
      },
    },
  });
  const paid = orders.flatMap((o) => (o.paidAt ? [{ ...o, paidAt: o.paidAt }] : []));
  return {
    range: { from: range.from, to: range.to },
    channel: channel ?? null,
    ...aggregateReport(paid),
    channels: channelTotals(paid),
  };
}
