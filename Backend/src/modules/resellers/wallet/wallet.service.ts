import { Prisma, type ResellerMovementType } from '../../../generated/prisma/client.js';
import { AppError } from '../../../shared/errors/app-error.js';
import type { Direction } from './wallet.rules.js';

type Tx = Prisma.TransactionClient;

export interface MovementInput {
  resellerId: number;
  /** Siempre positivo: `direction` dice si entra o sale. */
  amountArs: number;
  direction: Direction;
  type: ResellerMovementType;
  /** Única: una compra, devolución o carga se anota una sola vez. */
  reference: string;
  reason?: string | null;
  adminId?: number | null;
  /** Compras: la cuenta tiene que estar activa (pausada = saldo congelado). */
  requireActive?: boolean;
}

export const isDuplicate = (err: unknown) =>
  err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002';

/**
 * ÚNICO lugar que cambia el saldo. Dentro de la transacción del llamador: si algo falla después,
 * se deshace todo. Para restar usa un update condicional (nunca negativo, aunque lleguen dos compras
 * juntas). Si la referencia ya existe no hace nada y devuelve applied=false.
 */
export async function applyMovement(tx: Tx, m: MovementInput) {
  if (!Number.isInteger(m.amountArs) || m.amountArs <= 0) {
    throw new AppError(422, 'VALIDATION_ERROR', 'Monto inválido');
  }
  const seen = await tx.resellerMovement.findUnique({ where: { reference: m.reference } });
  if (seen) return { applied: false, balanceAfter: seen.balanceAfter };
  const out = m.direction === 'out';
  const moved = await tx.reseller.updateMany({
    where: {
      id: m.resellerId,
      ...(out && { balanceArs: { gte: m.amountArs } }),
      ...(m.requireActive && { active: true }),
    },
    data: { balanceArs: out ? { decrement: m.amountArs } : { increment: m.amountArs } },
  });
  if (moved.count === 0) {
    throw new AppError(402, 'INSUFFICIENT_BALANCE', 'No tenés saldo suficiente');
  }
  const { balanceArs } = await tx.reseller.findUniqueOrThrow({
    where: { id: m.resellerId },
    select: { balanceArs: true },
  });
  await tx.resellerMovement.create({
    data: {
      ...{ resellerId: m.resellerId, type: m.type, reference: m.reference },
      amountArs: out ? -m.amountArs : m.amountArs,
      balanceAfter: balanceArs,
      reason: m.reason?.slice(0, 200) ?? null,
      adminId: m.adminId ?? null,
    },
  });
  return { applied: true, balanceAfter: balanceArs };
}
