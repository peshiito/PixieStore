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
export const holdUnverified = (samePlayerInFlight: number, unverifiedInFlight: number) =>
  samePlayerInFlight > 0 || unverifiedInFlight >= MAX_UNVERIFIED_IN_FLIGHT;

const IN_FLIGHT = {
  in: ['SENDING', 'PROCESSING', 'REVIEW'] as ('SENDING' | 'PROCESSING' | 'REVIEW')[],
};

/** ¿Hay que esperar antes de mandar otra recarga sin verificar a este ID? */
export async function unverifiedOnHold(playerId: string): Promise<boolean> {
  const [same, total] = await Promise.all([
    prisma.providerOrder.count({ where: { status: IN_FLIGHT, order: { playerId } } }),
    prisma.providerOrder.count({ where: { status: IN_FLIGHT, order: { playerName: null } } }),
  ]);
  return holdUnverified(same, total);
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
