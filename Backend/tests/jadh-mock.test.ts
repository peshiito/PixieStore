import { describe, expect, it } from 'vitest';
import { createMockJadhClient } from '../src/integrations/jadh/jadh.mock.js';
import { availabilityFromCatalog } from '../src/modules/providers/jadh-catalog.js';
import { MOCK_PRODUCTS } from '../src/integrations/jadh/jadh.mock-data.js';

const input = (playerId: string, ext = `X-${playerId}`) => ({
  productId: 63,
  packageId: 314,
  playerId,
  externalOrderId: ext,
});

describe('JADH simulado', () => {
  it('repetir el mismo external_order_id no cobra dos veces', async () => {
    const jadh = createMockJadhClient(10);
    const a = await jadh.recharge(input('123456789', 'AB-1'));
    const b = await jadh.recharge(input('123456789', 'AB-1'));
    expect(b.order.order_id).toBe(a.order.order_id);
    expect(await jadh.getBalance()).toBe(9.5);
  });

  it('una orden lenta responde 202 y después se completa', async () => {
    const jadh = createMockJadhClient();
    const { httpStatus, order } = await jadh.recharge(input('123456202'));
    expect(httpStatus).toBe(202);
    await jadh.getOrder(order.order_id);
    expect((await jadh.getOrder(order.order_id)).status).toBe('completada');
  });

  it('una que falla termina en fallida con reembolso', async () => {
    const jadh = createMockJadhClient();
    const { order } = await jadh.recharge(input('123456666'));
    await jadh.getOrder(order.order_id);
    expect(await jadh.getOrder(order.order_id)).toMatchObject({
      status: 'fallida',
      refunded: true,
    });
  });

  it('sin saldo tira 402 e ID inválido no se verifica', async () => {
    await expect(createMockJadhClient(0).recharge(input('123456789'))).rejects.toMatchObject({
      kind: 'insufficient_balance',
    });
    expect(await createMockJadhClient().verifyName(63, '123456000')).toEqual({
      valid: false,
      name: null,
    });
  });
});

describe('disponibilidad según el catálogo de JADH', () => {
  it('solo es disponible si existe, es por ID y no está pausado', () => {
    const products = structuredClone(MOCK_PRODUCTS);
    const pausado = products[0]?.packages[1];
    if (pausado) pausado.available = false;
    const result = availabilityFromCatalog(
      [
        { id: '110', jadhProductId: 63, jadhPackageId: 314 },
        { id: '341', jadhProductId: 63, jadhPackageId: 315 },
        { id: '999', jadhProductId: 63, jadhPackageId: 1 },
        { id: 'x', jadhProductId: null, jadhPackageId: null },
      ],
      products,
    );
    expect(Object.fromEntries(result)).toEqual({
      '110': true,
      '341': false,
      '999': false,
      x: false,
    });
  });
});
