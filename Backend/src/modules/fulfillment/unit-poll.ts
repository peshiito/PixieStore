import { JadhError } from '../../integrations/jadh/jadh.errors.js';
import type { JadhClient } from '../../integrations/jadh/jadh.types.js';
import { logger } from '../../lib/logger.js';
import { takeJadhSlot } from './jadh-budget.js';
import { fromJadhOrder, nextCheckAfter } from './unit-outcome.js';
import { applyUnit } from './units.repository.js';

export interface PollableUnit {
  id: number;
  jadhOrderId: string | null;
  checks: number;
  createdAt: Date;
}

const STUCK_WARN_MS = 2 * 3600_000;

/** Consulta en JADH una recarga en curso. Nunca la reenvía. */
export async function pollUnit(unit: PollableUnit, client: JadhClient): Promise<boolean> {
  if (!unit.jadhOrderId) return true;
  if (!takeJadhSlot('poll')) return false;
  if (Date.now() - unit.createdAt.getTime() > STUCK_WARN_MS) {
    logger.error({ unitId: unit.id }, 'Recarga en curso hace más de 2 h: revisar en JADH');
  }
  const checks = unit.checks + 1;
  try {
    const order = await client.getOrder(unit.jadhOrderId);
    await applyUnit(unit.id, fromJadhOrder(order, checks), order, true);
  } catch (err) {
    if (!(err instanceof JadhError)) throw err;
    // Sin respuesta, o la consulta todavía sin documentar: se vuelve a preguntar más tarde.
    await applyUnit(
      unit.id,
      { status: 'PROCESSING', nextCheckAt: nextCheckAfter(checks), lastError: err.code },
      undefined,
      true,
    );
  }
  return true;
}
