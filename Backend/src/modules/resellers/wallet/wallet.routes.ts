import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../../lib/prisma.js';
import { sendOk } from '../../../shared/http/response.js';
import { currentUsdRate } from '../../finance/usd-rate.js';
import { currentReseller } from '../accounts/reseller.middleware.js';
import { movementsOf } from './wallet-admin.service.js';
import { usdtReference } from './wallet.rules.js';

/** GET /api/resellers/wallet: saldo en pesos, su referencia en USDT y los movimientos. */
export const walletRouter = Router();

walletRouter.get('/wallet', async (req, res) => {
  const { id } = currentReseller(res);
  const before = z.coerce.number().int().positive().optional().parse(req.query['before']);
  const [r, rate, page] = await Promise.all([
    prisma.reseller.findUniqueOrThrow({ where: { id }, select: { balanceArs: true } }),
    currentUsdRate(),
    movementsOf(id, before),
  ]);
  sendOk(res, {
    balanceArs: r.balanceArs,
    usdt: usdtReference(r.balanceArs, rate?.value ?? null),
    usdRate: rate?.value ?? null,
    // El revendedor no ve quién del equipo hizo el ajuste ni la referencia interna.
    movements: page.movements.map(({ by: _by, reference: _ref, ...m }) => m),
    next: page.next,
  });
});
