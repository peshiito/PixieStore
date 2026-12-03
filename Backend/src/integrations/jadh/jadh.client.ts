import { z } from 'zod';
import { JadhError } from './jadh.errors.js';
import { jadhRequest, type JadhHttpConfig } from './jadh.http.js';
import { jadhBalanceSchema, jadhOrderSchema, jadhProductsSchema } from './jadh.schemas.js';
import type { JadhClient } from './jadh.types.js';

// La orden puede venir sola o dentro de { order } (falta confirmarlo con JADH).
const orderResponse = z.preprocess(
  (v) => (v && typeof v === 'object' && 'order' in v ? (v as { order: unknown }).order : v),
  jadhOrderSchema,
);

/** Endpoints que la documentación que tenemos no detalla todavía. */
const notDocumented = (what: string) => () =>
  Promise.reject(
    new JadhError('invalid', 0, 'NOT_DOCUMENTED', `Falta la documentación de ${what}`),
  );

/** Cliente real de JADH Store (https://jadh.co/api/v1). */
export function createHttpJadhClient(config: JadhHttpConfig): JadhClient {
  return {
    mode: 'live',
    getBalance: async () =>
      (await jadhRequest(config, 'GET', '/balance', jadhBalanceSchema)).data.user.balance,
    getProducts: async () =>
      (await jadhRequest(config, 'GET', '/products', jadhProductsSchema)).data.products,
    verifyName: notDocumented('POST /verify-name'),
    recharge: async (input) => {
      const { status, data } = await jadhRequest(config, 'POST', '/recharge', orderResponse, {
        product_id: input.productId,
        package_id: input.packageId,
        player_id: input.playerId,
        external_order_id: input.externalOrderId,
      });
      return { httpStatus: status, order: data };
    },
    getOrder: notDocumented('la consulta de una orden'),
  };
}
