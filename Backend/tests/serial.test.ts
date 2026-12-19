import { describe, expect, it } from 'vitest';
import { createSerial } from '../src/lib/serial.js';
import { jadhState, spendJadhBalance } from '../src/modules/providers/jadh-balance.js';

describe('de a uno', () => {
  it('no superpone las tareas y sigue aunque una falle', async () => {
    const serial = createSerial();
    let stock = 2;
    // Mira el stock, espera y recién ahí descuenta: sin la fila, las 5 verían stock.
    const buy = () =>
      serial(async () => {
        if (stock === 0) throw new Error('sin stock');
        const seen = stock;
        await new Promise((ok) => setTimeout(ok, 1));
        stock = seen - 1;
      });
    const out = await Promise.allSettled(Array.from({ length: 5 }, buy));
    expect(out.map((r) => r.status).filter((s) => s === 'fulfilled')).toHaveLength(2);
    expect(stock).toBe(0);
  });
});

describe('saldo conocido de JADH', () => {
  it('baja al mandar una recarga, nunca de cero, y sin saldo leído no inventa', () => {
    jadhState.balance = 1.5;
    spendJadhBalance(1);
    expect(jadhState.balance).toBe(0.5);
    spendJadhBalance(1);
    expect(jadhState.balance).toBe(0);
    jadhState.balance = null;
    spendJadhBalance(1);
    expect(jadhState.balance).toBeNull();
  });
});
