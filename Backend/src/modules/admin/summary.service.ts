import { prisma } from '../../lib/prisma.js';
import { jadhState } from '../providers/jadh-balance.js';
import { refreshStock } from '../providers/stock-state.js';
import type { Permission } from '../admins/permissions.js';
import { resellerCoverage } from '../resellers/insights/coverage.js';
import { countTopupsToReview } from '../resellers/topups/topup-admin.service.js';
import { arDay } from '../finance/report-range.js';

/** Inicio del panel: lo que necesita atención y cómo viene el día. */
export async function adminSummary(permissions: Permission[]) {
  // Medianoche de Argentina (UTC−3), no la del servidor: el VPS puede estar en UTC.
  const today = new Date(`${arDay(new Date())}T00:00:00-03:00`);
  const real = { isDemo: false };
  const [ordersToday, salesToday, review, failed, slow, heldReviews, revocations] =
    await Promise.all([
      prisma.order.count({ where: { ...real, createdAt: { gte: today } } }),
      prisma.order.aggregate({
        where: { ...real, paidAt: { gte: today }, status: { notIn: ['FALLIDO', 'VENCIDO'] } },
        _sum: { totalArs: true },
      }),
      prisma.order.count({ where: { ...real, status: 'REVISION', refundedAt: null } }),
      prisma.order.count({ where: { ...real, status: 'FALLIDO', refundedAt: null } }),
      prisma.order.count({ where: { ...real, status: 'DEMORADO' } }),
      prisma.review.count({ where: { status: 'HELD' } }),
      prisma.revocationRequest.count({ where: { handled: false } }),
    ]);
  const stock = permissions.includes('provider.view') ? await refreshStock() : null;
  // Revendedores: saldo cargado vs. lo que alcanza JADH, y si el control diario encontró diferencias.
  const resellers = permissions.includes('resellers.view')
    ? {
        ...(await resellerCoverage(permissions.includes('provider.view'))),
        // Cargas por Binance que no se acreditaron solas (otra cuenta, otro monto, no aparecieron…).
        topupsToReview: await countTopupsToReview(),
      }
    : null;
  return {
    ordersToday,
    salesToday: salesToday._sum.totalArs ?? 0,
    attention: { review, failed, slow, heldReviews, revocations },
    resellers,
    provider: permissions.includes('provider.view')
      ? {
          ...{ balance: jadhState.balance, low: jadhState.low, checkedAt: jadhState.checkedAt },
          ...{ free: stock?.free ?? null, lowStock: stock?.low ?? false, top: stock?.top ?? null },
        }
      : null,
  };
}
