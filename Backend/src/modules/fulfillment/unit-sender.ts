import { JadhError } from '../../integrations/jadh/jadh.errors.js';
import type { JadhClient } from '../../integrations/jadh/jadh.types.js';
import { logger } from '../../lib/logger.js';
import { verifyPlayer } from '../players/players.service.js';
import { takeJadhSlot } from './jadh-budget.js';
import { rechargesPaused, unverifiedOnHold } from './failure-guard.js';
import { fromJadhOrder, fromSendError } from './unit-outcome.js';
import { applyUnit, claimForSend } from './units.repository.js';

export interface SendableUnit {
  id: number;
  externalOrderId: string;
  order: { playerId: string };
  package: { jadhProductId: number | null; jadhPackageId: number | null };
}

/** Manda una recarga a JADH. Devuelve false si no la pudo mandar ahora (queda en la cola). */
export async function sendUnit(unit: SendableUnit, client: JadhClient): Promise<boolean> {
  const { jadhProductId, jadhPackageId } = unit.package;
  if (!jadhProductId || !jadhPackageId) {
    await applyUnit(unit.id, {
      status: 'FAILED',
      nextCheckAt: null,
      lastError: 'SIN_EQUIVALENTE_EN_JADH',
    });
    return true;
  }
  // 10 IDs inválidos en 10 min pausan TODA la cuenta de JADH. Si JADH verifica, un ID que no existe
  // no se recarga nunca. Si JADH dice que no verifica este juego (Free Fire), se recarga igual pero
  // con límites (una por ID a la vez, 3 en vuelo). Si no se pudo preguntar, se espera.
  const player = await verifyPlayer(unit.order.playerId, client);
  if (player.status === 'invalid') {
    await applyUnit(unit.id, { status: 'FAILED', nextCheckAt: null, lastError: 'ID_INVALIDO' });
    return true;
  }
  if (player.status === 'unavailable') return false;
  if (player.status === 'unverifiable' && (await unverifiedOnHold(unit.order.playerId)))
    return false;
  if (await rechargesPaused()) return false;
  if (!takeJadhSlot('recharge')) return false;
  if (!(await claimForSend(unit.id))) return true; // otro proceso ya la está mandando
  try {
    const { order } = await client.recharge({
      productId: jadhProductId,
      packageId: jadhPackageId,
      playerId: unit.order.playerId,
      externalOrderId: unit.externalOrderId,
    });
    await applyUnit(unit.id, fromJadhOrder(order, 0), order);
  } catch (err) {
    if (!(err instanceof JadhError)) throw err; // queda en SENDING y se libera sola (misma referencia)
    await applyUnit(unit.id, fromSendError(err), { error: err.code, status: err.status });
    if (err.kind === 'insufficient_balance') logger.error('SIN SALDO en JADH: la recarga espera');
    if (err.kind === 'auth') logger.error({ code: err.code }, 'JADH rechazó la clave o la cuenta');
  }
  return true;
}
