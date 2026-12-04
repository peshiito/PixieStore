import { Router } from 'express';
import { requirePermission } from '../../middlewares/admin-auth.js';
import { sendOk } from '../../shared/http/response.js';
import { readSetting } from '../settings/settings.store.js';
import { jadhDownFor, jadhState } from './jadh-balance.js';

/** /api/admin/provider: saldo de JADH y si la API responde. */
export const providerAdminRouter = Router();
providerAdminRouter.use(requirePermission('provider.view'));

providerAdminRouter.get('/', async (_req, res) => {
  const { downMinutes } = await readSetting('watch');
  const s = jadhState;
  sendOk(res, {
    balance: s.balance,
    low: s.low,
    /** Cuántas recargas del paquete más barato alcanza a pagar el saldo. */
    coversCheapest: s.balance !== null && s.minCost ? Math.floor(s.balance / s.minCost) : null,
    checkedAt: s.checkedAt,
    api: {
      status: s.failingSince
        ? jadhDownFor(downMinutes)
          ? 'caida'
          : 'fallando'
        : s.lastOkAt
          ? 'ok'
          : 'sin_datos',
      lastOkAt: s.lastOkAt,
      failingSince: s.failingSince,
      lastError: s.lastError,
    },
  });
});
