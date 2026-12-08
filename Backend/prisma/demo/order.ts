import type { OrderStatus, UnitStatus } from '../../src/generated/prisma/client.js';
import { prisma } from '../../src/lib/prisma.js';
import type { Customer } from './customers.js';
import { PACKAGES } from './data.js';
import type { Rng } from './random.js';

const FEE_PERCENT = 3.5;
export type DemoOrder = {
  id: number;
  code: string;
  status: OrderStatus;
  playerId: string;
  nick: string;
  diamonds: number;
};

export async function createOrder(
  rng: Rng,
  code: string,
  who: Customer,
  at: Date,
  status: OrderStatus,
  unit: UnitStatus = 'COMPLETED',
): Promise<DemoOrder> {
  const pack = rng.weighted(PACKAGES);
  const qty = rng.next() < 0.12 ? 2 : 1;
  const total = pack.priceArs * qty;
  const paid = status !== 'VENCIDO' && status !== 'REVISION';
  const order = await prisma.order.create({
    data: {
      code,
      name: who.name,
      phone: who.phone,
      playerId: who.playerId,
      playerName: who.nick,
      diamonds: pack.diamonds * qty,
      totalArs: total,
      status,
      createdAt: at,
      expiresAt: new Date(at.getTime() + 15 * 60_000),
      paidAt: paid ? new Date(at.getTime() + rng.int(40, 240) * 1000) : null,
      deliveredAt: status === 'ENTREGADO' ? new Date(at.getTime() + rng.int(60, 300) * 1000) : null,
      feeArs: paid ? Math.round((total * FEE_PERCENT) / 100) : 0,
      lines: { create: { packageId: pack.id, quantity: qty, unitArs: pack.priceArs } },
      units: paid
        ? {
            create: Array.from({ length: qty }, (_, i) => ({
              packageId: pack.id,
              externalOrderId: `${code}-${i + 1}`,
              jadhOrderId: `SIM-${code}-${i + 1}`,
              status: unit,
              attempts: 1,
              costUsd: pack.cost,
              usdRate: 1400 + rng.int(-30, 30),
              createdAt: at,
            })),
          }
        : undefined,
    },
  });
  return {
    id: order.id,
    code,
    status,
    playerId: who.playerId,
    nick: who.nick,
    diamonds: order.diamonds,
  };
}
