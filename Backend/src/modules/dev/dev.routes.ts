import { Router } from 'express';
import { sendOk } from '../../shared/http/response.js';
import { orderCodeSchema } from '../orders/orders.schemas.js';
import { markPaid } from '../orders/order-payment.js';
import { getOrder } from '../orders/orders.service.js';

/** Solo con PAYMENTS_MODE=mock y fuera de producción: simula que el pago se aprobó. */
export const devRouter = Router();

devRouter.post('/orders/:code/pay', async (req, res) => {
  const code = orderCodeSchema.parse(req.params['code']);
  await markPaid(code);
  sendOk(res, await getOrder(code));
});
