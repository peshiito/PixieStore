import { logger } from '../../../lib/logger.js';
import { prisma } from '../../../lib/prisma.js';
import { AppError } from '../../../shared/errors/app-error.js';
import { hashPassword, verifyPassword } from '../../auth/password.js';
import type { ClientMeta } from '../../auth/session.service.js';
import { afterFailure, isLocked } from './reseller-lock.js';
import { createResellerSession, revokeResellerSessions } from './reseller-session.js';

export const invalidReseller = () =>
  new AppError(401, 'INVALID_CREDENTIALS', 'Usuario o contraseña incorrectos');

/** Entra con el usuario o con el email. */
const findByLogin = (login: string) =>
  prisma.reseller.findFirst({
    where: login.includes('@') ? { email: login } : { username: login },
  });

/**
 * Login del revendedor. Siempre el mismo error (no existe, contraseña mal, bloqueada o pausada):
 * no revela qué cuentas hay.
 */
export async function resellerLogin(login: string, password: string, meta: ClientMeta) {
  const r = await findByLogin(login);
  const ok = await verifyPassword(r?.passwordHash ?? null, password);
  const locked = isLocked(r?.lockedUntil ?? null);
  if (!r || !ok || !r.active || locked) {
    if (r && !locked) {
      await prisma.reseller.update({ where: { id: r.id }, data: afterFailure(r, new Date()) });
    }
    throw invalidReseller();
  }
  await prisma.reseller.update({
    where: { id: r.id },
    data: { failedLogins: 0, failWindowAt: null, lockedUntil: null, lastLoginAt: new Date() },
  });
  logger.info({ resellerId: r.id }, 'Revendedor entró');
  return { reseller: r, ...(await createResellerSession(r.id, meta)) };
}

/** Cambia la contraseña (sale de "temporal") y cierra las otras sesiones. */
export async function changeResellerPassword(
  resellerId: number,
  sessionId: number,
  current: string,
  next: string,
) {
  const r = await prisma.reseller.findUniqueOrThrow({ where: { id: resellerId } });
  if (!(await verifyPassword(r.passwordHash, current))) throw invalidReseller();
  if (current === next) {
    throw new AppError(422, 'VALIDATION_ERROR', 'La contraseña nueva tiene que ser distinta');
  }
  await prisma.reseller.update({
    where: { id: resellerId },
    data: { passwordHash: await hashPassword(next), mustChangePassword: false },
  });
  await revokeResellerSessions(resellerId, sessionId);
}
