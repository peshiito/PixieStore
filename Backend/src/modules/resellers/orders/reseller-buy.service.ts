import { prisma } from '../../../lib/prisma.js';
import { emitOrderPaid } from '../../fulfillment/fulfillment-trigger.js';
import { assertOpen } from '../../maintenance/maintenance.js';
import { generateOrderCode } from '../../orders/order-code.js';
import { assertStockFor } from '../../orders/order-stock.js';
import { verifyPlayer } from '../../players/players.service.js';
import type { AuthReseller } from '../accounts/reseller.middleware.js';
import { applyMovement, isDuplicate } from '../wallet/wallet.service.js';
import { checkPlayer, resellerPrice } from './reseller-buy.rules.js';
import type { BuyInput } from './reseller-order.schemas.js';

/**
 * Compra con saldo. Antes: tienda abierta, precio de revendedor, ID (si es inválido NO se cobra) y
 * stock compartido con la tienda. Después, en UNA transacción: crea el pedido ya pagado y descuenta
 * el saldo (`order:<id>`). Sin saldo no queda nada a medias. Entra a la misma cola que la tienda.
 */
export async function buyWithBalance(who: AuthReseller, input: BuyInput) {
  await assertOpen();
  const pkg = await prisma.package.findUnique({ where: { id: input.packageId } });
  const unit = resellerPrice(pkg);
  const playerName = checkPlayer(await verifyPlayer(input.playerId), input.idChecked);
  await assertStockFor([
    { packageId: input.packageId, quantity: input.qty, jadhCostUsd: pkg?.jadhCostUsd ?? null },
  ]);
  const reseller = await prisma.reseller.findUniqueOrThrow({ where: { id: who.id } });
  const total = unit * input.qty;
  const now = new Date();
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const order = await prisma.$transaction(async (tx) => {
        const o = await tx.order.create({
          data: {
            ...{ code: generateOrderCode(), channel: 'RESELLER', resellerId: reseller.id },
            ...{ name: reseller.name, phone: reseller.whatsapp.slice(0, 20) },
            ...{ playerId: input.playerId, playerName, status: 'PENDIENTE' },
            ...{ diamonds: (pkg?.diamonds ?? 0) * input.qty, totalArs: total, feeArs: 0 },
            ...{ createdAt: now, expiresAt: now, paidAt: now },
            lines: { create: { packageId: input.packageId, quantity: input.qty, unitArs: unit } },
          },
        });
        await applyMovement(tx, {
          ...{ resellerId: reseller.id, amountArs: total, direction: 'out', type: 'PURCHASE' },
          reference: `order:${o.id}`,
          reason: `${o.diamonds} diamantes · ID ${input.playerId} (${o.code})`,
          requireActive: true,
        });
        return o;
      });
      emitOrderPaid(order.code);
      return { code: order.code, totalArs: total };
    } catch (err) {
      if (!isDuplicate(err)) throw err; // el código chocó con otro: se prueba uno nuevo
    }
  }
  throw new Error('No se pudo generar un código de pedido único');
}
