import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../../lib/prisma.js';
import { createRateLimiter } from '../../../middlewares/rate-limit.js';
import { sendOk } from '../../../shared/http/response.js';
import { currentReseller } from '../accounts/reseller.middleware.js';
import { claimTopup, topupInfo } from './topup-claim.service.js';
import { normalizeReference } from './topup-reference.js';
import { topupView } from './topup.view.js';

/** Cargas de saldo por Binance desde el portal (/api/resellers/topups) y su nombre de Binance. */
export const resellerTopupsRouter = Router();

resellerTopupsRouter.get('/topups/info', async (_req, res) => {
  sendOk(res, await topupInfo(currentReseller(res).id));
});

resellerTopupsRouter.get('/topups', async (_req, res) => {
  const rows = await prisma.resellerTopup.findMany({
    where: { resellerId: currentReseller(res).id },
    orderBy: { id: 'desc' },
    take: 20,
  });
  sendOk(res, { topups: rows.map(topupView) });
});

const claimSchema = z
  .object({
    usdt: z.number().positive().max(100_000),
    reference: z
      .string()
      .trim()
      .min(6, 'Pegá el número de la operación')
      .max(120)
      .refine((v) => normalizeReference(v).length >= 6, 'Ese número no parece de Binance')
      .refine((v) => normalizeReference(v).length <= 80, 'Ese número no parece de Binance'),
  })
  .strict();

resellerTopupsRouter.post('/topups', createRateLimiter(10), async (req, res) => {
  sendOk(res, await claimTopup(currentReseller(res).id, claimSchema.parse(req.body)), 201);
});

const nameSchema = z
  .object({ binanceName: z.string().trim().min(2, 'Poné tu nombre de Binance').max(100) })
  .strict();

resellerTopupsRouter.patch('/me/binance', createRateLimiter(10), async (req, res) => {
  const { binanceName } = nameSchema.parse(req.body);
  await prisma.reseller.update({ where: { id: currentReseller(res).id }, data: { binanceName } });
  sendOk(res, { binanceName });
});
