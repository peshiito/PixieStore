import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../shared/errors/app-error.js';
import { sendOk } from '../../shared/http/response.js';
import { webhookSecret } from '../../integrations/chytapay/chy.factory.js';
import { signatureHeader } from '../../integrations/chytapay/chy.signature.js';
import { handleChytapayWebhook } from '../payments/webhook.service.js';
import { orderCodeSchema } from '../orders/orders.schemas.js';
import { simulatedOutage } from '../../integrations/simulated-outage.js';

/**
 * SOLO desarrollo con CHYTAPAY_MODE=mock: hace de Chytapay y manda un aviso FIRMADO al mismo servicio
 * que recibe los reales (pago total, parcial o vencido). No cobra nada.
 */
export const devRouter = Router();

// Cerrado por defecto: aunque se monte por error, en producción o con cobros reales no existe.
devRouter.use((_req, _res, next) => {
  if (env.NODE_ENV === 'production' || env.CHYTAPAY_MODE !== 'mock') {
    return next(new AppError(404, 'ROUTE_NOT_FOUND', 'No existe'));
  }
  next();
});

const input = z.object({
  code: orderCodeSchema,
  kind: z.enum(['total', 'partial', 'expired']).default('total'),
});

devRouter.post('/chytapay/simulate', async (req, res) => {
  const { code, kind } = input.parse(req.body);
  const order = await prisma.order.findUnique({ where: { code } });
  if (!order) throw new AppError(404, 'NOT_FOUND', 'No encontramos ese pedido');
  const price = order.totalArs;
  const paid = kind === 'partial' ? Math.round(price / 2) : price;
  const payload =
    kind === 'expired'
      ? { event: 'payment_request.expired', livemode: false, referenceId: code }
      : {
          ...{ event: 'payment_request.payment_received', livemode: false, referenceId: code },
          stateType: kind === 'total' ? 'total_payment' : 'partial_payment',
          ...{ requestedAmount: price, paidAmount: paid, thisPaymentAmount: paid },
          reconciledPayerCuil: '20123456786',
        };
  const raw = Buffer.from(JSON.stringify(payload));
  const status = await handleChytapayWebhook({
    raw,
    signature: signatureHeader(raw, webhookSecret() ?? ''),
    webhookId: `sim-${randomUUID()}`,
  });
  sendOk(res, { status });
});

/** Simula que JADH o Chytapay se caen (solo los clientes simulados lo leen). */
devRouter.post('/outage', (req, res) => {
  const body = z
    .object({ service: z.enum(['jadh', 'chytapay']), down: z.boolean() })
    .parse(req.body);
  simulatedOutage[body.service] = body.down;
  sendOk(res, simulatedOutage);
});
