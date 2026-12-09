import { createHash, randomBytes } from 'node:crypto';
import { prisma } from '../../../lib/prisma.js';
import type { ClientMeta } from '../../auth/session.service.js';

export const RESELLER_SESSION_TTL_MS = 7 * 24 * 60 * 60_000;
const TOUCH_EVERY_MS = 5 * 60_000;

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

/** Token aleatorio de 256 bits. Solo viaja en la cookie; en la DB queda el hash. */
export async function createResellerSession(resellerId: number, meta: ClientMeta) {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + RESELLER_SESSION_TTL_MS);
  await prisma.resellerSession.create({
    data: {
      resellerId,
      tokenHash: hashToken(token),
      expiresAt,
      ip: meta.ip?.slice(0, 45),
      userAgent: meta.userAgent?.slice(0, 255),
    },
  });
  return { token, expiresAt };
}

/** Sesión válida (no cerrada, no vencida, cuenta activa) o null. */
export async function findResellerSession(token: string) {
  const session = await prisma.resellerSession.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { reseller: true },
  });
  if (!session || session.revokedAt || session.expiresAt <= new Date()) return null;
  if (!session.reseller.active) return null;
  if (Date.now() - session.lastSeenAt.getTime() > TOUCH_EVERY_MS) {
    await prisma.resellerSession.update({
      where: { id: session.id },
      data: { lastSeenAt: new Date() },
    });
  }
  return session;
}

/** Cierra las sesiones del revendedor (menos `exceptId`, la actual, si se pasa). */
export async function revokeResellerSessions(resellerId: number, exceptId?: number) {
  const res = await prisma.resellerSession.updateMany({
    where: { resellerId, revokedAt: null, ...(exceptId && { id: { not: exceptId } }) },
    data: { revokedAt: new Date() },
  });
  return res.count;
}

export async function revokeResellerSession(resellerId: number, sessionId: number) {
  await prisma.resellerSession.updateMany({
    where: { id: sessionId, resellerId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
