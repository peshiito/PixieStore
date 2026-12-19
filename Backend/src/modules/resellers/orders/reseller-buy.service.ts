import { prisma } from '../../../lib/prisma.js';
import { createSerial } from '../../../lib/serial.js';
import { emitOrderPaid } from '../../fulfillment/fulfillment-trigger.js';
import { ensureUnits } from '../../fulfillment/units.repository.js';
import { assertOpen } from '../../maintenance/maintenance.js';
import { generateOrderCode } from '../../orders/order-code.js';
import { assertStockFor } from '../../orders/order-stock.js';
import { verifyPlayer } from '../../players/players.service.js';
import type { AuthReseller } from '../accounts/reseller.middleware.js';
import { applyMovement, isDuplicate } from '../wallet/wallet.service.js';
import { checkPlayer, resellerPrice } from './reseller-buy.rules.js';
import type { BuyInput } from './reseller-order.schemas.js';

const oneByOne = createSerial();
type Priced = { unit: number; diamonds: number; playerName: string | null };

/**
 * Compra con saldo. Antes: tienda abierta, precio de revendedor, ID (si es inválido NO se cobra) y
 * stock compartido con la tienda. Después, en UNA transacción: crea el pedido ya pagado, sus recargas
 * (así el stock queda reservado) y descuenta el saldo (`order:<id>`). Sin saldo no queda nada a medias.
 */
export async function buyWithBalance(who: AuthReseller, input: BuyInput) {
  await assertOpen();
  const pkg = await prisma.package.findUnique({ where: { id: input.packageId } });
  const unit = resellerPrice(pkg);
  const playerName = checkPlayer(await verifyPlayer(input.playerId), input.idChecked);
  const cost = { packageId: input.packageId, jadhCostUsd: pkg?.jadhCostUsd ?? null };
  // De a una: mirar el stock y reservarlo tiene que ser un solo paso entre todos los revendedores.
  const bought = await oneByOne(async () => {
    await assertStockFor([{ ...cost, quantity: input.qty }]);
    return charge(who.id, input, { unit, diamonds: pkg?.diamonds ?? 0, playerName });
  });
  emitOrderPaid(bought.code);
  return bought;
}

async function charge(resellerId: number, input: BuyInput, p: Priced) {
  const reseller = await prisma.reseller.findUniqueOrThrow({ where: { id: resellerId } });
  const total = p.unit * input.qty;
  const now = new Date();
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await prisma.$transaction(async (tx) => {
        // Primero la fila del revendedor: dos movimientos juntos esperan en vez de trabarse entre sí.
        await tx.$queryRaw`SELECT id FROM Reseller WHERE id = ${resellerId} FOR UPDATE`;
        const o = await tx.order.create({
          data: {
            ...{ code: generateOrderCode(), channel: 'RESELLER', resellerId: reseller.id },
            ...{ name: reseller.name, phone: reseller.whatsapp.slice(0, 20) },
            ...{ playerId: input.playerId, playerName: p.playerName, status: 'PENDIENTE' },
            ...{ diamonds: p.diamonds * input.qty, totalArs: total, feeArs: 0 },
            ...{ createdAt: now, expiresAt: now, paidAt: now },
            lines: { create: { packageId: input.packageId, quantity: input.qty, unitArs: p.unit } },
          },
        });
        await applyMovement(tx, {
          ...{ resellerId: reseller.id, amountArs: total, direction: 'out', type: 'PURCHASE' },
          reference: `order:${o.id}`,
          reason: `${o.diamonds} diamantes · ID ${input.playerId} (${o.code})`,
          requireActive: true,
        });
        await ensureUnits(o.id, tx);
        return { code: o.code, totalArs: total };
      });
    } catch (err) {
      if (!isDuplicate(err)) throw err; // el código chocó con otro: se prueba uno nuevo
    }
  }
  throw new Error('No se pudo generar un código de pedido único');
}
