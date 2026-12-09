import { orderProfit, type OrderProfitInput } from '../../finance/profit.calc.js';

export interface RankOrder extends OrderProfitInput {
  resellerId: number;
  paidAt: Date;
  lines: { packageId: string; quantity: number }[];
}

/**
 * Qué revendedor vende más y qué paquetes se venden en el canal (función pura). Lo devuelto no
 * cuenta como venta (por recarga: un pedido puede tener devuelta solo una parte).
 */
export function rankResellers(orders: RankOrder[], names: Map<number, string>) {
  const people = new Map<
    number,
    { orders: number; units: number; revenue: number; profit: number; lastAt: Date }
  >();
  const packs = new Map<string, { units: number; revenue: number; profit: number }>();
  for (const o of orders) {
    const p = orderProfit(o);
    const sold = o.totalArs ? p.revenue / o.totalArs : 0;
    const units = o.lines.reduce((s, l) => s + Math.round(l.quantity * sold), 0);
    const r = people.get(o.resellerId) ?? {
      orders: 0,
      units: 0,
      revenue: 0,
      profit: 0,
      lastAt: o.paidAt,
    };
    r.orders += 1;
    r.units += units;
    r.revenue += p.revenue;
    r.profit += p.profit;
    if (o.paidAt > r.lastAt) r.lastAt = o.paidAt;
    people.set(o.resellerId, r);
    for (const l of o.lines) {
      const k = packs.get(l.packageId) ?? { units: 0, revenue: 0, profit: 0 };
      const share = o.lines.length ? 1 / o.lines.length : 0;
      k.units += Math.round(l.quantity * sold);
      k.revenue += Math.round(p.revenue * share);
      k.profit += Math.round(p.profit * share);
      packs.set(l.packageId, k);
    }
  }
  return {
    resellers: [...people]
      .map(([id, v]) => ({ id, name: names.get(id) ?? `#${id}`, ...v }))
      .sort((a, b) => b.revenue - a.revenue || b.units - a.units),
    packages: [...packs]
      .map(([id, v]) => ({ id, ...v }))
      .sort((a, b) => b.units - a.units || b.revenue - a.revenue),
  };
}
