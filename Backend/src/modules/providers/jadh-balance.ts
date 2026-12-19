import type { JadhClient } from '../../integrations/jadh/jadh.types.js';
import { jadhClient } from '../../integrations/jadh/jadh.factory.js';
import { logger } from '../../lib/logger.js';

/**
 * Último estado conocido de JADH (en memoria). JADH no tiene un /health: el chequeo de que la API
 * responde es este GET /balance de cada minuto.
 */
export const jadhState: {
  balance: number | null;
  checkedAt: Date | null;
  low: boolean;
  /** Costo del paquete más barato que vende la tienda (lo carga el job del catálogo). */
  minCost: number | null;
  /** Última vez que JADH respondió bien / desde cuándo viene fallando (null = responde). */
  lastOkAt: Date | null;
  failingSince: Date | null;
  lastError: string | null;
} = {
  ...{ balance: null, checkedAt: null, low: false, minCost: null },
  ...{ lastOkAt: null, failingSince: null, lastError: null },
};

/** Job: lee el saldo, anota si JADH responde y avisa en el log si no alcanza ni para el más barato. */
export async function refreshJadhBalance(client: JadhClient = jadhClient): Promise<void> {
  let balance: number;
  try {
    balance = await client.getBalance();
  } catch (err) {
    const code = (err as { code?: string }).code ?? String(err);
    if (!jadhState.failingSince) logger.error({ code }, 'JADH no responde');
    Object.assign(jadhState, {
      failingSince: jadhState.failingSince ?? new Date(),
      lastError: code,
    });
    return;
  }
  const low = jadhState.minCost !== null && balance < jadhState.minCost;
  if (low && !jadhState.low)
    logger.error({ balance }, 'SIN SALDO en JADH: las recargas van a esperar');
  if (jadhState.failingSince) logger.warn('JADH volvió a responder');
  const now = new Date();
  Object.assign(jadhState, { balance, checkedAt: now, low, lastOkAt: now });
  Object.assign(jadhState, { failingSince: null, lastError: null });
}

/**
 * JADH aceptó una recarga: se descuenta ya del saldo conocido. Si no, hasta la próxima lectura (1 min)
 * esa plata figuraría libre y se podría vender stock que no está.
 */
export function spendJadhBalance(usd: number): void {
  if (jadhState.balance !== null) jadhState.balance = Math.max(0, jadhState.balance - usd);
}

/** ¿JADH está caído hace al menos `minutes`? */
export const jadhDownFor = (minutes: number, now = Date.now()) =>
  jadhState.failingSince !== null && now - jadhState.failingSince.getTime() >= minutes * 60_000;
