import { describe, expect, it } from 'vitest';
import {
  orderProfit,
  packageMargin,
  priceForMargin,
  unitCostArs,
} from '../src/modules/finance/profit.calc.js';
import { feeFor } from '../src/modules/finance/fees.js';
import { fetchUsdRate, saneRate } from '../src/modules/finance/usd-rate.js';

const unit = (status: string, costUsd: number | null = 1, usdRate: number | null = 1500) => ({
  status,
  costUsd,
  usdRate,
  manualCostArs: null,
});
const fees = { chytapayPercent: 5, chytapayFixedArs: 0 };

describe('ganancias', () => {
  it('costo en pesos con el dólar guardado; fallida o en cola no cuesta', () => {
    expect(unitCostArs(unit('COMPLETED', 0.95, 1500))).toEqual({ ars: 1425, known: true });
    expect(unitCostArs(unit('FAILED'))).toEqual({ ars: 0, known: true });
    expect(unitCostArs(unit('QUEUED'))).toEqual({ ars: 0, known: true });
    expect(unitCostArs(unit('COMPLETED', null)).known).toBe(false);
  });

  it('ganancia = venta − comisión − costo; devuelto = sin venta', () => {
    const o = { totalArs: 2000, feeArs: 100, refundedAt: null, units: [unit('COMPLETED')] };
    expect(orderProfit(o)).toMatchObject({
      revenue: 2000,
      cost: 1500,
      profit: 400,
      complete: true,
    });
    expect(orderProfit({ ...o, refundedAt: new Date(), units: [unit('FAILED')] }).profit).toBe(
      -100,
    );
  });

  it('carga a mano: cuenta el costo informado, o avisa que falta', () => {
    const manual = { ...unit('MANUAL'), manualCostArs: 1300 };
    expect(unitCostArs(manual)).toEqual({ ars: 1300, known: true });
    expect(unitCostArs({ ...manual, manualCostArs: null }).known).toBe(false);
  });

  it('margen del paquete y precio sugerido para un margen', () => {
    expect(packageMargin(2000, 1, 1500, fees)).toEqual({
      fee: 100,
      costArs: 1500,
      profit: 400,
      margin: 20,
    });
    expect(packageMargin(2000, null, 1500, fees).profit).toBeNull();
    const price = priceForMargin(1500, 20, fees) ?? 0;
    expect(price).toBeGreaterThan(0);
    expect(packageMargin(price, 1, 1500, fees).margin).toBeGreaterThanOrEqual(20);
    expect(priceForMargin(1500, 99, fees)).toBeNull();
  });

  it('comisión de Chytapay: % + fijo, redondeada', () => {
    expect(feeFor(1999, { chytapayPercent: 4.5, chytapayFixedArs: 10 })).toBe(100);
  });
});

describe('dólar automático', () => {
  it('usa Binance P2P; si falla, el respaldo; un valor absurdo se descarta', async () => {
    const ok = await fetchUsdRate((url) =>
      url.includes('criptoya')
        ? Promise.reject(new Error('caída'))
        : Promise.resolve({ venta: 1742 }),
    );
    expect(ok).toMatchObject({ value: 1742, source: 'Dólar cripto (dolarapi)' });
    expect(await fetchUsdRate(() => Promise.resolve({ ask: 3, venta: 0 }))).toBeNull();
    expect(saneRate(1746.5)).toBe(true);
  });
});
