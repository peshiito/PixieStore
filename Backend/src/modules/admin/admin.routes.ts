import { Router } from 'express';
import { requireCsrfHeader, requireSession } from '../../middlewares/admin-auth.js';
import { createRateLimiter } from '../../middlewares/rate-limit.js';
import { authRouter } from '../auth/auth.routes.js';
import { ordersAdminRouter } from './orders-admin.routes.js';
import { packagesAdminRouter } from './packages-admin.routes.js';
import { reviewsAdminRouter } from './reviews-admin.routes.js';
import { revocationsAdminRouter } from './revocations-admin.routes.js';
import { summaryRouterHandler } from './summary.routes.js';
import { orderNotesRouter } from './order-notes.routes.js';
import { teamAdminRouter } from './team-admin.routes.js';
import { activityAdminRouter } from './activity/activity.routes.js';
import { settingsAdminRouter } from '../settings/settings-admin.routes.js';
import { financeAdminRouter } from '../finance/finance-admin.routes.js';
import { metricsAdminRouter } from '../finance/metrics-admin.routes.js';
import { providerAdminRouter } from '../providers/provider-admin.routes.js';
import { resellersAdminRouter } from './resellers/resellers-admin.routes.js';
import { resellersWalletAdminRouter } from './resellers/resellers-wallet-admin.routes.js';
import { resellersInsightsRouter } from './resellers/resellers-insights.routes.js';
import { resellersTopupsAdminRouter } from './resellers/resellers-topups-admin.routes.js';

/** /api/admin: todo exige sesión del panel y, lo que modifica, el header anti-CSRF. */
export const adminRouter = Router();
adminRouter.use(createRateLimiter(240));
adminRouter.use('/auth', authRouter);
adminRouter.use(requireSession, requireCsrfHeader);
adminRouter.get('/summary', summaryRouterHandler);
adminRouter.use('/orders', orderNotesRouter);
adminRouter.use('/orders', ordersAdminRouter);
adminRouter.use('/reviews', reviewsAdminRouter);
adminRouter.use('/revocations', revocationsAdminRouter);
adminRouter.use('/packages', packagesAdminRouter);
adminRouter.use('/team/activity', activityAdminRouter);
adminRouter.use('/team', teamAdminRouter);
adminRouter.use('/settings', settingsAdminRouter);
// Antes que /finance (que exige finance.view): las métricas aceptan también metrics.view.
adminRouter.use('/finance/metrics', metricsAdminRouter);
adminRouter.use('/finance', financeAdminRouter);
adminRouter.use('/provider', providerAdminRouter);
// Antes que /resellers/:id: /resellers/settings no es una cuenta.
adminRouter.use('/resellers/topups', resellersTopupsAdminRouter);
adminRouter.use('/resellers', resellersWalletAdminRouter);
adminRouter.use('/resellers', resellersInsightsRouter);
adminRouter.use('/resellers', resellersAdminRouter);
