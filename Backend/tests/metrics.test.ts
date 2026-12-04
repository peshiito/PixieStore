import { describe, expect, it } from 'vitest';
import {
  alignDays,
  arHour,
  byHour,
  customerSplit,
  dayList,
  delta,
  outcomes,
  previousRange,
} from '../src/modules/finance/metrics.calc.js';

describe('métricas: variación y períodos', () => {
  it('calcula la variación en % y marca "nuevo" cuando antes no había nada', () => {
    expect(delta(118, 100)).toBe(18);
    expect(delta(88, 100)).toBe(-12);
    expect(delta(5, 0)).toBeNull();
    expect(delta(0, 0)).toBe(0);
  });

  it('el período anterior tiene la misma cantidad de días, justo antes', () => {
    expect(previousRange('2026-12-01', '2026-12-04')).toEqual({
      from: '2026-11-27',
      to: '2026-11-30',
    });
    expect(previousRange('2026-03-01', '2026-03-01')).toEqual({
      from: '2026-02-28',
      to: '2026-02-28',
    });
    expect(dayList('2026-12-30', '2027-01-02')).toHaveLength(4);
  });

  it('rellena los días sin ventas y alinea día 1 con día 1', () => {
    const rows = alignDays(
      ['2026-12-01', '2026-12-02'],
      [{ day: '2026-12-02', orders: 2, revenue: 2400, profit: 500 }],
      ['2026-11-29', '2026-11-30'],
      [{ day: '2026-11-29', orders: 1, revenue: 1200, profit: 200 }],
    );
    expect(rows[0]).toMatchObject({ orders: 0, prevOrders: 1, prevRevenue: 1200 });
    expect(rows[1]).toMatchObject({ orders: 2, revenue: 2400, prevOrders: 0 });
  });
});

describe('métricas: horas, resultados y clientes', () => {
  it('usa la hora de Argentina (UTC−3)', () => {
    expect(arHour(new Date('2026-12-04T00:30:00Z'))).toBe(21);
    const hours = byHour([
      { hour: 21, revenue: 1200 },
      { hour: 21, revenue: 3500 },
    ]);
    expect(hours[21]).toEqual({ hour: 21, orders: 2, revenue: 4700 });
    expect(hours).toHaveLength(24);
  });

  it('cuenta entregados, en curso, fallidos y devueltos (devuelto gana)', () => {
    expect(
      outcomes([
        { status: 'ENTREGADO', refunded: false },
        { status: 'FALLIDO', refunded: true },
        { status: 'FALLIDO', refunded: false },
        { status: 'DEMORADO', refunded: false },
      ]),
    ).toEqual({ delivered: 1, inProgress: 1, failed: 1, refunded: 1 });
  });

  it('separa clientes nuevos de los que ya habían comprado', () => {
    const start = new Date('2026-12-01T03:00:00Z');
    const split = customerSplit(
      [
        { playerId: 'a', first: new Date('2026-12-02T00:00:00Z') },
        { playerId: 'b', first: new Date('2026-11-10T00:00:00Z') },
      ],
      start,
    );
    expect(split).toEqual({ new: 1, returning: 1 });
  });
});
