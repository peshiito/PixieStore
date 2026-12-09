import type { Order, OrderLine, ProviderOrder } from '../../../generated/prisma/client.js';

type Full = Order & { lines: OrderLine[]; units: Pick<ProviderOrder, 'status' | 'lastError'>[] };

const INVALID = new Set(['ID_INVALIDO', 'invalid', 'id_invalido']);

/** Motivo corto para el revendedor (nunca costos ni detalles de JADH). */
export function resellerOrderNote(o: Full): string | null {
  if (o.status === 'ENTREGADO') return null;
  if (o.status === 'FALLIDO') {
    const badId = o.units.some((u) => u.status === 'FAILED' && INVALID.has(u.lastError ?? ''));
    const why = badId ? 'El ID no existe en Free Fire.' : 'No se pudo cargar.';
    const some = o.units.some((u) => u.status === 'COMPLETED' || u.status === 'MANUAL');
    const part = some ? ' Se cargó una parte.' : '';
    return o.refundedAt
      ? `${why}${part} Te devolvimos el saldo de lo que no se cargó.`
      : `${why}${part} Te vamos a devolver el saldo en unos minutos.`;
  }
  if (o.status === 'DEMORADO') return 'Está tardando más de lo normal: sale sola, no la repitas.';
  return 'En camino: se está cargando.';
}

/** Lo que ve el revendedor de cada compra. */
export function toResellerOrderView(o: Full) {
  const line = o.lines[0];
  return {
    ...{ code: o.code, status: o.status.toLowerCase(), playerId: o.playerId },
    ...{ playerName: o.playerName, diamonds: o.diamonds, totalArs: o.totalArs },
    packageId: line?.packageId ?? null,
    qty: line?.quantity ?? 0,
    refunded: Boolean(o.refundedAt),
    note: resellerOrderNote(o),
    createdAt: o.createdAt,
    deliveredAt: o.deliveredAt,
  };
}
