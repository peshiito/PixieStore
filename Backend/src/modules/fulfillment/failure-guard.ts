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
/** En revisión de JADH pueden terminar fallando: tope propio para no pasar nunca de 9 posibles fallas. */
export const MAX_UNVERIFIED_IN_REVIEW = 2;

/**
 * - `skip`: ya hay una recarga en curso para ESE ID (incluida una en revisión de JADH): se saltea esta
 *   y la cola sigue con las demás.
 * - `stop`: ya hay 3 sin verificar en proceso o 2 sin verificar en revisión de JADH.
 * Peor caso de fallas posibles: 4 fallidas recientes (con 5 se pausa) + 3 en proceso + 2 en revisión =
 * 9, siempre por debajo de las 10 con las que JADH pausa la cuenta.
 */
export function unverifiedHold(
  samePlayer: number,
  running: number,
  reviewing: number,
): 'go' | 'skip' | 'stop' {
  if (samePlayer > 0) return 'skip';
  const full = running >= MAX_UNVERIFIED_IN_FLIGHT || reviewing >= MAX_UNVERIFIED_IN_REVIEW;
  return full ? 'stop' : 'go';
}

const SAME_ID = {
  in: ['SENDING', 'PROCESSING', 'REVIEW'] as ('SENDING' | 'PROCESSING' | 'REVIEW')[],
};
const RUNNING = { in: ['SENDING', 'PROCESSING'] as ('SENDING' | 'PROCESSING')[] };

export async function unverifiedOnHold(playerId: string): Promise<'go' | 'skip' | 'stop'> {
  const unverified = { playerName: null };
  const [same, running, reviewing] = await Promise.all([
    prisma.providerOrder.count({ where: { status: SAME_ID, order: { playerId } } }),
    prisma.providerOrder.count({ where: { status: RUNNING, order: unverified } }),
    prisma.providerOrder.count({ where: { status: 'REVIEW', order: unverified } }),
  ]);
  return unverifiedHold(same, running, reviewing);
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
