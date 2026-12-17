import type { Prisma } from '../../../generated/prisma/client.js';
import { prisma } from '../../../lib/prisma.js';
import { applyMovement, isDuplicate } from '../wallet/wallet.service.js';
import { ticketRef } from './topup-ticket.js';

/** Estados que todavía se pueden acreditar (el buscador o Ezequiel). */
export const OPEN_STATUSES = ['PENDING', 'NOT_FOUND', 'REVIEW'] as const;

export interface CreditInput {
  topupId: number;
  resellerId: number;
  amountArs: number;
  /** Ticket canónico de la operación (su ID de transacción si se conoce). */
  key: string;
  txId: string | null;
  orderId: string | null;
  reason: string;
  /** Solo las que se acreditan desde los estados permitidos. */
  from: readonly (typeof OPEN_STATUSES)[number][];
  adminId?: number | null;
  /** Datos de la operación encontrada en Binance (si hay). */
  found?: Prisma.ResellerTopupUpdateManyMutationInput;
}

/**
 * Acredita una carga en UNA transacción: primero la toma (si ya la resolvió otro, no mueve nada) y
 * después suma el saldo con el ticket `binance:<número>`. Si ese ticket ya existía, se deshace todo.
 * Devuelve 'credited' | 'taken' (ya resuelta) | 'duplicate' (la operación ya se cobró).
 */
export async function creditTopup(c: CreditInput) {
  return prisma
    .$transaction(async (tx) => {
      const taken = await tx.resellerTopup.updateMany({
        where: { id: c.topupId, status: { in: [...c.from] } },
        data: { ...c.found, status: 'CREDITED', creditedArs: c.amountArs, reason: null },
      });
      if (taken.count === 0) return 'taken' as const;
      const reference = ticketRef(c.key);
      const m = await applyMovement(tx, {
        ...{ resellerId: c.resellerId, amountArs: c.amountArs, direction: 'in', type: 'TOPUP' },
        ...{ reference, reason: c.reason, adminId: c.adminId ?? null },
      });
      if (!m.applied) throw new DuplicateTicket();
      const movement = await tx.resellerMovement.findUniqueOrThrow({ where: { reference } });
      await tx.resellerTopup.update({
        where: { id: c.topupId },
        data: {
          ...{ movementId: movement.id, binanceTxId: c.txId, binanceOrderId: c.orderId },
          resolvedById: c.adminId ?? null,
        },
      });
      return 'credited' as const;
    })
    .catch((err: unknown) => {
      if (err instanceof DuplicateTicket || isDuplicate(err)) return 'duplicate' as const;
      throw err;
    });
}

class DuplicateTicket extends Error {}
