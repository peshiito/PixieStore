import { Router } from 'express';
import { z } from 'zod';
import { currentAdmin, requirePermission } from '../../../middlewares/admin-auth.js';
import { sendOk } from '../../../shared/http/response.js';
import { resellerIdParam } from '../../resellers/reseller-admin.schemas.js';
import { manualMovement, movementsOf } from '../../resellers/wallet/wallet-admin.service.js';
import { resellersSchema } from '../../settings/settings.schemas.js';
import { readSetting, writeSetting } from '../../settings/settings.store.js';
import { audit } from '../admin-audit.js';
import { mustExist } from './resellers-admin.service.js';

/** Saldo de los revendedores desde el panel y el ajuste de Pixie Revendedores. */
export const resellersWalletAdminRouter = Router();
const idOf = (p: Record<string, unknown>) => resellerIdParam.parse(p['id']);
const MAX = 10_000_000;

resellersWalletAdminRouter.get('/settings', requirePermission('store.manage'), async (_r, res) =>
  sendOk(res, await readSetting('resellers')),
);
resellersWalletAdminRouter.patch(
  '/settings',
  requirePermission('store.manage'),
  async (req, res) => {
    // Se puede mandar uno solo de los ajustes: el resto queda como estaba.
    const patch = z
      .object({ minTopupArs: resellersSchema.shape.minTopupArs.unwrap().optional() })
      .extend({ binancePay: z.string().trim().max(60).optional() })
      .strict()
      .parse(req.body);
    const next = await writeSetting('resellers', { ...(await readSetting('resellers')), ...patch });
    await audit(currentAdmin(res).id, 'settings.resellers', undefined, next);
    sendOk(res, next);
  },
);

resellersWalletAdminRouter.get(
  '/:id/movements',
  requirePermission('resellers.view'),
  async (req, res) => {
    const before = z.coerce.number().int().positive().optional().parse(req.query['before']);
    sendOk(res, await movementsOf(idOf(req.params), before));
  },
);

const body = z.object({
  kind: z.enum(['topup', 'adjust', 'withdraw']),
  amountArs: z
    .number()
    .int()
    .refine((n) => n !== 0 && Math.abs(n) <= MAX, 'Monto inválido'),
  reason: z.string().trim().min(3, 'Poné un motivo').max(200),
});
resellersWalletAdminRouter.post(
  '/:id/balance',
  requirePermission('resellers.balance'),
  async (req, res) => {
    const id = idOf(req.params);
    const input = body
      .refine((b) => b.kind === 'adjust' || b.amountArs > 0, 'El monto va en positivo')
      .parse(req.body);
    await mustExist(id);
    const admin = currentAdmin(res);
    const out = await manualMovement(id, input.kind, input.amountArs, input.reason, admin.id);
    await audit(admin.id, `reseller.${input.kind}`, `reseller:${id}`, {
      amountArs: input.amountArs,
      reason: input.reason,
    });
    sendOk(res, { balanceArs: out.balanceAfter });
  },
);
