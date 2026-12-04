import { Router } from 'express';
import { z } from 'zod';
import { currentAdmin, requirePermission } from '../../middlewares/admin-auth.js';
import { sendOk } from '../../shared/http/response.js';
import { orderCodeSchema } from '../orders/orders.schemas.js';
import { listOrders, listQuerySchema } from './orders-admin.queries.js';
import { orderDetail } from './order-detail.js';
import { approvePayment, markRefunded, retryRecharge } from './order-actions.service.js';
import { markManuallyDelivered } from './order-manual.service.js';
import { listPending } from './orders-pending.js';

export const ordersAdminRouter = Router();
const code = (p: unknown) => orderCodeSchema.parse((p as { code?: string }).code);

ordersAdminRouter.get('/', requirePermission('orders.view'), async (req, res) => {
  sendOk(res, await listOrders(listQuerySchema.parse(req.query)));
});

/** Sin entregar: pagados que no llegaron, con el motivo y qué hacer. */
ordersAdminRouter.get('/pending', requirePermission('orders.view'), async (_req, res) => {
  sendOk(res, await listPending());
});

ordersAdminRouter.get('/:code', requirePermission('orders.view'), async (req, res) => {
  sendOk(res, await orderDetail(code(req.params), currentAdmin(res).permissions));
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

/** "Ya lo cargué" (con las cargas automáticas apagadas o tras una falla). Costo opcional en pesos. */
ordersAdminRouter.post(
  '/:code/manual-done',
  requirePermission('orders.manage'),
  async (req, res) => {
    const body = z
      .object({ costArs: z.number().int().min(0).max(10_000_000).optional() })
      .parse(req.body ?? {});
    sendOk(res, {
      units: await markManuallyDelivered(code(req.params), currentAdmin(res).id, body.costArs),
    });
  },
);
