import type { OrderStatus, UnitStatus } from '../../generated/prisma/client.js';

/** Si un pedido pagado no termina en este tiempo, el comprador ve "Entrega demorada". */
export const SLOW_AFTER_MS = 15 * 60_000;

/** Estado del pedido según sus recargas. ENTREGADO y FALLIDO son finales. */
export function orderStatusFromUnits(
  units: { status: UnitStatus }[],
  paidAt: Date | null,
  now = Date.now(),
): OrderStatus {
  if (units.length === 0) return 'PENDIENTE';
  if (units.every((u) => u.status === 'COMPLETED')) return 'ENTREGADO';
  const open = units.some((u) => !['COMPLETED', 'FAILED'].includes(u.status));
  if (!open) return 'FALLIDO'; // terminó y alguna falló: hay que devolver lo que no llegó
  if (units.some((u) => u.status === 'REVIEW')) return 'DEMORADO';
  if (paidAt && now - paidAt.getTime() > SLOW_AFTER_MS) return 'DEMORADO';
  return 'PENDIENTE';
}
