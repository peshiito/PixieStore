import { Router } from 'express';
import { z } from 'zod';
import { currentAdmin, requirePermission } from '../../../middlewares/admin-auth.js';
import { sendOk } from '../../../shared/http/response.js';
import {
  creditTopupManually,
  listTopups,
  rejectTopup,
} from '../../resellers/topups/topup-admin.service.js';
import { audit } from '../admin-audit.js';

/** /api/admin/resellers/topups: cargas de saldo por Binance (resellers.balance). */
export const resellersTopupsAdminRouter = Router();
resellersTopupsAdminRouter.use(requirePermission('resellers.balance'));

const GROUPS = {
  review: ['REVIEW', 'NOT_FOUND'],
  pending: ['PENDING'],
  credited: ['CREDITED'],
  rejected: ['REJECTED'],
} as const;

resellersTopupsAdminRouter.get('/', async (req, res) => {
  const q = z
    .object({
      status: z.enum(['review', 'pending', 'credited', 'rejected']).default('review'),
      before: z.coerce.number().int().positive().optional(),
    })
    .parse(req.query);
  sendOk(res, await listTopups([...GROUPS[q.status]], q.before));
});

const idOf = (p: Record<string, unknown>) => z.coerce.number().int().positive().parse(p['id']);
const creditBody = z.object({ amountArs: z.number().int().positive().max(10_000_000) }).strict();
const rejectBody = z
  .object({ reason: z.string().trim().min(3, 'Poné un motivo').max(200) })
  .strict();

resellersTopupsAdminRouter.post('/:id/credit', async (req, res) => {
  const id = idOf(req.params);
  const { amountArs } = creditBody.parse(req.body);
  const admin = currentAdmin(res);
  const resellerId = await creditTopupManually(id, amountArs, admin.id);
  await audit(admin.id, 'reseller.binance_credit', `reseller:${resellerId}`, {
    amountArs,
    topupId: id,
  });
  sendOk(res, { ok: true });
});

resellersTopupsAdminRouter.post('/:id/reject', async (req, res) => {
  const id = idOf(req.params);
  const { reason } = rejectBody.parse(req.body);
  const admin = currentAdmin(res);
  const resellerId = await rejectTopup(id, reason, admin.id);
  await audit(admin.id, 'reseller.binance_reject', `reseller:${resellerId}`, {
    reason,
    topupId: id,
  });
  sendOk(res, { ok: true });
});
