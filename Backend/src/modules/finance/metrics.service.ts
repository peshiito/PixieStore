import type { OrderChannel } from '../../generated/prisma/client.js';
import { customers } from './metrics-customers.js';
import { financeReport } from './report.service.js';
import { rangeSchema, type ReportRange } from './report-range.js';
import { alignDays, byHour, dayList, outcomes, previousRange } from './metrics.calc.js';
import { cutAtSameMoment, trend } from './metrics.calc.js';

/**
 * Métricas del período contra el anterior. Sin `full` (permiso de finanzas) no sale nada de
 * ganancia, costo, comisión ni margen: se quita acá, no en la pantalla.
 */
export async function financeMetrics(range: ReportRange, full: boolean, channel?: OrderChannel) {
  const prevRange = cutAtSameMoment(range, rangeSchema.parse(previousRange(range.from, range.to)));
  const [cur, prev, clients, prevClients] = await Promise.all([
    financeReport(range, channel),
    financeReport(prevRange, channel),
    customers(range, channel),
    customers(prevRange, channel),
  ]);
  const t = cur.totals;
  const p = prev.totals;
  const margin = (x: typeof t) => (x.revenue ? Math.round((x.profit / x.revenue) * 1000) / 10 : 0);
  const prevUnits = new Map(prev.packages.map((k) => [k.id, k.units]));
  const units = cur.packages.reduce((s, k) => s + k.units, 0);
  const days = alignDays(
    dayList(range.from, range.to),
    cur.days,
    dayList(prevRange.from, prevRange.to),
    prev.days,
  );
  const metrics = {
    range: { from: range.from, to: range.to },
    prev: { from: prevRange.from, to: prevRange.to },
    totals: {
      revenue: trend(t.revenue, p.revenue),
      orders: trend(t.orders, p.orders),
      avgTicket: trend(t.avgTicket, p.avgTicket),
      newCustomers: trend(clients.new, prevClients.new),
      ...(full && {
        profit: trend(t.profit, p.profit), // El margen varía en PUNTOS (21,3 % → 23,8 % = +2,5), no en %.
        margin: {
          value: margin(t),
          prev: margin(p),
          delta: Math.round((margin(t) - margin(p)) * 10) / 10,
        },
      }),
    },
    customers: clients,
    days: days.map(({ profit, prevProfit, ...d }) => (full ? { ...d, profit, prevProfit } : d)),
    packages: cur.packages.map((k) => ({
      id: k.id,
      units: k.units,
      revenue: k.revenue,
      share: units ? Math.round((k.units / units) * 1000) / 10 : 0,
      prevUnits: prevUnits.get(k.id) ?? 0,
      ...(full && { profit: k.profit }),
    })),
    hours: byHour(cur.rows.map((r) => ({ hour: r.hour, revenue: r.revenue }))),
    outcomes: outcomes(cur.rows),
    topPlayers: cur.topPlayers,
  };
  return metrics;
}
