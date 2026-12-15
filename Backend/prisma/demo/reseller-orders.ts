import { prisma } from '../../src/lib/prisma.js';
import { move, topup } from './reseller-wallet.js';
import { PACKAGES } from './data.js';
import type { Rng } from './random.js';

/** Precio de revendedor de ejemplo por paquete (el 6.160 no se vende a revendedores en la demo). */
export const RESELLER_PRICE: Record<string, number> = {
  '110': 1000,
  '341': 2950,
  '572': 4900,
  '1166': 9700,
  '2398': 19500,
};

export type Ctx = { rng: Rng; nextCode: () => string; adminId: number; storeIds: string[] };

/** Una compra con saldo: pedido RESELLER + PURCHASE; algunas fallan y se devuelve el saldo. */
export async function buy(
  ctx: Ctx,
  r: { id: number; name: string; whatsapp: string },
  at: Date,
  playerId: string,
) {
  const pack = ctx.rng.weighted(PACKAGES.filter((p) => RESELLER_PRICE[p.id]));
  const qty = ctx.rng.next() < 0.25 ? 2 : 1;
  const unit = RESELLER_PRICE[pack.id] ?? pack.priceArs;
  const total = unit * qty;
  const failed = ctx.rng.next() < 0.08;
  const code = ctx.nextCode();
  const done = new Date(at.getTime() + ctx.rng.int(60, 240) * 1000);
  const { balanceArs } = await prisma.reseller.findUniqueOrThrow({ where: { id: r.id } });
  if (balanceArs < total) {
    const need = Math.max(20_000, Math.ceil((total - balanceArs) / 10_000) * 10_000);
    await topup(r.id, ctx.adminId, new Date(at.getTime() - 3600_000), need);
  }
  const o = await prisma.order.create({
    data: {
      ...{ code, channel: 'RESELLER', resellerId: r.id, name: r.name, phone: r.whatsapp },
      ...{ playerId, playerName: `Jugador${playerId.slice(-4)}`, feeArs: 0 },
      ...{
        diamonds: pack.diamonds * qty,
        totalArs: total,
        createdAt: at,
        expiresAt: at,
        paidAt: at,
      },
      status: failed ? 'FALLIDO' : 'ENTREGADO',
      ...(failed ? { refundedAt: done } : { deliveredAt: done }),
      lines: { create: { packageId: pack.id, quantity: qty, unitArs: unit } },
      units: {
        create: Array.from({ length: qty }, (_, i) => ({
          ...{ packageId: pack.id, externalOrderId: `${code}-${i + 1}`, attempts: 1 },
          ...{
            jadhOrderId: `SIM-${code}-${i + 1}`,
            costUsd: pack.cost,
            usdRate: 1420,
            createdAt: at,
          },
          ...(failed
            ? { status: 'FAILED' as const, refundedAt: done, lastError: 'Simulado: falló' }
            : { status: 'COMPLETED' as const }),
        })),
      },
    },
    include: { units: true },
  });
  await move(at, {
    ...{ resellerId: r.id, amountArs: total, direction: 'out', type: 'PURCHASE' },
    reference: `order:${o.id}`,
    reason: `${o.diamonds} diamantes · ID ${playerId} (${code})`,
  });
  if (failed)
    for (const u of o.units)
      await move(done, {
        ...{ resellerId: r.id, amountArs: unit, direction: 'in', type: 'REFUND' },
        ...{
          reference: `refund:unit:${u.id}`,
          reason: `No se pudo cargar · ID ${playerId} (${code})`,
        },
      });
}
