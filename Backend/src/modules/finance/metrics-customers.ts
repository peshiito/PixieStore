import type { OrderChannel } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';
import { customerSplit } from './metrics.calc.js';
import type { ReportRange } from './report-range.js';

/** Clientes que pagaron en el período, con la fecha de su PRIMER pago (de siempre). */
export async function customers(range: ReportRange, channel?: OrderChannel) {
  const inRange = await prisma.order.findMany({
    where: {
      isDemo: false,
      paidAt: { gte: range.start, lt: range.end },
      ...(channel && { channel }),
    },
    select: { playerId: true },
    distinct: ['playerId'],
  });
  const first = await prisma.order.groupBy({
    by: ['playerId'],
    where: {
      isDemo: false,
      ...(channel && { channel }),
      paidAt: { not: null },
      playerId: { in: inRange.map((o) => o.playerId) },
    },
    _min: { paidAt: true },
  });
  return customerSplit(
    first.flatMap((f) => (f._min.paidAt ? [{ playerId: f.playerId, first: f._min.paidAt }] : [])),
    range.start,
  );
}
