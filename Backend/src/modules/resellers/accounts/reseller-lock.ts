import { prisma } from '../../../lib/prisma.js';

/** Fallos de una cuenta en 15 min (sumando todas las IPs) antes de bloquearla 15 min. */
export const MAX_RESELLER_FAILS = 10;
export const FAIL_WINDOW_MS = 15 * 60_000;
export const LOCK_MS = 15 * 60_000;

export const isLocked = (lockedUntil: Date | null, now = new Date()) =>
  Boolean(lockedUntil && lockedUntil > now);

/** ¿Ya bloquear? (regla pura) */
export const reachedLimit = (failedLogins: number) => failedLogins >= MAX_RESELLER_FAILS;

/**
 * Suma un fallo de forma ATÓMICA (dos intentos al mismo tiempo no pisan el contador): si la ventana
 * venció arranca de 1; si no, incrementa en la base y bloquea al llegar al tope.
 */
export async function registerResellerFailure(id: number, now = new Date()): Promise<void> {
  const stale = new Date(now.getTime() - FAIL_WINDOW_MS);
  const fresh = await prisma.reseller.updateMany({
    where: { id, OR: [{ failWindowAt: null }, { failWindowAt: { lt: stale } }] },
    data: { failedLogins: 1, failWindowAt: now },
  });
  if (fresh.count === 1) return;
  const { failedLogins } = await prisma.reseller.update({
    where: { id },
    data: { failedLogins: { increment: 1 } },
    select: { failedLogins: true },
  });
  if (!reachedLimit(failedLogins)) return;
  await prisma.reseller.update({
    where: { id },
    data: { failedLogins: 0, failWindowAt: null, lockedUntil: new Date(now.getTime() + LOCK_MS) },
  });
}
