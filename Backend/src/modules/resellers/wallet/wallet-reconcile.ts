import { logger } from '../../../lib/logger.js';
import { prisma } from '../../../lib/prisma.js';
import { walletMismatches } from './wallet.rules.js';

/** Último control diario (lo muestra el Inicio del panel). */
export const walletCheck = {
  at: null as Date | null,
  mismatches: [] as { id: number; balanceArs: number; movementsArs: number }[],
};

/** El saldo guardado de cada revendedor tiene que ser la suma de sus movimientos. */
export async function reconcileResellerWallets(): Promise<number> {
  const [sums, balances] = await Promise.all([
    prisma.resellerMovement.groupBy({ by: ['resellerId'], _sum: { amountArs: true } }),
    prisma.reseller.findMany({ select: { id: true, balanceArs: true } }),
  ]);
  const byId = new Map(sums.map((s) => [s.resellerId, s._sum.amountArs ?? 0]));
  const bad = walletMismatches(balances, byId);
  walletCheck.at = new Date();
  walletCheck.mismatches = bad;
  if (bad.length) logger.error({ bad }, 'URGENTE: saldo de revendedores que no cuadra');
  return bad.length;
}
