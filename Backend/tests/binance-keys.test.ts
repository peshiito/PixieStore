import { beforeEach, describe, expect, it, vi } from 'vitest';

type R = { id: number; binanceName: string | null; binanceKey: string | null };
let rows: R[] = [];
vi.mock('../src/lib/prisma.js', () => ({
  prisma: {
    reseller: {
      findMany: async () => rows.filter((r) => r.binanceName !== null).map((r) => ({ ...r })),
      update: async ({ where, data }: { where: { id: number }; data: Partial<R> }) =>
        Object.assign(rows.find((r) => r.id === where.id) as R, data),
    },
  },
}));
const { syncBinanceKeys } = await import('../src/modules/resellers/topups/binance-keys.js');

beforeEach(() => {
  rows = [];
});

describe('claves de los nombres de Binance', () => {
  it('usa la misma normalización que los pagos (no la del SQL)', async () => {
    rows = [{ id: 1, binanceName: ' Kevin   T ', binanceKey: 'kevin   t' }];
    await syncBinanceKeys();
    expect(rows[0]?.binanceKey).toBe('kevin t');
  });

  it('dos cuentas con el mismo nombre: la segunda se queda sin nombre', async () => {
    rows = [
      { id: 1, binanceName: 'Kevin T', binanceKey: 'kevin t' },
      { id: 2, binanceName: 'kevin  t', binanceKey: 'kevin  t' },
    ];
    await syncBinanceKeys();
    expect(rows[0]).toMatchObject({ binanceKey: 'kevin t', binanceName: 'Kevin T' });
    expect(rows[1]).toMatchObject({ binanceKey: null, binanceName: null });
  });
});
