import type { ResellerTopupStatus } from '../../../generated/prisma/client.js';
import { prisma } from '../../../lib/prisma.js';
import { AppError } from '../../../shared/errors/app-error.js';
import { canonicalTicket } from './topup-canonical.js';
import { creditTopup, OPEN_STATUSES } from './topup-credit.js';
import { alreadyCredited, ticketUsed } from './topup-ticket.js';
import { topupAdminView } from './topup.view.js';

const withReseller = { reseller: { select: { id: true, name: true, username: true } } } as const;

/** Lista para el panel (de a 50, con cursor). `status` = los que se quieren ver. */
export async function listTopups(status: ResellerTopupStatus[], before?: number) {
  const rows = await prisma.resellerTopup.findMany({
    where: { status: { in: status }, ...(before && { id: { lt: before } }) },
    orderBy: { id: 'desc' },
    take: 50,
    include: withReseller,
  });
  return { topups: rows.map(topupAdminView), next: rows.length === 50 ? rows.at(-1)?.id : null };
}

export const countTopupsToReview = () =>
  prisma.resellerTopup.count({ where: { status: { in: ['REVIEW', 'NOT_FOUND'] } } });

async function openTopup(id: number) {
  const t = await prisma.resellerTopup.findUnique({ where: { id } });
  if (!t) throw new AppError(404, 'NOT_FOUND', 'No encontramos esa carga');
  if (!(OPEN_STATUSES as readonly string[]).includes(t.status)) {
    throw new AppError(409, 'CONFLICT', 'Esa carga ya se resolvió');
  }
  return t;
}

/**
 * Ezequiel vio la plata en su Binance y la acredita a mano (el monto lo decide él). Usa el mismo
 * ticket que el buscador (el ID de transacción de la operación): nunca se cobra dos veces.
 */
export async function creditTopupManually(id: number, amountArs: number, adminId: number) {
  const t = await openTopup(id);
  const c = t.matchedTxId
    ? { key: t.matchedTxId, txId: t.matchedTxId, orderId: null }
    : await canonicalTicket(t.reference);
  const keys = new Set([t.reference, c.key, c.txId, c.orderId].filter((v): v is string => !!v));
  for (const k of keys) if (await ticketUsed(k, id)) throw alreadyCredited();
  const out = await creditTopup({
    ...{ topupId: id, resellerId: t.resellerId, amountArs, ...c },
    ...{ reason: 'Carga por Binance (revisada por Ezequiel)', from: OPEN_STATUSES, adminId },
  });
  if (out === 'taken') throw new AppError(409, 'CONFLICT', 'Esa carga ya se resolvió');
  if (out === 'duplicate') throw alreadyCredited();
  return t.resellerId;
}

/** Ezequiel la descarta: no suma nada y el revendedor ve el motivo. */
export async function rejectTopup(id: number, reason: string, adminId: number) {
  const t = await openTopup(id);
  const r = await prisma.resellerTopup.updateMany({
    where: { id, status: { in: [...OPEN_STATUSES] } },
    data: { status: 'REJECTED', reason, resolvedById: adminId },
  });
  if (r.count === 0) throw new AppError(409, 'CONFLICT', 'Esa carga ya se resolvió');
  return t.resellerId;
}
