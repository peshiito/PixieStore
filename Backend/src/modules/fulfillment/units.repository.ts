import type { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';
import type { UnitUpdate } from './unit-outcome.js';

/** Crea una recarga por cada unidad del carrito (AB790-803-1, -2…). Seguro de llamar más de una vez. */
export async function ensureUnits(
  orderId: number,
  db: Prisma.TransactionClient = prisma,
): Promise<void> {
  const order = await db.order.findUniqueOrThrow({
    where: { id: orderId },
    include: { lines: true },
  });
  const packageIds = order.lines.flatMap((l) =>
    Array.from({ length: l.quantity }, () => l.packageId),
  );
  await db.providerOrder.createMany({
    data: packageIds.map((packageId, i) => ({
      orderId,
      packageId,
      externalOrderId: `${order.code}-${i + 1}`,
    })),
    skipDuplicates: true, // externalOrderId es único: nunca se duplica
  });
}

/** Reclama una recarga para enviarla. Si otro proceso la tomó, devuelve false (no se manda dos veces). */
/** Guarda también el costo en JADH y el dólar del momento (la ganancia de este pedido queda fija). */
export async function claimForSend(
  id: number,
  cost: { costUsd: Prisma.Decimal | null; usdRate: number | null } = {
    costUsd: null,
    usdRate: null,
  },
): Promise<boolean> {
  const { count } = await prisma.providerOrder.updateMany({
    where: { id, status: 'QUEUED' },
    data: { status: 'SENDING', attempts: { increment: 1 }, ...cost },
  });
  return count === 1;
}

export async function applyUnit(
  id: number,
  update: UnitUpdate,
  response?: unknown,
  check = false,
): Promise<void> {
  await prisma.providerOrder.update({
    where: { id },
    data: {
      ...update,
      ...(response !== undefined && { response: response as Prisma.InputJsonValue }),
      ...(check && { checks: { increment: 1 } }),
    },
  });
}

/** Recargas que quedaron "enviándose" por un corte (reinicio): vuelven a la cola, se reenvían igual. */
export async function releaseStuckSends(olderThanMs = 2 * 60_000): Promise<number> {
  const { count } = await prisma.providerOrder.updateMany({
    where: { status: 'SENDING', updatedAt: { lt: new Date(Date.now() - olderThanMs) } },
    data: { status: 'QUEUED', nextCheckAt: null },
  });
  return count;
}
