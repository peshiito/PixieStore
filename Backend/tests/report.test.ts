import { describe, expect, it } from 'vitest';
import { aggregateReport, type ReportOrder } from '../src/modules/finance/report-aggregate.js';
import { rangeSchema } from '../src/modules/finance/report-range.js';

const unit = (packageId: string, status = 'COMPLETED') => ({
  packageId,
  status,
  costUsd: 1,
  usdRate: 1000,
  manualCostArs: null,
});
const o = (code: string, paidAt: string, extra: Partial<ReportOrder> = {}): ReportOrder => ({
  ...{ code, playerId: '123456789', paidAt: new Date(paidAt), totalArs: 2000, feeArs: 100 },
  ...{ refundedAt: null, status: 'ENTREGADO' },
  lines: [{ packageId: '110', quantity: 1, unitArs: 2000 }],
  units: [unit('110')],
  ...extra,
});

describe('informe de ganancias', () => {
  it('totales, más vendidos y ventas por día (en hora de Argentina)', () => {
    const r = aggregateReport([
      o('AA111-111', '2026-12-01T12:00:00Z'),
      // 01:00 UTC del 2 = 22:00 del 1 en Argentina
      o('AA111-222', '2026-12-02T01:00:00Z', {
        totalArs: 6000,
        feeArs: 300,
        lines: [{ packageId: '341', quantity: 2, unitArs: 3000 }],
        units: [unit('341'), unit('341')],
      }),
    ]);
    expect(r.totals).toMatchObject({
      orders: 2,
      revenue: 8000,
      fee: 400,
      cost: 3000,
      profit: 4600,
    });
    expect(r.totals.avgTicket).toBe(4000);
    expect(r.packages[0]).toMatchObject({
      id: '341',
      units: 2,
      revenue: 6000,
      cost: 2000,
      profit: 3700,
    });
    expect(r.days).toEqual([{ day: '2026-12-01', orders: 2, revenue: 8000, profit: 4600 }]);
    expect(r.topPlayers[0]).toEqual({ player: '12•••789', orders: 2, spent: 8000 });
  });

  it('un pedido devuelto no suma venta ni cliente, y una falla sin costo se marca incompleta', () => {
    const r = aggregateReport([
      o('AA111-333', '2026-12-03T12:00:00Z', {
        refundedAt: new Date(),
        units: [unit('110', 'FAILED')],
      }),
      o('AA111-444', '2026-12-03T13:00:00Z', { units: [{ ...unit('110'), costUsd: null }] }),
    ]);
    expect(r.totals).toMatchObject({ revenue: 2000, refunds: 1, incomplete: 1 });
    expect(r.topPlayers[0]?.orders).toBe(1);
  });
});

describe('período del informe', () => {
  it('días de Argentina con "hasta" incluido; rechaza rangos al revés o de más de un año', () => {
    const r = rangeSchema.parse({ from: '2026-12-01', to: '2026-12-31' });
    expect(r.start.toISOString()).toBe('2026-12-01T03:00:00.000Z');
    expect(r.end.toISOString()).toBe('2027-01-01T03:00:00.000Z');
    expect(rangeSchema.safeParse({ from: '2026-12-10', to: '2026-12-01' }).success).toBe(false);
    expect(rangeSchema.safeParse({ from: '2024-01-01', to: '2026-12-01' }).success).toBe(false);
    expect(rangeSchema.safeParse({ from: '1-1-2026' }).success).toBe(false);
  });
});
