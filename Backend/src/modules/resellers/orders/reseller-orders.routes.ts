import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../../lib/prisma.js';
import { createRateLimiter } from '../../../middlewares/rate-limit.js';
import { AppError } from '../../../shared/errors/app-error.js';
import { sendOk } from '../../../shared/http/response.js';
import { playerIdSchema } from '../../orders/orders.schemas.js';
import { verifyPlayer } from '../../players/players.service.js';
import { sellableStock } from '../../providers/stock-state.js';
import { currentReseller } from '../accounts/reseller.middleware.js';
import { buyWithBalance } from './reseller-buy.service.js';
import { buySchema } from './reseller-order.schemas.js';
import { toResellerOrderView } from './reseller-order.view.js';

/** Paquetes, verificar ID, comprar con saldo y ver sus compras. */
export const resellerOrdersRouter = Router();
const full = { lines: true, units: { select: { status: true, lastError: true } } } as const;

/** Precio de revendedor y si se puede comprar. NUNCA el número de stock ni el precio del público. */
resellerOrdersRouter.get('/packages', async (_req, res) => {
  const rows = await prisma.package.findMany({
    where: { resellerPriceArs: { not: null } },
    orderBy: { sortOrder: 'asc' },
  });
  sendOk(res, {
    packages: rows.map((p) => ({
      ...{ id: p.id, diamonds: p.diamonds, priceArs: p.resellerPriceArs, popular: p.popular },
      available: p.active && p.jadhAvailable && sellableStock(p.jadhCostUsd) !== 0,
    })),
  });
});

// Un revendedor verifica muchos IDs: más margen que la tienda (además del tope hacia JADH).
resellerOrdersRouter.post('/players/verify', createRateLimiter(30), async (req, res) => {
  const { playerId } = z.object({ playerId: playerIdSchema }).parse(req.body);
  sendOk(res, await verifyPlayer(playerId));
});

resellerOrdersRouter.post('/orders', createRateLimiter(30), async (req, res) => {
  sendOk(res, await buyWithBalance(currentReseller(res), buySchema.parse(req.body)), 201);
});

resellerOrdersRouter.get('/orders', async (req, res) => {
  const q = z
    .object({
      playerId: playerIdSchema.optional(),
      before: z.coerce.number().int().positive().optional(),
    })
    .parse(req.query);
  const rows = await prisma.order.findMany({
    where: {
      resellerId: currentReseller(res).id,
      ...(q.playerId && { playerId: q.playerId }),
      ...(q.before && { id: { lt: q.before } }),
    },
    orderBy: { id: 'desc' },
    take: 30,
    include: full,
  });
  sendOk(res, {
    orders: rows.map(toResellerOrderView),
    next: rows.length === 30 ? rows.at(-1)?.id : null,
  });
});

resellerOrdersRouter.get('/orders/:code', async (req, res) => {
  const code = z.string().max(12).parse(req.params['code']);
  // Solo las suyas: con el código de otro revendedor da "no existe".
  const o = await prisma.order.findFirst({
    where: { code, resellerId: currentReseller(res).id },
    include: full,
  });
  if (!o) throw new AppError(404, 'NOT_FOUND', 'No encontramos esa compra');
  sendOk(res, toResellerOrderView(o));
});
