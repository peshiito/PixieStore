import { prisma } from '../../lib/prisma.js';
import { aggregateReport } from './report-aggregate.js';
import type { ReportRange } from './report-range.js';

/** Informe del período: pedidos PAGADOS en el rango (los de muestra nunca cuentan). */
export async function financeReport(range: ReportRange) {
  const orders = await prisma.order.findMany({
    where: { isDemo: false, paidAt: { gte: range.start, lt: range.end } },
    orderBy: { paidAt: 'asc' },
    select: {
      ...{ code: true, playerId: true, paidAt: true, totalArs: true, feeArs: true },
      ...{ refundedAt: true, status: true },
      lines: { select: { packageId: true, quantity: true, unitArs: true } },
      units: {
        select: {
          packageId: true,
          status: true,
          costUsd: true,
          usdRate: true,
          manualCostArs: true,
        },
      },
    },
  });
  const paid = orders.flatMap((o) => (o.paidAt ? [{ ...o, paidAt: o.paidAt }] : []));
  return { range: { from: range.from, to: range.to }, ...aggregateReport(paid) };
}
