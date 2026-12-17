import type { ResellerTopup } from '../../../generated/prisma/client.js';
import { arsFor } from './topup-rules.js';

const num = (d: { toNumber(): number } | null) => d?.toNumber() ?? null;

/** Lo que ve el revendedor de una carga suya. */
export function topupView(t: ResellerTopup) {
  const usdt = t.expectedUsdt.toNumber();
  const rate = t.usdRate.toNumber();
  return {
    ...{ id: t.id, reference: t.rawReference, status: t.status, reason: t.reason },
    ...{ usdt, usdRate: rate, estimatedArs: arsFor(usdt, rate) },
    ...{ receivedUsdt: num(t.amountUsdt), creditedArs: t.creditedArs },
    createdAt: t.createdAt.toISOString(),
  };
}

/** Lo que ve Ezequiel: además quién pagó según Binance y contra qué nombre se comparó. */
export function topupAdminView(
  t: ResellerTopup & { reseller: { id: number; name: string; username: string } },
) {
  return {
    ...topupView(t),
    reseller: t.reseller,
    ...{ expectedPayer: t.expectedPayer, payerName: t.payerName, currency: t.currency },
    ...{ txTime: t.txTime?.toISOString() ?? null, matchedTxId: t.matchedTxId },
    updatedAt: t.updatedAt.toISOString(),
  };
}
