import type { JadhClient } from '../../integrations/jadh/jadh.types.js';
import { jadhClient } from '../../integrations/jadh/jadh.factory.js';
import { logger } from '../../lib/logger.js';

/** Último saldo conocido de JADH (en memoria; el panel de administración lo mostrará). */
export const jadhState: {
  balance: number | null;
  checkedAt: Date | null;
  low: boolean;
  /** Costo del paquete más barato que vende la tienda (lo carga el job del catálogo). */
  minCost: number | null;
} = { balance: null, checkedAt: null, low: false, minCost: null };

/** Job: lee el saldo y avisa en el log si no alcanza ni para el paquete más barato. */
export async function refreshJadhBalance(client: JadhClient = jadhClient): Promise<void> {
  const balance = await client.getBalance();
  const low = jadhState.minCost !== null && balance < jadhState.minCost;
  if (low && !jadhState.low)
    logger.error({ balance }, 'SIN SALDO en JADH: las recargas van a esperar');
  Object.assign(jadhState, { balance, checkedAt: new Date(), low });
}
