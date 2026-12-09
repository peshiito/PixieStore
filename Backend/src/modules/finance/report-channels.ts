import { orderProfit, type OrderProfitInput } from './profit.calc.js';

const empty = () => ({ orders: 0, revenue: 0, cost: 0, fee: 0, profit: 0 });

/** Ventas y ganancia separadas: tienda pública y Pixie Revendedores (función pura). */
export function channelTotals(orders: (OrderProfitInput & { channel: 'STORE' | 'RESELLER' })[]) {
  const out = { STORE: empty(), RESELLER: empty() };
  for (const o of orders) {
    const p = orderProfit(o);
    const c = out[o.channel];
    c.orders += 1;
    c.revenue += p.revenue;
    c.cost += p.cost;
    c.fee += p.fee;
    c.profit += p.profit;
  }
  return out;
}
