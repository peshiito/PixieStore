import { Router, type Response } from 'express';
import { z } from 'zod';
import type { Prisma } from '../../generated/prisma/client.js';
import { currentAdmin, requirePermission } from '../../middlewares/admin-auth.js';
import { sendOk } from '../../shared/http/response.js';
import { audit } from '../admin/admin-audit.js';
import { kickJadhFulfillment } from '../fulfillment/jadh-fulfillment.js';
import { setManualMaintenance } from '../maintenance/maintenance.js';
import { feesSchema, fulfillmentSchema, stockSchema, watchSchema } from './settings.schemas.js';
import { refreshStock } from '../providers/stock-state.js';
import { readSetting, writeSetting } from './settings.store.js';

/** /api/admin/settings: cómo funciona la tienda. Solo con el permiso store.manage. */
export const settingsAdminRouter = Router();
settingsAdminRouter.use(requirePermission('store.manage'));

export async function allSettings() {
  const [fulfillment, maintenance, usdRate, fees, watch, stock] = await Promise.all([
    readSetting('fulfillment'),
    readSetting('maintenance'),
    readSetting('usd_rate'),
    readSetting('fees'),
    readSetting('watch'),
    readSetting('stock'),
  ]);
  return { fulfillment, maintenance, usdRate, fees, watch, stock };
}

settingsAdminRouter.get('/', async (_req, res) => sendOk(res, await allSettings()));

const done = async (res: Response, action: string, detail: unknown) => {
  await audit(currentAdmin(res).id, action, undefined, detail as Prisma.InputJsonValue);
  sendOk(res, await allSettings());
};

settingsAdminRouter.patch('/fulfillment', async (req, res) => {
  const next = await writeSetting('fulfillment', fulfillmentSchema.strict().parse(req.body));
  // Al volver a automático, los pedidos que esperaban salen sin esperar al próximo ciclo.
  if (next.mode === 'AUTO') void kickJadhFulfillment().catch(() => undefined);
  await refreshStock(); // con cargas a mano el saldo deja de limitar la venta (y al revés)
  await done(res, 'settings.fulfillment', next);
});

const maintenanceBody = z
  .object({ enabled: z.boolean(), message: z.string().trim().max(160).nullable().default(null) })
  .strict();
settingsAdminRouter.patch('/maintenance', async (req, res) => {
  const { enabled, message } = maintenanceBody.parse(req.body);
  await setManualMaintenance(enabled, message || null);
  await done(res, 'settings.maintenance', { enabled, message });
});

const usdBody = z
  .object({
    mode: z.enum(['auto', 'manual']),
    manual: z.number().positive().max(1_000_000).nullable().optional(),
  })
  .strict()
  .refine((b) => b.mode === 'auto' || (b.manual ?? null) !== null, {
    message: 'Con el dólar manual hay que cargar el valor',
  });
settingsAdminRouter.patch('/usd-rate', async (req, res) => {
  const body = usdBody.parse(req.body);
  const current = await readSetting('usd_rate');
  const next = { ...current, mode: body.mode, manual: body.manual ?? current.manual };
  await writeSetting('usd_rate', next);
  await done(res, 'settings.usd_rate', { mode: next.mode, manual: next.manual });
});

settingsAdminRouter.patch('/fees', async (req, res) => {
  const next = await writeSetting('fees', feesSchema.strict().parse(req.body));
  await done(res, 'settings.fees', next);
});

settingsAdminRouter.patch('/watch', async (req, res) => {
  const next = await writeSetting('watch', watchSchema.strict().parse(req.body));
  await done(res, 'settings.watch', next);
});

settingsAdminRouter.patch('/stock', async (req, res) => {
  const next = await writeSetting('stock', stockSchema.strict().parse(req.body));
  await refreshStock();
  await done(res, 'settings.stock', next);
});
