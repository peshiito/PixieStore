import { Router } from 'express';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { mockBinanceControls } from '../../integrations/binance/binance.mock.js';
import { AppError } from '../../shared/errors/app-error.js';
import { sendOk } from '../../shared/http/response.js';
import { matchPendingTopups } from '../resellers/topups/topup-matcher.js';

/**
 * SOLO desarrollo con BINANCE_MODE=mock: hace de "alguien le mandó USDT a Ezequiel" para probar las
 * cargas de revendedores (bien, otro monto, otra cuenta, otra moneda). No hay plata real.
 */
export const devBinanceRouter = Router();

const body = z
  .object({
    usdt: z.number().positive().max(100_000),
    payerName: z.string().trim().max(100).nullable(),
    /** El "ID de orden" que va a pegar el revendedor (si no, uno al azar). */
    orderId: z.string().trim().min(6).max(40).optional(),
    currency: z.string().trim().max(12).optional(),
  })
  .strict();

devBinanceRouter.post('/binance/pay', async (req, res) => {
  if (env.BINANCE_MODE !== 'mock' || env.DEMO_MODE) {
    throw new AppError(404, 'ROUTE_NOT_FOUND', 'No existe');
  }
  const input = body.parse(req.body);
  const tx = mockBinanceControls.pay({
    usdt: input.usdt,
    payerName: input.payerName,
    ...(input.orderId && { orderId: input.orderId }),
    ...(input.currency && { currency: input.currency }),
  });
  await matchPendingTopups();
  sendOk(res, { transactionId: tx.transactionId, orderId: tx.orderId }, 201);
});
