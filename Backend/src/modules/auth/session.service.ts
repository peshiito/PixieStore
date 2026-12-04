import { createHash, randomBytes } from 'node:crypto';
import { prisma } from '../../lib/prisma.js';

export const SESSION_TTL_MS = 7 * 24 * 60 * 60_000;
const TOUCH_EVERY_MS = 5 * 60_000;

export interface ClientMeta {
  ip?: string;
  userAgent?: string;
}

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

/** Token aleatorio de 256 bits. Solo viaja en la cookie; en la DB queda el hash. */
export async function createSession(adminId: number, meta: ClientMeta) {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await prisma.adminSession.create({
    data: {
      adminId,
      tokenHash: hashToken(token),
      expiresAt,
      ip: meta.ip?.slice(0, 45),
      userAgent: meta.userAgent?.slice(0, 255),
    },
  });
  return { token, expiresAt };
}

/** Sesión válida (no cerrada, no vencida, admin activo) o null. */
export async function findSession(token: string) {
  const session = await prisma.adminSession.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { admin: true },
  });
  if (!session || session.revokedAt || session.expiresAt <= new Date()) return null;
  if (!session.admin.active) return null;
  if (Date.now() - session.lastSeenAt.getTime() > TOUCH_EVERY_MS) {
    await prisma.adminSession.update({
      where: { id: session.id },
      data: { lastSeenAt: new Date() },
    });
  }
  return session;
}

export async function revokeSession(adminId: number, sessionId: number): Promise<boolean> {
  const res = await prisma.adminSession.updateMany({
    where: { id: sessionId, adminId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  return res.count === 1;
}

/** Cierra todas las sesiones del admin (menos `exceptId`, la actual, si se pasa). */
export async function revokeAllSessions(adminId: number, exceptId?: number): Promise<number> {
  const res = await prisma.adminSession.updateMany({
    where: { adminId, revokedAt: null, ...(exceptId && { id: { not: exceptId } }) },
    data: { revokedAt: new Date() },
  });
  return res.count;
}
