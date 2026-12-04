import { z } from 'zod';
import { JadhError } from './jadh.errors.js';
import { jadhRequest, type JadhHttpConfig } from './jadh.http.js';
import { jadhBalanceSchema, jadhOrderSchema, jadhProductsSchema } from './jadh.schemas.js';
import type { JadhClient } from './jadh.types.js';

// La orden puede venir sola o dentro de { order } (el formato exacto no está documentado).
const orderResponse = z.preprocess(
  (v) => (v && typeof v === 'object' && 'order' in v ? (v as { order: unknown }).order : v),
  jadhOrderSchema,
);

// Respuesta de /verify-name cuando el juego la tiene activa (para Free Fire JADH la tiene apagada:
// 503 verificacion_no_disponible). El nombre del campo del nick no está documentado: se prueban varios.
const verifyResponse = z
  .object({ ok: z.literal(true) })
  .loose()
  .transform((d) => {
    const v = d as Record<string, unknown>;
    const name = [v['name'], v['player_name'], v['nickname'], v['nick']].find(
      (x) => typeof x === 'string',
    );
    return { valid: true, name: (name as string | undefined) ?? null };
  });

/** Errores que significan "ese ID no existe o está mal" (y no "no se pudo preguntar"). */
const isInvalidPlayer = (e: JadhError) =>
  e.status === 404 ||
  (e.kind === 'invalid' && /id_invalido|no_encontrad|not_found|invalid/i.test(e.code));

/** Cliente real de JADH Store (https://jadh.co/api/v1). */
export function createHttpJadhClient(config: JadhHttpConfig): JadhClient {
  return {
    mode: 'live',
    getBalance: async () =>
      (await jadhRequest(config, 'GET', '/balance', jadhBalanceSchema)).data.user.balance,
    getProducts: async () =>
      (await jadhRequest(config, 'GET', '/products', jadhProductsSchema)).data.products,
    verifyName: async (productId, playerId) => {
      try {
        const body = { player_id: playerId, product_id: productId };
        return (await jadhRequest(config, 'POST', '/verify-name', verifyResponse, body)).data;
      } catch (err) {
        if (err instanceof JadhError && isInvalidPlayer(err)) return { valid: false, name: null };
        throw err; // p. ej. 503 verificacion_no_disponible: el que llama lo toma como "no disponible"
      }
    },
    recharge: async (input) => {
      const { status, data } = await jadhRequest(config, 'POST', '/recharge', orderResponse, {
        product_id: input.productId,
        package_id: input.packageId,
        player_id: input.playerId,
        external_order_id: input.externalOrderId,
      });
      return { httpStatus: status, order: data };
    },
    getOrder: async (orderId) =>
      (await jadhRequest(config, 'GET', `/orders/${encodeURIComponent(orderId)}`, orderResponse))
        .data,
  };
}
