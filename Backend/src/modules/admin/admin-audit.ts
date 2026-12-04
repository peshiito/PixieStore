import type { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';

/** Deja registrado quién hizo qué desde el panel. */
export async function audit(
  adminId: number,
  action: string,
  target?: string,
  detail?: Prisma.InputJsonValue,
) {
  await prisma.adminAction.create({
    data: {
      adminId,
      action,
      target: target?.slice(0, 60) ?? null,
      ...(detail !== undefined && { detail }),
    },
  });
}
