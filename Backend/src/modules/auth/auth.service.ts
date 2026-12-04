import { logger } from '../../lib/logger.js';
import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../shared/errors/app-error.js';
import { hashPassword, verifyPassword } from './password.js';
import { createSession, revokeAllSessions, type ClientMeta } from './session.service.js';

/** Fallos seguidos de una cuenta (sumando todas las IPs) antes de bloquearla 15 minutos. */
export const MAX_FAILED_LOGINS = 10;
const LOCK_MS = 15 * 60_000;

export const invalid = () =>
  new AppError(401, 'INVALID_CREDENTIALS', 'Email o contraseña incorrectos');

/**
 * Login con email y contraseña. Siempre el mismo error (email inexistente, contraseña mal, cuenta
 * bloqueada o desactivada): no revela qué cuentas existen.
 */
export async function login(email: string, password: string, meta: ClientMeta) {
  const admin = await prisma.admin.findUnique({ where: { email } });
  const ok = await verifyPassword(admin?.passwordHash ?? null, password);
  const locked = Boolean(admin?.lockedUntil && admin.lockedUntil > new Date());
  if (!admin || !ok || !admin.active || locked) {
    if (admin && !locked) await registerFailure(admin.id);
    throw invalid();
  }
  await prisma.admin.update({
    where: { id: admin.id },
    data: { failedLogins: 0, lockedUntil: null },
  });
  logger.info({ adminId: admin.id }, 'Entró al panel');
  return { admin, ...(await createSession(admin.id, meta)) };
}

/** Suma el fallo de forma atómica y bloquea al llegar al tope. */
async function registerFailure(adminId: number): Promise<void> {
  const { failedLogins } = await prisma.admin.update({
    where: { id: adminId },
    data: { failedLogins: { increment: 1 } },
    select: { failedLogins: true },
  });
  if (failedLogins < MAX_FAILED_LOGINS) return;
  await prisma.admin.update({
    where: { id: adminId },
    data: { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MS) },
  });
}

/** Cambia la contraseña y cierra las otras sesiones (si alguien la tenía, queda afuera). */
export async function changePassword(
  adminId: number,
  sessionId: number,
  current: string,
  next: string,
) {
  const admin = await prisma.admin.findUniqueOrThrow({ where: { id: adminId } });
  if (!(await verifyPassword(admin.passwordHash, current))) throw invalid();
  await prisma.admin.update({
    where: { id: adminId },
    data: { passwordHash: await hashPassword(next) },
  });
  await revokeAllSessions(adminId, sessionId);
}
