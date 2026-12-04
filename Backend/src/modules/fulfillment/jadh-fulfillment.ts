import { jadhClient } from '../../integrations/jadh/jadh.factory.js';
import type { JadhClient } from '../../integrations/jadh/jadh.types.js';
import { prisma } from '../../lib/prisma.js';
import { syncOrderStatus } from './order-sync.js';
import { pollUnit } from './unit-poll.js';
import { sendUnit } from './unit-sender.js';
import { ensureUnits, releaseStuckSends } from './units.repository.js';
import { readSetting } from '../settings/settings.store.js';

const due = (now: Date) => ({ OR: [{ nextCheckAt: null }, { nextCheckAt: { lte: now } }] });
// Los pedidos de muestra no se recargan nunca (gastarían saldo real con JADH en vivo).
const open = {
  isDemo: false,
  status: { in: ['PENDIENTE', 'DEMORADO'] as ('PENDIENTE' | 'DEMORADO')[] },
};

/** Un paso del motor de entregas: crea recargas, las manda, las sigue y actualiza los pedidos. */
export async function runJadhFulfillment(client: JadhClient = jadhClient): Promise<void> {
  const now = new Date();
  await releaseStuckSends();
  for (const o of await prisma.order.findMany({
    where: { ...open, units: { none: {} } },
    select: { id: true },
  })) {
    await ensureUnits(o.id);
  }
  const queued = await prisma.providerOrder.findMany({
    where: { status: 'QUEUED', ...due(now) },
    orderBy: { createdAt: 'asc' },
    take: 30,
    include: { order: { select: { playerId: true } }, package: true },
  });
  // De a una: JADH procesa las recargas por ID de una en una por cuenta. Una que tiene que esperar por
  // su ID se saltea (`skip`); solo un freno general corta la vuelta (`stop`). Con las cargas a mano
  // no se manda nada nuevo (las que JADH ya tiene se siguen consultando hasta terminar).
  const manual = (await readSetting('fulfillment')).mode === 'MANUAL';
  if (!manual) for (const unit of queued) if ((await sendUnit(unit, client)) === 'stop') break;
  const running = await prisma.providerOrder.findMany({
    where: { status: { in: ['PROCESSING', 'REVIEW'] }, nextCheckAt: { lte: now } },
    orderBy: { nextCheckAt: 'asc' },
    take: 10,
  });
  for (const unit of running) if (!(await pollUnit(unit, client))) break;
  for (const o of await prisma.order.findMany({ where: open, select: { id: true } })) {
    await syncOrderStatus(o.id);
  }
}

let running: Promise<void> | null = null;

/** Corre un paso del motor sin superponerse (lo usan el job y el aviso de "pedido pagado"). */
export function kickJadhFulfillment(): Promise<void> {
  running ??= runJadhFulfillment().finally(() => {
    running = null;
  });
  return running;
}
