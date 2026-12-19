import { JadhError } from '../../integrations/jadh/jadh.errors.js';
import type { JadhClient } from '../../integrations/jadh/jadh.types.js';
import { logger } from '../../lib/logger.js';
import { verifyPlayer } from '../players/players.service.js';
import { spendJadhBalance } from '../providers/jadh-balance.js';
import { takeJadhSlot } from './jadh-budget.js';
import { rechargesPaused, unverifiedOnHold } from './failure-guard.js';
import { fromJadhOrder, fromSendError } from './unit-outcome.js';
import { applyUnit, claimForSend } from './units.repository.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { currentUsdRate } from '../finance/usd-rate.js';

export interface SendableUnit {
  id: number;
  externalOrderId: string;
  order: { playerId: string };
  package: {
    jadhProductId: number | null;
    jadhPackageId: number | null;
    jadhCostUsd?: Prisma.Decimal | null;
  };
}

/**
 * Manda una recarga a JADH. Devuelve:
 * - `done`: se mandó (o se resolvió sin mandar, ej. ID inválido);
 * - `skip`: ESTA tiene que esperar (otra en curso para el mismo ID): la cola sigue con las demás;
 * - `stop`: hay que frenar toda la cola por ahora (pausa, límites de JADH o verificación caída).
 */
export type SendResult = 'done' | 'skip' | 'stop';

export async function sendUnit(unit: SendableUnit, client: JadhClient): Promise<SendResult> {
  const { jadhProductId, jadhPackageId } = unit.package;
  if (!jadhProductId || !jadhPackageId) {
    await applyUnit(unit.id, {
      status: 'FAILED',
      nextCheckAt: null,
      lastError: 'SIN_EQUIVALENTE_EN_JADH',
    });
    return 'done';
  }
  // 10 IDs inválidos en 10 min pausan TODA la cuenta de JADH. Si JADH verifica, un ID que no existe
  // no se recarga nunca. Si JADH dice que no verifica este juego (Free Fire), se recarga igual pero
  // con límites (una por ID a la vez, 3 en vuelo). Si no se pudo preguntar, se espera.
  const player = await verifyPlayer(unit.order.playerId, client);
  if (player.status === 'invalid') {
    await applyUnit(unit.id, { status: 'FAILED', nextCheckAt: null, lastError: 'ID_INVALIDO' });
    return 'done';
  }
  if (player.status === 'unavailable') return 'stop';
  if (player.status === 'unverifiable') {
    const hold = await unverifiedOnHold(unit.order.playerId);
    if (hold !== 'go') return hold;
  }
  if (await rechargesPaused()) return 'stop';
  if (!takeJadhSlot('recharge')) return 'stop';
  const cost = {
    costUsd: unit.package.jadhCostUsd ?? null,
    usdRate: (await currentUsdRate())?.value ?? null,
  };
  if (!(await claimForSend(unit.id, cost))) return 'done'; // otro proceso ya la está mandando
  try {
    const { order } = await client.recharge({
      productId: jadhProductId,
      packageId: jadhPackageId,
      playerId: unit.order.playerId,
      externalOrderId: unit.externalOrderId,
    });
    spendJadhBalance(Number(cost.costUsd ?? 0));
    await applyUnit(unit.id, fromJadhOrder(order, 0), order);
  } catch (err) {
    if (!(err instanceof JadhError)) throw err; // queda en SENDING y se libera sola (misma referencia)
    await applyUnit(unit.id, fromSendError(err), { error: err.code, status: err.status });
    if (err.kind === 'insufficient_balance') logger.error('SIN SALDO en JADH: la recarga espera');
    if (err.kind === 'auth') logger.error({ code: err.code }, 'JADH rechazó la clave o la cuenta');
  }
  return 'done';
}
