import { Prisma } from '../../../generated/prisma/client.js';
import { prisma } from '../../../lib/prisma.js';
import { AppError } from '../../../shared/errors/app-error.js';
import { hashPassword } from '../../auth/password.js';
import { revokeResellerSessions } from '../../resellers/accounts/reseller-session.js';
import type { z } from 'zod';
import type {
  createResellerSchema,
  updateResellerSchema,
} from '../../resellers/reseller-admin.schemas.js';
import { tempPassword } from '../../resellers/temp-password.js';

const taken = (err: unknown) =>
  err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002';
const conflict = () => new AppError(409, 'CONFLICT', 'Ese usuario o email ya lo usa otra cuenta');

/** Crea la cuenta con una contraseña temporal que se devuelve UNA sola vez. */
export async function createReseller(input: z.infer<typeof createResellerSchema>, adminId: number) {
  const password = tempPassword();
  try {
    const r = await prisma.reseller.create({
      data: {
        ...{ username: input.username, name: input.name, whatsapp: input.whatsapp },
        ...{ email: input.email ?? null, notes: input.notes ?? null },
        passwordHash: await hashPassword(password),
        createdById: adminId,
      },
    });
    return { id: r.id, username: r.username, tempPassword: password };
  } catch (err) {
    throw taken(err) ? conflict() : err;
  }
}

export async function updateReseller(id: number, data: z.infer<typeof updateResellerSchema>) {
  await mustExist(id);
  try {
    await prisma.reseller.update({ where: { id }, data });
  } catch (err) {
    throw taken(err) ? conflict() : err;
  }
}

/** Pausada: no entra y se le cierran las sesiones al toque. El saldo queda congelado. */
export async function setResellerActive(id: number, active: boolean) {
  await mustExist(id);
  await prisma.reseller.update({ where: { id }, data: { active } });
  if (!active) await revokeResellerSessions(id);
}

/** Contraseña temporal nueva (la pidió por WhatsApp): la cambia al entrar. */
export async function resetResellerPassword(id: number) {
  await mustExist(id);
  const password = tempPassword();
  await prisma.reseller.update({
    where: { id },
    data: {
      passwordHash: await hashPassword(password),
      mustChangePassword: true,
      ...{ failedLogins: 0, failWindowAt: null, lockedUntil: null },
    },
  });
  await revokeResellerSessions(id);
  return { tempPassword: password };
}

export async function mustExist(id: number) {
  const r = await prisma.reseller.findUnique({ where: { id } });
  if (!r) throw new AppError(404, 'NOT_FOUND', 'No existe ese revendedor');
  return r;
}
