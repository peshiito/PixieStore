import writeXlsxFile from 'write-excel-file/node';

import { date, head, money, summary, widths, type Report } from './excel-sheets.js';

/** Excel del período. Se arma en el momento y no queda guardado en ningún lado. */
export function reportWorkbook(r: Report): Promise<Buffer> {
  return writeXlsxFile([
    { sheet: 'Resumen', data: summary(r), columns: widths(44, 16) },
    {
      sheet: 'Pedidos',
      data: [
        head([
          'Pedido',
          'Día',
          'Estado',
          'Devuelto',
          'Venta',
          'Comisión',
          'Costo',
          'Ganancia',
          'Costo completo',
        ]),
        ...r.rows.map((o) => [
          ...[o.code, date(o.day), o.status, o.refunded ? 'Sí' : 'No'],
          ...[
            money(o.revenue),
            money(o.fee),
            money(o.cost),
            money(o.profit),
            o.complete ? 'Sí' : 'No',
          ],
        ]),
      ],
      columns: widths(12, 12, 12, 10, 12, 12, 12, 12, 14),
      stickyRowsCount: 1,
    },
    {
      sheet: 'Por paquete',
      data: [
        head(['Paquete (diamantes)', 'Vendidos', 'Venta', 'Comisión', 'Costo', 'Ganancia']),
        ...r.packages.map((p) => [
          p.id,
          p.units,
          money(p.revenue),
          money(p.fee),
          money(p.cost),
          money(p.profit),
        ]),
      ],
      columns: widths(20, 10, 14, 12, 14, 14),
    },
    {
      sheet: 'Por día',
      data: [
        head(['Día', 'Pedidos', 'Venta', 'Ganancia']),
        ...r.days.map((d) => [date(d.day), d.orders, money(d.revenue), money(d.profit)]),
      ],
      columns: widths(12, 10, 14, 14),
    },
    {
      sheet: 'Mejores clientes',
      data: [
        head(['ID de jugador', 'Pedidos', 'Gastó']),
        ...r.topPlayers.map((p) => [p.player, p.orders, money(p.spent)]),
      ],
      columns: widths(16, 10, 14),
    },
  ]).toBuffer();
}
