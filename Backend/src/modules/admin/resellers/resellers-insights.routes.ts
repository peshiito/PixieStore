import { Router } from 'express';
import { currentAdmin, requirePermission } from '../../../middlewares/admin-auth.js';
import { sendOk } from '../../../shared/http/response.js';
import { rangeSchema } from '../../finance/report-range.js';
import { resellerCoverage } from '../../resellers/insights/coverage.js';
import { resellerAbuse, resellerRanking } from '../../resellers/insights/insights.queries.js';

/** Ranking, avisos de abuso y cobertura (resellers.view). Ganancia SOLO con finance.view. */
export const resellersInsightsRouter = Router();
resellersInsightsRouter.use('/insights', requirePermission('resellers.view'));

resellersInsightsRouter.get('/insights/ranking', async (req, res) => {
  const range = rangeSchema.parse(req.query);
  const out = await resellerRanking(range);
  if (currentAdmin(res).permissions.includes('finance.view')) {
    sendOk(res, { range: { from: range.from, to: range.to }, ...out });
    return;
  }
  sendOk(res, {
    range: { from: range.from, to: range.to },
    resellers: out.resellers.map(({ profit: _p, ...r }) => r),
    packages: out.packages.map(({ profit: _p, ...k }) => k),
  });
});

resellersInsightsRouter.get('/insights/abuse', async (_req, res) => {
  sendOk(res, { flags: await resellerAbuse() });
});

resellersInsightsRouter.get('/insights/coverage', async (_req, res) => {
  sendOk(res, await resellerCoverage(currentAdmin(res).permissions.includes('provider.view')));
});
