import { Router } from 'express';
import { requireCsrfHeader } from '../../middlewares/admin-auth.js';
import { createRateLimiter } from '../../middlewares/rate-limit.js';
import { resellerAuthRouter } from './accounts/reseller-auth.routes.js';
import { requirePasswordChanged, requireReseller } from './accounts/reseller.middleware.js';
import { walletRouter } from './wallet/wallet.routes.js';
import { resellerOrdersRouter } from './orders/reseller-orders.routes.js';
import { resellerTopupsRouter } from './topups/topup.routes.js';

/**
 * Pixie Revendedores (/api/resellers). Cookie propia (pe_rev) y el mismo anti-CSRF que el panel.
 * Lo que mueve saldo exige la contraseña ya cambiada (`requirePasswordChanged`).
 */
export const resellersRouter = Router();
resellersRouter.use(createRateLimiter(240), requireCsrfHeader);
resellersRouter.use(resellerAuthRouter);

// Desde acá: sesión + contraseña ya cambiada.
resellersRouter.use(requireReseller, requirePasswordChanged);
resellersRouter.use(walletRouter);
resellersRouter.use(resellerOrdersRouter);
resellersRouter.use(resellerTopupsRouter);
