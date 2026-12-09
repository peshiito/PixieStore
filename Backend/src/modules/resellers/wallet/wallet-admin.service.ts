import { randomUUID } from 'node:crypto';
import { prisma } from '../../../lib/prisma.js';
import { AppError } from '../../../shared/errors/app-error.js';
import { applyMovement } from './wallet.service.js';

export type ManualKind = 'topup' | 'adjust' | 'withdraw';

/**
 * Movimientos a mano desde el panel (siempre con motivo y quién lo hizo):
 * - topup: carga de saldo que Ezequiel vio entrar (transferencia, efectivo…), suma.
 * - adjust: corrección con signo (suma o resta).
 * - withdraw: le devolvió saldo sin usar (resta). Sirve también con la cuenta pausada.
 */
export async function manualMovement(
  resellerId: number,
  kind: ManualKind,
  amountArs: number,
  reason: string,
  adminId: number,
) {
  const out = kind === 'withdraw' || (kind === 'adjust' && amountArs < 0);
  const type = kind === 'topup' ? 'TOPUP' : kind === 'withdraw' ? 'WITHDRAWAL' : 'ADJUSTMENT';
  return prisma
    .$transaction((tx) =>
      applyMovement(tx, {
        ...{ resellerId, type, reason, adminId },
        amountArs: Math.abs(amountArs),
        direction: out ? 'out' : 'in',
        reference: `${kind}:${randomUUID()}`,
      }),
    )
    .catch((err: unknown) => {
      if (err instanceof AppError && err.code === 'INSUFFICIENT_BALANCE') {
        throw new AppError(402, err.code, 'El revendedor no tiene tanto saldo');
      }
      throw err;
    });
}

/** Movimientos de una cuenta, del más nuevo al más viejo (de a 30, con cursor). */
export async function movementsOf(resellerId: number, before?: number, take = 30) {
  const rows = await prisma.resellerMovement.findMany({
    where: { resellerId, ...(before && { id: { lt: before } }) },
    orderBy: { id: 'desc' },
    take,
    include: { admin: { select: { name: true } } },
  });
  return {
    movements: rows.map((m) => ({
      ...{ id: m.id, type: m.type, amountArs: m.amountArs, balanceAfter: m.balanceAfter },
      ...{ reason: m.reason, reference: m.reference, createdAt: m.createdAt },
      by: m.admin?.name ?? null,
    })),
    next: rows.length === take ? rows.at(-1)?.id : null,
  };
}
