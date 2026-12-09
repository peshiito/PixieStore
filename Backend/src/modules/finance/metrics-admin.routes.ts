import { Router } from 'express';
import { z } from 'zod';
import { currentAdmin } from '../../middlewares/admin-auth.js';
import { AppError } from '../../shared/errors/app-error.js';
import { sendOk } from '../../shared/http/response.js';
import { financeMetrics } from './metrics.service.js';
import { rangeSchema } from './report-range.js';

/**
 * /api/admin/finance/metrics: gráficos del período contra el anterior. Con finance.view sale todo;
 * con metrics.view (ayudantes autorizados) solo ventas y pedidos, sin ganancia ni costos.
 */
export const metricsAdminRouter = Router();

metricsAdminRouter.get('/', async (req, res) => {
  const perms = currentAdmin(res).permissions;
  const full = perms.includes('finance.view');
  if (!full && !perms.includes('metrics.view')) {
    throw new AppError(403, 'FORBIDDEN', 'No tenés permiso para esto');
  }
  const channel = z
    .enum(['STORE', 'RESELLER'])
    .optional()
    .parse(req.query['channel'] || undefined);
  sendOk(res, await financeMetrics(rangeSchema.parse(req.query), full, channel));
});
