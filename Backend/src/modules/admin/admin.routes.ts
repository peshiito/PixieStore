import { Router } from 'express';
import { requireCsrfHeader, requireSession } from '../../middlewares/admin-auth.js';
import { createRateLimiter } from '../../middlewares/rate-limit.js';
import { authRouter } from '../auth/auth.routes.js';
import { ordersAdminRouter } from './orders-admin.routes.js';
import { packagesAdminRouter } from './packages-admin.routes.js';
import { reviewsAdminRouter } from './reviews-admin.routes.js';
import { revocationsAdminRouter } from './revocations-admin.routes.js';
import { summaryRouterHandler } from './summary.routes.js';
import { teamAdminRouter } from './team-admin.routes.js';
import { settingsAdminRouter } from '../settings/settings-admin.routes.js';
import { financeAdminRouter } from '../finance/finance-admin.routes.js';
import { providerAdminRouter } from '../providers/provider-admin.routes.js';

/** /api/admin: todo exige sesión del panel y, lo que modifica, el header anti-CSRF. */
export const adminRouter = Router();
adminRouter.use(createRateLimiter(240));
adminRouter.use('/auth', authRouter);
adminRouter.use(requireSession, requireCsrfHeader);
adminRouter.get('/summary', summaryRouterHandler);
adminRouter.use('/orders', ordersAdminRouter);
adminRouter.use('/reviews', reviewsAdminRouter);
adminRouter.use('/revocations', revocationsAdminRouter);
adminRouter.use('/packages', packagesAdminRouter);
adminRouter.use('/team', teamAdminRouter);
adminRouter.use('/settings', settingsAdminRouter);
adminRouter.use('/finance', financeAdminRouter);
adminRouter.use('/provider', providerAdminRouter);
