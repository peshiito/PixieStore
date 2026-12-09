import { Router } from 'express';
import { prisma } from '../../../lib/prisma.js';
import { currentAdmin, requirePermission } from '../../../middlewares/admin-auth.js';
import { sendOk } from '../../../shared/http/response.js';
import {
  createResellerSchema,
  resellerIdParam,
  updateResellerSchema,
} from '../../resellers/reseller-admin.schemas.js';
import { audit } from '../admin-audit.js';
import * as svc from './resellers-admin.service.js';
import { resellerStats, toResellerAdminView } from './resellers-admin.view.js';

/** /api/admin/resellers: cuentas de Pixie Revendedores (las crea solo el panel). */
export const resellersAdminRouter = Router();
const view = requirePermission('resellers.view');
const manage = requirePermission('resellers.manage');
const idOf = (p: Record<string, unknown>) => resellerIdParam.parse(p['id']);

resellersAdminRouter.get('/', view, async (_req, res) => {
  const rows = await prisma.reseller.findMany({ orderBy: [{ active: 'desc' }, { name: 'asc' }] });
  const stats = await resellerStats();
  sendOk(res, {
    resellers: rows.map((r) => ({ ...toResellerAdminView(r), ...stats(r.id) })),
  });
});

resellersAdminRouter.get('/:id', view, async (req, res) => {
  const r = await svc.mustExist(idOf(req.params));
  sendOk(res, { reseller: { ...toResellerAdminView(r), ...(await resellerStats())(r.id) } });
});

resellersAdminRouter.post('/', manage, async (req, res) => {
  const input = createResellerSchema.parse(req.body);
  const admin = currentAdmin(res);
  const out = await svc.createReseller(input, admin.id);
  await audit(admin.id, 'reseller.create', input.username);
  // La contraseña temporal sale UNA vez: Ezequiel se la pasa por WhatsApp.
  sendOk(res, out, 201);
});

resellersAdminRouter.patch('/:id', manage, async (req, res) => {
  const id = idOf(req.params);
  const data = updateResellerSchema.parse(req.body);
  await svc.updateReseller(id, data);
  await audit(currentAdmin(res).id, 'reseller.update', `reseller:${id}`, Object.keys(data));
  sendOk(res, { ok: true });
});

for (const [path, active] of [
  ['pause', false],
  ['resume', true],
] as const) {
  resellersAdminRouter.post(`/:id/${path}`, manage, async (req, res) => {
    const id = idOf(req.params);
    await svc.setResellerActive(id, active);
    await audit(currentAdmin(res).id, `reseller.${path}`, `reseller:${id}`);
    sendOk(res, { ok: true });
  });
}

resellersAdminRouter.post('/:id/password', manage, async (req, res) => {
  const id = idOf(req.params);
  const out = await svc.resetResellerPassword(id);
  await audit(currentAdmin(res).id, 'reseller.password', `reseller:${id}`);
  sendOk(res, out);
});
