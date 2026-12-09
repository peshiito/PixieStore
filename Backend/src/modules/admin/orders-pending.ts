import { prisma } from '../../lib/prisma.js';
import { rechargesPaused } from '../fulfillment/failure-guard.js';
import { whyPending, type PendingContext } from '../fulfillment/why-pending.js';
import { jadhDownFor, jadhState } from '../providers/jadh-balance.js';
import { readSetting } from '../settings/settings.store.js';

/** Contexto del motor ahora (cargas a mano, JADH caído, sin saldo, en pausa por fallas). */
export async function pendingContext(): Promise<PendingContext> {
  const [fulfillment, watch, paused] = await Promise.all([
    readSetting('fulfillment'),
    readSetting('watch'),
    rechargesPaused(),
  ]);
  return {
    manual: fulfillment.mode === 'MANUAL',
    jadhDown: jadhDownFor(watch.downMinutes),
    noBalance: jadhState.low,
    paused,
  };
}

/** Pedidos pagados que todavía no se entregaron, del más viejo al más nuevo, con el motivo. */
export async function listPending() {
  const [orders, ctx] = await Promise.all([
    prisma.order.findMany({
      where: {
        isDemo: false,
        refundedAt: null,
        status: { in: ['PENDIENTE', 'DEMORADO', 'REVISION', 'FALLIDO'] },
      },
      orderBy: { paidAt: 'asc' },
      take: 200,
      select: {
        ...{ code: true, status: true, playerId: true, playerName: true, name: true },
        ...{ diamonds: true, totalArs: true, paidAt: true, createdAt: true, channel: true },
        reseller: { select: { id: true, name: true } },
        units: { select: { status: true, lastError: true } },
      },
    }),
    pendingContext(),
  ]);
  return orders.map(({ units, ...o }) => ({ ...o, reason: whyPending(o, units, ctx) }));
}
