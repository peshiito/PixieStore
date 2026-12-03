import { describe, expect, it } from 'vitest';
import { ORDER_CODE, generateOrderCode } from '../src/modules/orders/order-code.js';
import { createOrderSchema, orderCodeSchema } from '../src/modules/orders/orders.schemas.js';

describe('código de pedido', () => {
  it('tiene el formato AB790-803 y nunca usa I ni O', () => {
    for (let i = 0; i < 500; i++) {
      const code = generateOrderCode();
      expect(code).toMatch(ORDER_CODE);
      expect(code).not.toMatch(/[IO]/);
    }
  });

  it('acepta minúsculas y rechaza basura', () => {
    expect(orderCodeSchema.parse('ab790-803')).toBe('AB790-803');
    expect(() => orderCodeSchema.parse('AB790803')).toThrow();
    expect(() => orderCodeSchema.parse('../etc')).toThrow();
  });
});

describe('datos del pedido', () => {
  const ok = {
    name: 'Ana',
    phone: '11 2345-6789',
    playerId: '123456789',
    items: [{ id: '110', qty: 1 }],
  };

  it('limpia el teléfono y acepta un pedido válido', () => {
    expect(createOrderSchema.parse(ok).phone).toBe('1123456789');
  });

  it('rechaza ID de jugador con letras, carrito vacío y cantidades raras', () => {
    expect(() => createOrderSchema.parse({ ...ok, playerId: '12ab' })).toThrow();
    expect(() => createOrderSchema.parse({ ...ok, items: [] })).toThrow();
    expect(() => createOrderSchema.parse({ ...ok, items: [{ id: '110', qty: 0 }] })).toThrow();
    expect(() => createOrderSchema.parse({ ...ok, items: [{ id: '110', qty: 99 }] })).toThrow();
  });
});
