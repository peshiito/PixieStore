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

/**
 * Recargas SIN verificar (JADH no verifica Free Fire): como pueden fallar recién después (202), se
 * limita lo que hay en vuelo: una por ID a la vez y 3 en total. Con el freno de 5 fallidas, nunca se
 * llega a las 10 que pausan la cuenta.
 */
export const MAX_UNVERIFIED_IN_FLIGHT = 3;

/**
 * - `skip`: ya hay una recarga en curso para ESE ID (incluida una en revisión de JADH): se saltea esta
 *   y la cola sigue con las demás.
 * - `stop`: ya hay 3 sin verificar en proceso (JADH las resuelve en minutos: su cola dura 15 min como
 *   máximo; las que están en revisión no cuentan, así no traban a todos).
 */
export function unverifiedHold(
  samePlayer: number,
  unverifiedRunning: number,
): 'go' | 'skip' | 'stop' {
  if (samePlayer > 0) return 'skip';
  return unverifiedRunning >= MAX_UNVERIFIED_IN_FLIGHT ? 'stop' : 'go';
}

const SAME_ID = {
  in: ['SENDING', 'PROCESSING', 'REVIEW'] as ('SENDING' | 'PROCESSING' | 'REVIEW')[],
};
const RUNNING = { in: ['SENDING', 'PROCESSING'] as ('SENDING' | 'PROCESSING')[] };

export async function unverifiedOnHold(playerId: string): Promise<'go' | 'skip' | 'stop'> {
  const [same, running] = await Promise.all([
    prisma.providerOrder.count({ where: { status: SAME_ID, order: { playerId } } }),
    prisma.providerOrder.count({ where: { status: RUNNING, order: { playerName: null } } }),
  ]);
  return unverifiedHold(same, running);
}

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
