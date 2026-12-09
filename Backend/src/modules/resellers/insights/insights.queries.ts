import { prisma } from '../../../lib/prisma.js';
import type { ReportRange } from '../../finance/report-range.js';
import { abuseFlags } from './abuse.calc.js';
import { rankResellers } from './ranking.calc.js';

const INVALID = new Set(['ID_INVALIDO', 'invalid', 'id_invalido']);
const unitCost = {
  ...{ status: true, costUsd: true, usdRate: true, manualCostArs: true, refundedAt: true },
  lastError: true,
} as const;

export async function resellerRanking(range: ReportRange) {
  const [orders, people] = await Promise.all([
    prisma.order.findMany({
      where: { channel: 'RESELLER', isDemo: false, paidAt: { gte: range.start, lt: range.end } },
      select: {
        ...{ resellerId: true, paidAt: true, totalArs: true, feeArs: true, refundedAt: true },
        lines: { select: { packageId: true, quantity: true } },
        units: { select: unitCost },
      },
    }),
    prisma.reseller.findMany({ select: { id: true, name: true } }),
  ]);
  const valid = orders.flatMap((o) =>
    o.resellerId && o.paidAt ? [{ ...o, resellerId: o.resellerId, paidAt: o.paidAt }] : [],
  );
  return rankResellers(valid, new Map(people.map((p) => [p.id, p.name])));
}

/** Últimos 30 días. */
export async function resellerAbuse() {
  const since = new Date(Date.now() - 30 * 86_400_000);
  const orders = await prisma.order.findMany({
    where: { channel: 'RESELLER', isDemo: false, paidAt: { gte: since } },
    select: { resellerId: true, playerId: true, units: { select: { lastError: true } } },
  });
  const ids = [...new Set(orders.map((o) => o.playerId))];
  const store = await prisma.order.findMany({
    where: { channel: 'STORE', isDemo: false, paidAt: { not: null }, playerId: { in: ids } },
    select: { playerId: true },
    distinct: ['playerId'],
  });
  const rows = orders.flatMap((o) =>
    o.resellerId
      ? [
          {
            ...{ resellerId: o.resellerId, playerId: o.playerId },
            invalidId: o.units.some((u) => INVALID.has(u.lastError ?? '')),
          },
        ]
      : [],
  );
  const names = new Map(
    (await prisma.reseller.findMany({ select: { id: true, name: true } })).map((r) => [
      r.id,
      r.name,
    ]),
  );
  return abuseFlags(rows, new Set(store.map((s) => s.playerId))).map((f) => ({
    ...f,
    name: names.get(f.resellerId) ?? `#${f.resellerId}`,
  }));
}
