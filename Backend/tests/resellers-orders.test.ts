import { describe, expect, it } from 'vitest';
import { checkPlayer, resellerPrice } from '../src/modules/resellers/orders/reseller-buy.rules.js';
import { resellerOrderNote } from '../src/modules/resellers/orders/reseller-order.view.js';

const pkg = { id: '110', active: true, jadhAvailable: true, resellerPriceArs: 1000 };
type NoteArg = Parameters<typeof resellerOrderNote>[0];
const order = (
  status: string,
  units: { status: string; lastError: string | null }[],
  refunded = false,
) => ({ status, units, refundedAt: refunded ? new Date() : null, lines: [] }) as unknown as NoteArg;

describe('compra del revendedor', () => {
  it('usa el precio de revendedor y no vende lo que no tiene precio, está pausado o sin stock', () => {
    expect(resellerPrice(pkg)).toBe(1000);
    expect(() => resellerPrice({ ...pkg, resellerPriceArs: null })).toThrow(/no está disponible/);
    expect(() => resellerPrice({ ...pkg, active: false })).toThrow();
    expect(() => resellerPrice({ ...pkg, jadhAvailable: false })).toThrow();
    expect(() => resellerPrice(null)).toThrow();
  });

  it('un ID inválido no se cobra nunca; uno sin verificar exige "Revisé el ID"', () => {
    expect(() => checkPlayer({ status: 'invalid' }, true)).toThrow(/ID/);
    expect(() => checkPlayer({ status: 'unverifiable' }, false)).toThrow(/revisaste/);
    expect(checkPlayer({ status: 'unverifiable' }, true)).toBeNull();
    expect(checkPlayer({ status: 'unavailable' }, true)).toBeNull();
    expect(checkPlayer({ status: 'valid', name: 'Nick' }, false)).toBe('Nick');
  });
});

describe('motivo que ve el revendedor', () => {
  it('explica el ID inexistente y la devolución del saldo', () => {
    const failed = order('FALLIDO', [{ status: 'FAILED', lastError: 'ID_INVALIDO' }], true);
    expect(resellerOrderNote(failed)).toMatch(/no existe.*devolvimos el saldo/);
  });

  it('avisa si se cargó una parte y que la devolución está en camino', () => {
    const units = [
      { status: 'COMPLETED', lastError: null },
      { status: 'FAILED', lastError: 'FALLIDA' },
    ];
    expect(resellerOrderNote(order('FALLIDO', units))).toMatch(/una parte.*unos minutos/);
  });

  it('entregado no lleva nota y demorado pide no repetir la compra', () => {
    expect(resellerOrderNote(order('ENTREGADO', []))).toBeNull();
    expect(resellerOrderNote(order('DEMORADO', []))).toMatch(/no la repitas/);
  });
});
