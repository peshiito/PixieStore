import { Router } from 'express';
import { env } from '../../config/env.js';
import { AppError } from '../../shared/errors/app-error.js';
import { sendOk } from '../../shared/http/response.js';
import { orderCodeSchema } from '../orders/orders.schemas.js';
import { markPaid } from '../orders/order-payment.js';
import { getOrder } from '../orders/orders.service.js';

/** Solo con PAYMENTS_MODE=mock y fuera de producción: simula que el pago se aprobó. */
export const devRouter = Router();

// Cerrado por defecto: aunque se monte por error, en producción o con pagos reales no existe.
devRouter.use((_req, _res, next) => {
  if (env.NODE_ENV === 'production' || env.PAYMENTS_MODE !== 'mock') {
    return next(new AppError(404, 'ROUTE_NOT_FOUND', 'No existe'));
  }
  next();
});

devRouter.post('/orders/:code/pay', async (req, res) => {
  const code = orderCodeSchema.parse(req.params['code']);
  await markPaid(code);
  sendOk(res, await getOrder(code));
});
