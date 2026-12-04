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
 * nuestro o de JADH: en ese caso devuelve `unavailable` (la compra sigue; el comprador confirma su ID).
 */
/** Si JADH dice que la verificación está apagada para el juego, no se le vuelve a preguntar por 1 h. */
let disabledUntil = 0;

export async function verifyPlayer(
  playerId: string,
  client: JadhClient = jadhClient,
): Promise<PlayerResult> {
  const cached = cachedPlayer(playerId);
  if (cached) return cached;
  const productId = await verifyProductId();
  if (Date.now() < disabledUntil) return { status: 'unverifiable' };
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
    // Para Free Fire JADH tiene la verificación apagada (503 verificacion_no_disponible): es normal.
    // (es por juego en el JADH real; en el simulador es por ID, así que ahí no se recuerda)
    if (err.code === 'verificacion_no_disponible') {
      if (client.mode === 'live') disabledUntil = Date.now() + 3600_000;
      return { status: 'unverifiable' };
    }
    logger.warn({ code: err.code }, 'No se pudo verificar un ID en JADH');
    return { status: 'unavailable' };
  }
}
