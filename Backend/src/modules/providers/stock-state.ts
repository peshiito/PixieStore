import { prisma } from '../../lib/prisma.js';
import { freeBalance, lowStock, packageStock } from '../finance/stock.calc.js';
import { readSetting } from '../settings/settings.store.js';
import { jadhState } from './jadh-balance.js';

/** Último cálculo del stock (en memoria: la tienda no consulta la base en cada visita). */
export const stockState: {
  /** false con las cargas a mano (Ezequiel carga por otro lado: el saldo no limita la venta). */
  limited: boolean;
  reserved: number;
  free: number | null;
  /** Paquete más vendido en 30 días y cuántas recargas de ese paga el saldo libre. */
  top: { id: string; diamonds: number; covers: number | null } | null;
  low: boolean;
} = { limited: true, reserved: 0, free: null, top: null, low: false };

const RESERVED = { in: ['QUEUED', 'SENDING'] as ('QUEUED' | 'SENDING')[] };

/** Recalcula el saldo libre y el aviso de stock bajo. */
export async function refreshStock(): Promise<typeof stockState> {
  const since = new Date(Date.now() - 30 * 86_400_000);
  const [units, fulfillment, stock, lines] = await Promise.all([
    prisma.providerOrder.findMany({
      where: { status: RESERVED, order: { isDemo: false } },
      select: { costUsd: true, package: { select: { jadhCostUsd: true } } },
    }),
    readSetting('fulfillment'),
    readSetting('stock'),
    prisma.orderLine.findMany({
      where: { order: { isDemo: false, refundedAt: null, paidAt: { gte: since } } },
      select: {
        quantity: true,
        package: { select: { id: true, diamonds: true, jadhCostUsd: true } },
      },
    }),
  ]);
  const reserved = units.reduce((s, u) => s + Number(u.costUsd ?? u.package.jadhCostUsd ?? 0), 0);
  const free = freeBalance(jadhState.balance, reserved);
  const sold = new Map<string, { n: number; diamonds: number; cost: number | null }>();
  for (const l of lines) {
    const cost = l.package.jadhCostUsd === null ? null : Number(l.package.jadhCostUsd);
    const v = sold.get(l.package.id) ?? { n: 0, diamonds: l.package.diamonds, cost };
    v.n += l.quantity;
    sold.set(l.package.id, v);
  }
  const best = [...sold].sort((a, b) => b[1].n - a[1].n)[0];
  const top = best
    ? { id: best[0], diamonds: best[1].diamonds, covers: packageStock(free, best[1].cost) }
    : null;
  Object.assign(stockState, {
    limited: fulfillment.mode === 'AUTO',
    reserved: Math.round(reserved * 100) / 100,
    free,
    top,
    low: lowStock(top?.covers ?? null, stock.lowStockRecharges),
  });
  return stockState;
}

/** Stock de un paquete para vender. null = sin límite (no se sabe o cargas a mano). */
export function sellableStock(costUsd: { toString(): string } | null): number | null {
  if (!stockState.limited) return null;
  return packageStock(stockState.free, costUsd === null ? null : Number(costUsd.toString()));
}
