import { Router } from 'express';
import { z } from 'zod';
import { requirePermission } from '../../middlewares/admin-auth.js';
import { sendOk } from '../../shared/http/response.js';
import { financePackages } from './finance-packages.js';
import { reportWorkbook } from './excel.service.js';
import { rangeSchema } from './report-range.js';
import { financeReport } from './report.service.js';

/** /api/admin/finance: costos, ganancias y métricas. Solo con finance.view. */
export const financeAdminRouter = Router();
financeAdminRouter.use(requirePermission('finance.view'));

financeAdminRouter.get('/packages', async (req, res) => {
  const margin = z.coerce.number().min(0).max(90).optional().parse(req.query['margin']);
  sendOk(res, await financePackages(margin));
});

/** Métricas y ganancias del período (?from=2026-12-01&to=2026-12-31; por defecto, el mes actual). */
financeAdminRouter.get('/report', async (req, res) => {
  sendOk(res, await financeReport(rangeSchema.parse(req.query)));
});

/** "Descargar Excel": se arma en el momento, no queda guardado y no se cachea. */
financeAdminRouter.get('/excel', async (req, res) => {
  const range = rangeSchema.parse(req.query);
  const file = await reportWorkbook(await financeReport(range));
  res.set({
    'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'Content-Disposition': `attachment; filename="pixie-eze-${range.from}_${range.to}.xlsx"`,
    'Cache-Control': 'no-store',
  });
  res.send(file);
});
