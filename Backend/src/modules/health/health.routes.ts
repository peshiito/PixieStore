import { Router } from 'express';
import { prisma } from '../../lib/prisma.js';
import { env } from '../../config/env.js';
import { sendOk } from '../../shared/http/response.js';

export const healthRouter = Router();

/** Para monitoreo: la API responde y la base de datos también. */
healthRouter.get('/', async (_req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  sendOk(res, { ok: true, fulfillment: env.FULFILLMENT_MODE, jadh: env.JADH_MODE });
});
