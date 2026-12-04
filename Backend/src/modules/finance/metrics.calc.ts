/** Métricas del panel (funciones puras): variación contra el período anterior, días, horas. */

const DAY_MS = 86_400_000;
const utc = (day: string) => new Date(`${day}T00:00:00Z`).getTime();
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Variación en % (una decimal). `null` = antes no había nada y ahora sí ("nuevo"). */
export function delta(cur: number, prev: number): number | null {
  if (prev === 0) return cur === 0 ? 0 : null;
  return Math.round(((cur - prev) / Math.abs(prev)) * 1000) / 10;
}

export const trend = (value: number, prev: number) => ({ value, prev, delta: delta(value, prev) });

/** Todos los días de `from` a `to` (incluidos). */
export function dayList(from: string, to: string): string[] {
  const out: string[] = [];
  for (let t = utc(from); t <= utc(to); t += DAY_MS) out.push(iso(t));
  return out;
}

/** El período anterior de la misma cantidad de días, justo antes. */
export function previousRange(from: string, to: string) {
  const len = dayList(from, to).length;
  return { from: iso(utc(from) - len * DAY_MS), to: iso(utc(from) - DAY_MS) };
}

interface DayRow {
  day: string;
  orders: number;
  revenue: number;
  profit: number;
}
const zero = { orders: 0, revenue: 0, profit: 0 };

/** Serie completa (días sin ventas en 0) alineada con la del período anterior: día 1 con día 1. */
export function alignDays(days: string[], cur: DayRow[], prevDays: string[], prev: DayRow[]) {
  const pick = (rows: DayRow[], day: string | undefined) => rows.find((r) => r.day === day) ?? zero;
  return days.map((day, i) => {
    const c = pick(cur, day);
    const p = pick(prev, prevDays[i]);
    return {
      day,
      orders: c.orders,
      revenue: c.revenue,
      profit: c.profit,
      prevDay: prevDays[i] ?? null,
      prevOrders: p.orders,
      prevRevenue: p.revenue,
      prevProfit: p.profit,
    };
  });
}

/** Hora de Argentina (UTC−3 todo el año). */
export const arHour = (d: Date) => (d.getUTCHours() + 21) % 24;

/** Pedidos y ventas por hora del día (0 a 23). */
export function byHour(rows: { hour: number; revenue: number }[]) {
  const hours = Array.from({ length: 24 }, (_, hour) => ({ hour, orders: 0, revenue: 0 }));
  for (const r of rows) {
    const h = hours[r.hour];
    if (!h) continue;
    h.orders += 1;
    h.revenue += r.revenue;
  }
  return hours;
}

/** Cómo terminaron los pedidos pagos del período. */
export function outcomes(rows: { status: string; refunded: boolean }[]) {
  const o = { delivered: 0, inProgress: 0, failed: 0, refunded: 0 };
  for (const r of rows) {
    if (r.refunded) o.refunded += 1;
    else if (r.status === 'ENTREGADO') o.delivered += 1;
    else if (r.status === 'FALLIDO') o.failed += 1;
    else o.inProgress += 1;
  }
  return o;
}

/** Clientes del período: nuevos (su primer pago fue en el período) y los que ya habían comprado. */
export function customerSplit(firstPaid: { playerId: string; first: Date }[], start: Date) {
  const isNew = firstPaid.filter((p) => p.first >= start).length;
  return { new: isNew, returning: firstPaid.length - isNew };
}

/**
 * Si el período todavía no terminó (incluye hoy), el anterior se corta en el mismo momento: "hoy hasta
 * ahora" contra "ayer hasta esta hora". Si no, hoy a la mañana siempre daría en rojo.
 */
export function cutAtSameMoment<R extends { start: Date; end: Date }>(
  cur: { start: Date; end: Date },
  prev: R,
  now = new Date(),
): R {
  if (now >= cur.end || now <= cur.start) return prev;
  return { ...prev, end: new Date(prev.start.getTime() + (now.getTime() - cur.start.getTime())) };
}
