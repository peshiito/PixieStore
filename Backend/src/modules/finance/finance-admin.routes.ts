import { Router } from 'express';
import { z } from 'zod';
import { requirePermission } from '../../middlewares/admin-auth.js';
import { sendOk } from '../../shared/http/response.js';
import { financePackages } from './finance-packages.js';

/** /api/admin/finance: costos, ganancias y métricas. Solo con finance.view. */
export const financeAdminRouter = Router();
financeAdminRouter.use(requirePermission('finance.view'));

financeAdminRouter.get('/packages', async (req, res) => {
  const margin = z.coerce.number().min(0).max(90).optional().parse(req.query['margin']);
  sendOk(res, await financePackages(margin));
});
