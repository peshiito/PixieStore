import { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../shared/errors/app-error.js';
import { generateOrderCode } from './order-code.js';
import { verifyPlayer } from '../players/players.service.js';
import { createCheckoutFor } from '../payments/checkout.service.js';
import { env } from '../../config/env.js';
import { assertOpen } from '../maintenance/maintenance.js';
import { assertStockFor } from './order-stock.js';
import type { CreateOrderInput } from './orders.schemas.js';
import { toOrderSummary, toOrderView, type OrderSummary, type OrderView } from './order-view.js';

const withLines = { lines: true } as const;

/** Crea el pedido con precios del servidor (nunca los que manda el navegador). */
export async function createOrder(input: CreateOrderInput): Promise<OrderView> {
  await assertOpen();
  const ids = [...new Set(input.items.map((i) => i.id))];
  const packages = await prisma.package.findMany({ where: { id: { in: ids } } });
  const lines = input.items.map((item) => {
    const p = packages.find((x) => x.id === item.id);
    if (!p || !p.active || !p.jadhAvailable) {
      throw new AppError(409, 'PACKAGE_UNAVAILABLE', `El paquete ${item.id} no está disponible`);
    }
    return {
      packageId: p.id,
      quantity: item.qty,
      unitArs: p.priceArs,
      diamonds: p.diamonds,
      jadhCostUsd: p.jadhCostUsd,
    };
  });
  await assertStockFor(lines);
  // Nunca un pedido para un ID que JADH dice que no existe (si no se pudo preguntar, se vuelve a
  // verificar antes de recargar).
  const player = await verifyPlayer(input.playerId);
  if (player.status === 'invalid') {
    throw new AppError(422, 'PLAYER_NOT_FOUND', 'No encontramos ese ID de jugador');
  }
  const data = {
    name: input.name,
    phone: input.phone,
    playerId: input.playerId,
    playerName: player.status === 'valid' ? player.name : null,
    expiresAt: new Date(Date.now() + env.ORDER_PAY_MINUTES * 60_000),
    diamonds: lines.reduce((s, l) => s + l.diamonds * l.quantity, 0),
    totalArs: lines.reduce((s, l) => s + l.unitArs * l.quantity, 0),
    lines: {
      create: lines.map(({ packageId, quantity, unitArs }) => ({ packageId, quantity, unitArs })),
    },
  };
  // El código es aleatorio: si choca con uno existente, se prueba otro.
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const order = await prisma.order.create({
        data: { ...data, code: generateOrderCode() },
        include: withLines,
      });
      await createCheckoutFor(order);
      return toOrderView(order);
    } catch (err) {
      const duplicate = err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002';
      if (!duplicate) throw err;
    }
  }
  throw new Error('No se pudo generar un código de pedido único');
}

export async function getOrder(code: string): Promise<OrderView> {
  const order = await prisma.order.findUnique({ where: { code }, include: withLines });
  if (!order) throw new AppError(404, 'NOT_FOUND', 'No encontramos ese pedido');
  return toOrderView(order);
}

/** Historial por ID de jugador (últimos 20), sin códigos completos ni datos privados. */
export async function ordersByPlayer(playerId: string): Promise<OrderSummary[]> {
  const rows = await prisma.order.findMany({
    where: { playerId },
    orderBy: { createdAt: 'desc' },
    take: 20,
  });
  return rows.map(toOrderSummary);
}
