import { describe, expect, it } from 'vitest';
import {
  cartCovered,
  freeBalance,
  lowStock,
  packageStock,
} from '../src/modules/finance/stock.calc.js';

describe('stock según el saldo de JADH', () => {
  it('saldo libre = saldo − lo reservado por pedidos pagos sin mandar (nunca negativo)', () => {
    expect(freeBalance(10, 2.5)).toBe(7.5);
    expect(freeBalance(1, 5)).toBe(0);
    expect(freeBalance(null, 0)).toBeNull();
  });

  it('stock de cada paquete con el saldo libre (sin errores de coma)', () => {
    expect(packageStock(7.5, 2.5)).toBe(3);
    expect(packageStock(1, 0.1)).toBe(10);
    expect(packageStock(2, 2.5)).toBe(0);
  });

  it('sin saldo leído o sin costo guardado: no se sabe, y NO se bloquea', () => {
    expect(packageStock(null, 1)).toBeNull();
    expect(packageStock(5, null)).toBeNull();
    expect(cartCovered(null, [{ costUsd: 100, qty: 9 }])).toBe(true);
  });

  it('el carrito entero tiene que entrar en el saldo libre', () => {
    const cart = [
      { costUsd: 2.5, qty: 2 },
      { costUsd: 0.5, qty: 1 },
    ];
    expect(cartCovered(5.5, cart)).toBe(true);
    expect(cartCovered(5.49, cart)).toBe(false);
    expect(cartCovered(0, [{ costUsd: null, qty: 3 }])).toBe(true);
  });

  it('aviso de stock bajo con el umbral (0 = apagado)', () => {
    expect(lowStock(4, 10)).toBe(true);
    expect(lowStock(10, 10)).toBe(false);
    expect(lowStock(0, 0)).toBe(false);
    expect(lowStock(null, 10)).toBe(false);
  });
});
