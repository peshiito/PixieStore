import { describe, expect, it } from 'vitest';
import { cartCheckSchema } from '../src/modules/orders/orders.schemas.js';

describe('chequeo del carrito', () => {
  it('no acepta más de 10 de un mismo paquete (mismo tope que el pedido)', () => {
    expect(() => cartCheckSchema.parse({ items: [{ id: '110', qty: 11 }] })).toThrow();
    expect(cartCheckSchema.parse({ items: [{ id: '110', qty: 10 }] }).items[0]?.qty).toBe(10);
  });

  it('no acepta el mismo paquete dos veces', () => {
    const items = [
      { id: '110', qty: 1 },
      { id: '110', qty: 1 },
    ];
    expect(() => cartCheckSchema.parse({ items })).toThrow();
  });
});
