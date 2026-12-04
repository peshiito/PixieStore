import { JadhError } from './jadh.errors.js';
import type { JadhOrder, JadhProduct } from './jadh.schemas.js';
import type { JadhClient } from './jadh.types.js';
import { MOCK_PRODUCTS, mockScenario } from './jadh.mock-data.js';

/**
 * JADH simulado: nunca toca la API real ni gasta saldo. El final del ID de jugador elige el
 * escenario (ver jadh.mock-data.ts) para probar cada caso: entrega al toque, demora, revisión,
 * falla con reembolso, ID inválido y sin saldo.
 */
/** Solo para pruebas locales (POST /api/dev/jadh-balance): cambia el saldo del JADH simulado. */
export const mockJadhControls = { setBalance: (_n: number): void => undefined };

export function createMockJadhClient(startBalance = 100): JadhClient {
  let balance = startBalance;
  mockJadhControls.setBalance = (n) => {
    balance = n;
  };
  let seq = 0;
  const orders = new Map<string, JadhOrder & { checks: number; final: JadhOrder['status'] }>();
  const byExternal = new Map<string, string>();

  return {
    mode: 'mock',
    getBalance: () => Promise.resolve(balance),
    getProducts: () => Promise.resolve(structuredClone(MOCK_PRODUCTS) as JadhProduct[]),
    verifyName: (_productId, playerId) => {
      const s = mockScenario(playerId);
      if (s === 'unverifiable') {
        return Promise.reject(
          new JadhError('server', 503, 'verificacion_no_disponible', 'Verificación apagada'),
        );
      }
      return Promise.resolve(
        s === 'invalid'
          ? { valid: false, name: null }
          : { valid: true, name: `Jugador${playerId.slice(-4)}` },
      );
    },
    recharge: async (input) => {
      const known = byExternal.get(input.externalOrderId);
      if (known) return { httpStatus: 200, order: orders.get(known) as JadhOrder }; // idempotencia
      const scenario = mockScenario(input.playerId);
      if (scenario === 'invalid')
        throw new JadhError('invalid', 422, 'INVALID_PLAYER_ID', 'ID inválido');
      const price =
        MOCK_PRODUCTS.flatMap((p) => p.packages).find((k) => k.package_id === input.packageId)
          ?.price ?? 1;
      if (scenario === 'no_balance' || balance < price) {
        throw new JadhError(
          'insufficient_balance',
          402,
          'INSUFFICIENT_BALANCE',
          'Saldo insuficiente',
        );
      }
      balance -= price;
      const id = `MOCK-${++seq}`;
      const final =
        scenario === 'fail' ? 'fallida' : scenario === 'review' ? 'en_revision' : 'completada';
      const instant = scenario === 'ok';
      const order = {
        order_id: id,
        external_order_id: input.externalOrderId,
        status: instant ? final : 'procesando',
        checks: 0,
        final,
      } as const;
      orders.set(id, { ...order });
      byExternal.set(input.externalOrderId, id);
      if (final === 'fallida' && instant) balance += price;
      return { httpStatus: instant ? 200 : 202, order: { ...order } };
    },
    getOrder: async (orderId) => {
      const o = orders.get(orderId);
      if (!o) throw new JadhError('not_found', 404, 'NOT_FOUND', 'Orden inexistente');
      o.checks += 1;
      if (o.status === 'procesando' && o.checks >= 2) o.status = o.final;
      else if (o.status === 'en_revision' && o.checks >= 4) o.status = 'completada';
      if (o.status === 'fallida') o.refunded = true;
      return { ...o };
    },
  };
}
