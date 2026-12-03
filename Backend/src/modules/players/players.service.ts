import { jadhClient } from '../../integrations/jadh/jadh.factory.js';
import { JadhError } from '../../integrations/jadh/jadh.errors.js';
import type { JadhClient } from '../../integrations/jadh/jadh.types.js';
import { logger } from '../../lib/logger.js';
import { prisma } from '../../lib/prisma.js';
import { cachedPlayer, rememberPlayer, takeVerifySlot, type PlayerResult } from './player-cache.js';

/** Producto de JADH con el que se verifica (el de los paquetes de la tienda). */
async function verifyProductId(): Promise<number | null> {
  const pkg = await prisma.package.findFirst({
    where: { active: true, jadhProductId: { not: null } },
    select: { jadhProductId: true },
  });
  return pkg?.jadhProductId ?? null;
}

/**
 * Verifica un ID de jugador con JADH (`/verify-name`). Nunca rompe la compra por un problema
 * nuestro o de JADH: en ese caso devuelve `unavailable` y la recarga vuelve a verificar antes.
 */
export async function verifyPlayer(
  playerId: string,
  client: JadhClient = jadhClient,
): Promise<PlayerResult> {
  const cached = cachedPlayer(playerId);
  if (cached) return cached;
  const productId = await verifyProductId();
  if (productId === null || !takeVerifySlot()) return { status: 'unavailable' };
  try {
    const check = await client.verifyName(productId, playerId);
    const result: PlayerResult = check.valid
      ? { status: 'valid', name: check.name }
      : { status: 'invalid' };
    rememberPlayer(playerId, result);
    return result;
  } catch (err) {
    if (!(err instanceof JadhError)) throw err;
    if (err.code !== 'NOT_DOCUMENTED')
      logger.warn({ code: err.code }, 'No se pudo verificar un ID en JADH');
    return { status: 'unavailable' };
  }
}
