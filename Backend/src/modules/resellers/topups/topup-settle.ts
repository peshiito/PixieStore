import { Prisma, type ResellerTopup } from '../../../generated/prisma/client.js';
import type { PayTransaction } from '../../../integrations/binance/binance.types.js';
import { logger } from '../../../lib/logger.js';
import { prisma } from '../../../lib/prisma.js';
import { creditTopup } from './topup-credit.js';
import { arsFor, topupProblem, usdtFor } from './topup-rules.js';
import { ticketUsed, txKeys } from './topup-ticket.js';

const SEARCHABLE = ['PENDING', 'NOT_FOUND'] as const;
const dec = (n: number) => new Prisma.Decimal(n).toDecimalPlaces(2);

/**
 * Apareció la operación en el Binance de Ezequiel: se acredita (USDT que entraron × dólar
 * congelado) o queda para revisar con el motivo. Se puede repetir sin miedo: el ticket es único.
 */
export async function settleTopup(p: ResellerTopup, t: PayTransaction, minTopupArs: number) {
  const amount = Math.abs(Number(t.amount)) || 0;
  const [txId = null, orderId = null] = txKeys(t);
  const found = {
    ...{ amountUsdt: dec(amount), currency: t.currency.slice(0, 12), payerName: t.payerName },
    ...{ txTime: new Date(t.time), matchedTxId: txId },
  };
  const rate = p.usdRate.toNumber();
  let why = topupProblem(
    {
      ...{ createdAt: p.createdAt, expectedUsdt: p.expectedUsdt.toNumber() },
      ...{ expectedPayer: p.expectedPayer, minUsdt: usdtFor(minTopupArs, rate) },
    },
    t,
  );
  // La misma operación informada con el otro número (y ya cobrada): esta no suma nada.
  for (const k of [txId, orderId]) {
    if (!why && k && (await ticketUsed(k, p.id))) why = 'Esa operación ya se acreditó antes';
  }
  if (!why) {
    const out = await creditTopup({
      ...{ topupId: p.id, resellerId: p.resellerId, amountArs: arsFor(amount, rate) },
      ...{ key: txId ?? p.reference, txId, orderId, reason: 'Carga por Binance' },
      ...{ from: SEARCHABLE, found },
    });
    if (out !== 'duplicate') return;
    why = 'Esa operación ya se acreditó antes';
  }
  const r = await prisma.resellerTopup.updateMany({
    where: { id: p.id, status: { in: [...SEARCHABLE] } },
    data: { ...found, status: 'REVIEW', reason: why },
  });
  if (r.count === 1) logger.warn({ topupId: p.id, why }, 'Carga de saldo para revisar');
}
