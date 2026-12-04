import { Router } from 'express';
import { z } from 'zod';
import { currentAdmin, requirePermission } from '../../middlewares/admin-auth.js';
import { sendOk } from '../../shared/http/response.js';
import { orderCodeSchema } from '../orders/orders.schemas.js';
import { listOrders, listQuerySchema, orderDetail } from './orders-admin.queries.js';
import { approvePayment, markRefunded, retryRecharge } from './order-actions.service.js';

export const ordersAdminRouter = Router();
const code = (p: unknown) => orderCodeSchema.parse((p as { code?: string }).code);

ordersAdminRouter.get('/', requirePermission('orders.view'), async (req, res) => {
  sendOk(res, await listOrders(listQuerySchema.parse(req.query)));
});

ordersAdminRouter.get('/:code', requirePermission('orders.view'), async (req, res) => {
  sendOk(res, await orderDetail(code(req.params)));
});

ordersAdminRouter.post('/:code/approve', requirePermission('orders.manage'), async (req, res) => {
  await approvePayment(code(req.params), currentAdmin(res).id);
  sendOk(res, { ok: true });
});

ordersAdminRouter.post('/:code/refunded', requirePermission('orders.manage'), async (req, res) => {
  const { note } = z.object({ note: z.string().trim().max(200).optional() }).parse(req.body ?? {});
  await markRefunded(code(req.params), currentAdmin(res).id, note);
  sendOk(res, { ok: true });
});

ordersAdminRouter.post('/:code/retry', requirePermission('orders.manage'), async (req, res) => {
  sendOk(res, { retried: await retryRecharge(code(req.params), currentAdmin(res).id) });
});
