import { describe, expect, it } from 'vitest';
import { abuseFlags } from '../src/modules/resellers/insights/abuse.calc.js';
import { rankResellers } from '../src/modules/resellers/insights/ranking.calc.js';
import { orderProfit } from '../src/modules/finance/profit.calc.js';
import { channelTotals } from '../src/modules/finance/report-channels.js';
import { whyPending } from '../src/modules/fulfillment/why-pending.js';

const done = (refundedAt: Date | null = null, status = 'COMPLETED') => ({
  ...{ status, costUsd: 0.5, usdRate: 1400, manualCostArs: null, refundedAt },
});
const order = (resellerId: number, units: ReturnType<typeof done>[], total = 2000) => ({
  ...{ resellerId, totalArs: total, feeArs: 0, refundedAt: null, units },
  paidAt: new Date('2026-12-08T12:00:00Z'),
  lines: [{ packageId: '110', quantity: units.length }],
});

describe('ganancia de un pedido de revendedor', () => {
  it('lo devuelto no cuenta como venta, aunque sea solo una parte', () => {
    const p = orderProfit(order(1, [done(), done(new Date(), 'FAILED')]));
    expect(p).toMatchObject({ revenue: 1000, cost: 700, profit: 300 });
  });
});

describe('ranking de revendedores', () => {
  it('ordena por lo vendido y cuenta unidades realmente cargadas', () => {
    const out = rankResellers(
      [
        order(1, [done()], 1000),
        order(2, [done(), done()]),
        order(2, [done(new Date(), 'FAILED')], 1000),
      ],
      new Map([
        [1, 'Ana'],
        [2, 'Beto'],
      ]),
    );
    expect(out.resellers.map((r) => [r.name, r.units, r.revenue, r.orders])).toEqual([
      ['Beto', 2, 2000, 2],
      ['Ana', 1, 1000, 1],
    ]);
    expect(out.packages[0]).toMatchObject({ id: '110', units: 3 });
  });

  it('separa tienda y revendedores en Finanzas', () => {
    const t = channelTotals([
      { ...order(1, [done()], 1000), channel: 'RESELLER' },
      { ...order(1, [done()], 1200), channel: 'STORE', feeArs: 42 },
    ]);
    expect(t.RESELLER.revenue).toBe(1000);
    expect(t.STORE).toMatchObject({ revenue: 1200, fee: 42, profit: 1200 - 42 - 700 });
  });
});

describe('avisos de abuso', () => {
  const rows = (id: string, n: number, invalidId = false) =>
    Array.from({ length: n }, () => ({ resellerId: 7, playerId: id, invalidId }));
  it('avisa cuando casi todo va a un mismo ID (con el ID enmascarado)', () => {
    const flags = abuseFlags([...rows('123456789', 9), ...rows('999888777', 3)], new Set());
    expect(flags[0]?.text).toMatch(/75% .*123•••789 \(9 de 12\)/);
  });
  it('no avisa con pocas compras; sí por IDs de la tienda y por IDs inexistentes', () => {
    expect(abuseFlags(rows('123456789', 5), new Set())).toEqual([]);
    const kinds = abuseFlags(
      [...rows('111222333', 2), ...rows('000000000', 3, true)],
      new Set(['111222333']),
    );
    expect(kinds.map((f) => f.kind).sort()).toEqual(['invalid_ids', 'store_ids']);
  });
});

describe('motivo en Sin entregar', () => {
  it('un pedido de revendedor fallido espera la devolución automática', () => {
    const ctx = { manual: false, jadhDown: false, noBalance: false, paused: false };
    const r = whyPending(
      { status: 'FALLIDO', channel: 'RESELLER' },
      [{ status: 'FAILED', lastError: 'X' }],
      ctx,
    );
    expect(r.code).toBe('devolucion_pendiente');
  });
});
