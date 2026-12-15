import { prisma } from '../../src/lib/prisma.js';
import { applyMovement } from '../../src/modules/resellers/wallet/wallet.service.js';

/** Movimiento de la demo con la MISMA regla del saldo (applyMovement), fechado en el pasado. */
export async function move(at: Date, m: Parameters<typeof applyMovement>[1]) {
  await prisma.$transaction(async (tx) => {
    await applyMovement(tx, m);
    await tx.resellerMovement.update({
      where: { reference: m.reference },
      data: { createdAt: at },
    });
  });
}

export async function topup(resellerId: number, adminId: number, at: Date, amountArs: number) {
  await move(at, {
    ...{ resellerId, amountArs, direction: 'in', type: 'TOPUP', adminId },
    ...{ reference: `topup:demo-${resellerId}-${at.getTime()}`, reason: 'Transferencia (demo)' },
  });
}
