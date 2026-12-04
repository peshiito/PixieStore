import { chyClient } from '../../integrations/chytapay/chy.factory.js';
import type { ChyClient } from '../../integrations/chytapay/chy.types.js';
import { logger } from '../../lib/logger.js';

/** ¿Chytapay responde? Lo anota el chequeo de cada minuto y también cada cobro que falla o sale. */
export const chyState: { lastOkAt: Date | null; failingSince: Date | null } = {
  lastOkAt: null,
  failingSince: null,
};

export function noteChytapay(ok: boolean): void {
  if (ok) {
    if (chyState.failingSince) logger.warn('Chytapay volvió a responder');
    Object.assign(chyState, { lastOkAt: new Date(), failingSince: null });
  } else if (!chyState.failingSince) {
    logger.error('Chytapay no responde');
    chyState.failingSince = new Date();
  }
}

/** Job (1 min). */
export async function refreshChyHealth(client: ChyClient = chyClient): Promise<void> {
  try {
    await client.ping();
    noteChytapay(true);
  } catch {
    noteChytapay(false);
  }
}

export const chyDownFor = (minutes: number, now = Date.now()) =>
  chyState.failingSince !== null && now - chyState.failingSince.getTime() >= minutes * 60_000;
