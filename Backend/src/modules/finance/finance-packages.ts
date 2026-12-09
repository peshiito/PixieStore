import { prisma } from '../../lib/prisma.js';
import { readSetting } from '../settings/settings.store.js';
import { packageMargin, priceForMargin } from './profit.calc.js';
import { currentUsdRate } from './usd-rate.js';
import { refreshStock, sellableStock } from '../providers/stock-state.js';

/** Margen por debajo del cual el panel avisa ("deja poco"). */
export const LOW_MARGIN = 10;

type Margin = ReturnType<typeof packageMargin>;
const marginWarning = (m: Margin) =>
  m.profit === null
    ? 'sin_costo'
    : m.profit < 0
      ? 'perdida'
      : (m.margin ?? 0) < LOW_MARGIN
        ? 'margen_bajo'
        : null;

/** Precios, costos y ganancia de cada paquete con el dólar y la comisión de hoy. */
export async function financePackages(targetMargin?: number) {
  const [packages, rate, fees, stock] = await Promise.all([
    prisma.package.findMany({ orderBy: { sortOrder: 'asc' } }),
    currentUsdRate(),
    readSetting('fees'),
    refreshStock(),
  ]);
  const rows = packages.map((p) => {
    const m = packageMargin(p.priceArs, p.jadhCostUsd, rate?.value ?? null, fees);
    const warning = marginWarning(m);
    // Revendedor: la comisión se paga al cargar saldo (un % de cada peso); el fijo no va por compra.
    const rm =
      p.resellerPriceArs === null
        ? null
        : packageMargin(p.resellerPriceArs, p.jadhCostUsd, rate?.value ?? null, {
            chytapayPercent: fees.chytapayPercent,
            chytapayFixedArs: 0,
          });
    return {
      ...{ id: p.id, diamonds: p.diamonds, priceArs: p.priceArs, popular: p.popular },
      costUsd: p.jadhCostUsd === null ? null : Number(p.jadhCostUsd),
      ...m,
      warning,
      reseller: rm && { priceArs: p.resellerPriceArs, ...rm, warning: marginWarning(rm) },
      /** Precio que deja el margen pedido (calculadora: no cambia nada). */
      suggestedPrice:
        targetMargin !== undefined && m.costArs !== null
          ? priceForMargin(m.costArs, targetMargin, fees)
          : null,
      stock: {
        active: p.active,
        jadhAvailable: p.jadhAvailable,
        /** Cuántas recargas de este paquete paga el saldo libre (null = sin límite o sin datos). */
        byBalance: sellableStock(p.jadhCostUsd),
        onSale: p.active && p.jadhAvailable && sellableStock(p.jadhCostUsd) !== 0,
      },
    };
  });
  const balance = { free: stock.free, reserved: stock.reserved, limited: stock.limited };
  return { rate, fees, balance, rows };
}
