import { logger } from '../../lib/logger.js';
import { prisma } from '../../lib/prisma.js';

/**
 * Protección de la cuenta de JADH: 10 recargas con ID inválido en 10 minutos le pausan TODAS las
 * recargas por ID. Como JADH no verifica nombres de Free Fire, frenamos antes nosotros: con 5 recargas
 * fallidas en 10 minutos se deja de mandar (las que esperan quedan en la cola) hasta que baje.
 */
export const FAILURE_WINDOW_MS = 10 * 60_000;
export const MAX_RECENT_FAILURES = 5;

export const shouldPause = (recentFailures: number) => recentFailures >= MAX_RECENT_FAILURES;

let warned = false;

export async function rechargesPaused(now = Date.now()): Promise<boolean> {
  const recent = await prisma.providerOrder.count({
    where: { status: 'FAILED', updatedAt: { gte: new Date(now - FAILURE_WINDOW_MS) } },
  });
  const paused = shouldPause(recent);
  if (paused && !warned) {
    logger.error({ recent }, 'Recargas en PAUSA: muchas fallidas seguidas (¿IDs mal escritos?)');
  }
  warned = paused;
  return paused;
}
