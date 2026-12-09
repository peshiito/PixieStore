import { orderProfit, unitCostArs, type UnitCostInput } from './profit.calc.js';
import { arDay } from './report-range.js';
import { arHour } from './metrics.calc.js';

/** Un pedido pagado, con lo necesario para el informe. */
export interface ReportOrder {
  code: string;
  playerId: string;
  paidAt: Date;
  totalArs: number;
  feeArs: number;
  refundedAt: Date | null;
  status: string;
  lines: { packageId: string; quantity: number; unitArs: number }[];
  units: (UnitCostInput & { packageId: string })[];
}

const add = <T extends object>(map: Map<string, T>, key: string, init: () => T) => {
  const v = map.get(key) ?? init();
  map.set(key, v);
  return v;
};

/** Totales, más vendidos, ventas por día y mejores clientes (función pura). */
export function aggregateReport(orders: ReportOrder[]) {
  const totals = { orders: 0, revenue: 0, fee: 0, cost: 0, profit: 0, refunds: 0, incomplete: 0 };
  const packages = new Map<string, { units: number; revenue: number; cost: number; fee: number }>();
  const days = new Map<string, { orders: number; revenue: number; profit: number }>();
  const players = new Map<string, { orders: number; spent: number }>();
  const rows = orders.map((o) => {
    const p = orderProfit(o);
    totals.orders += 1;
    totals.revenue += p.revenue;
    totals.fee += p.fee;
    totals.cost += p.cost;
    totals.profit += p.profit;
    if (o.refundedAt) totals.refunds += 1;
    if (!p.complete) totals.incomplete += 1;
    for (const l of o.lines) {
      const k = add(packages, l.packageId, () => ({ units: 0, revenue: 0, cost: 0, fee: 0 }));
      // Lo vendido de verdad (un revendedor puede tener devuelta solo una parte del pedido).
      const sold = o.totalArs ? p.revenue / o.totalArs : 0;
      const revenue = Math.round(l.unitArs * l.quantity * sold);
      k.units += Math.round(l.quantity * sold);
      k.revenue += revenue;
      k.fee += o.totalArs ? Math.round((o.feeArs * l.unitArs * l.quantity) / o.totalArs) : 0;
    }
    for (const u of o.units)
      add(packages, u.packageId, () => ({ units: 0, revenue: 0, cost: 0, fee: 0 })).cost +=
        unitCostArs(u).ars;
    const d = add(days, arDay(o.paidAt), () => ({ orders: 0, revenue: 0, profit: 0 }));
    d.orders += 1;
    d.revenue += p.revenue;
    d.profit += p.profit;
    if (p.revenue > 0) {
      const pl = add(players, o.playerId, () => ({ orders: 0, spent: 0 }));
      pl.orders += 1;
      pl.spent += p.revenue;
    }
    return {
      code: o.code,
      day: arDay(o.paidAt),
      hour: arHour(o.paidAt),
      status: o.status,
      refunded: Boolean(o.refundedAt),
      ...p,
    };
  });
  return {
    totals: {
      ...totals,
      avgTicket: totals.orders ? Math.round(totals.revenue / totals.orders) : 0,
    },
    /** Más vendidos primero (por unidades). */
    packages: [...packages]
      .map(([id, v]) => ({ id, ...v, profit: v.revenue - v.fee - v.cost }))
      .sort((a, b) => b.units - a.units || b.revenue - a.revenue),
    days: [...days].map(([day, v]) => ({ day, ...v })).sort((a, b) => a.day.localeCompare(b.day)),
    /** Mejores clientes: el ID va enmascarado (2 primeros y 3 últimos dígitos). */
    topPlayers: [...players]
      .map(([id, v]) => ({ player: `${id.slice(0, 2)}•••${id.slice(-3)}`, ...v }))
      .sort((a, b) => b.spent - a.spent)
      .slice(0, 10),
    rows,
  };
}
