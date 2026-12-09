import type { Reseller } from '../../../generated/prisma/client.js';

/** Lo que ve el panel de una cuenta (nunca el hash ni los contadores de login). */
export function toResellerAdminView(r: Reseller) {
  return {
    ...{ id: r.id, username: r.username, name: r.name, whatsapp: r.whatsapp, email: r.email },
    ...{ notes: r.notes, active: r.active, balanceArs: r.balanceArs },
    mustChangePassword: r.mustChangePassword,
    locked: Boolean(r.lockedUntil && r.lockedUntil > new Date()),
    lastLoginAt: r.lastLoginAt,
    createdAt: r.createdAt,
  };
}
