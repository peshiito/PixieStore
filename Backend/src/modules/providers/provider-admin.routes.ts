import { Router } from 'express';
import { requirePermission } from '../../middlewares/admin-auth.js';
import { sendOk } from '../../shared/http/response.js';
import { readSetting } from '../settings/settings.store.js';
import { jadhDownFor, jadhState } from './jadh-balance.js';
import { refreshStock } from './stock-state.js';

/** /api/admin/provider: saldo de JADH y si la API responde. */
export const providerAdminRouter = Router();
providerAdminRouter.use(requirePermission('provider.view'));

providerAdminRouter.get('/', async (_req, res) => {
  const { downMinutes } = await readSetting('watch');
  const s = jadhState;
  const stock = await refreshStock();
  sendOk(res, {
    balance: s.balance,
    low: s.low,
    /** Cuántas recargas del paquete más barato alcanza a pagar el saldo. */
    coversCheapest: s.balance !== null && s.minCost ? Math.floor(s.balance / s.minCost) : null,
    checkedAt: s.checkedAt,
    /** Saldo reservado por pedidos pagos que todavía no salieron, y lo que queda libre. */
    reserved: stock.reserved,
    free: stock.free,
    /** Paquete más vendido (30 días) y cuántas recargas de ese paga el saldo libre. */
    top: stock.top,
    lowStock: stock.low,
    limitedByBalance: stock.limited,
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
