import type { Row, SheetData } from 'write-excel-file/node';
import type { financeReport } from './report.service.js';

export type Report = Awaited<ReturnType<typeof financeReport>>;

const MONEY = '#,##0';
export const bold = (value: string) => ({ value, fontWeight: 'bold' as const });
export const money = (n: number) => ({ value: n, format: MONEY });
export const head = (cols: string[]): Row =>
  cols.map((c) => ({ ...bold(c), backgroundColor: '#E8F0F5' }));
export const date = (day: string) => day.split('-').reverse().join('/');
export const widths = (...w: number[]) => w.map((width) => ({ width }));

export function summary(r: Report): SheetData {
  const t = r.totals;
  return [
    [
      {
        value: `Pixie y Eze · ${date(r.range.from)} al ${date(r.range.to)}`,
        fontWeight: 'bold',
        fontSize: 14,
      },
    ],
    [],
    ['Pedidos pagados', t.orders],
    ['Vendido', money(t.revenue)],
    ['Comisión de Chytapay', money(-t.fee)],
    ['Costo en JADH (en pesos)', money(-t.cost)],
    [bold('Ganancia'), { ...money(t.profit), fontWeight: 'bold' }],
    ['Ticket promedio', money(t.avgTicket)],
    ['Pedidos devueltos', t.refunds],
    [],
    ['Vendido en la tienda', money(r.channels.STORE.revenue)],
    ['Vendido a revendedores', money(r.channels.RESELLER.revenue)],
    ['Ganancia de revendedores', money(r.channels.RESELLER.profit)],
    ...(t.incomplete
      ? [[`Ojo: ${t.incomplete} pedidos sin costo o dólar guardado (ganancia aproximada)`] as Row]
      : []),
  ];
}
