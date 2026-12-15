/** Línea de tiempo de un pedido para el panel: qué pasó y cuándo (función pura). */
import { describeAction } from './activity/audit-labels.js';

export interface TimelineEvent {
  at: Date;
  kind: 'pedido' | 'pago' | 'recarga' | 'equipo';
  text: string;
}

const UNIT_TEXT: Record<string, string> = {
  QUEUED: 'en cola',
  SENDING: 'enviándose a JADH',
  PROCESSING: 'JADH la está procesando',
  REVIEW: 'en revisión en JADH',
  COMPLETED: 'entregada',
  FAILED: 'falló',
  MANUAL: 'cargada a mano',
};

export function orderTimeline(o: {
  channel?: string;
  createdAt: Date;
  paidAt: Date | null;
  deliveredAt: Date | null;
  refundedAt: Date | null;
  payments: { createdAt: Date; amountArs: number; kind: string }[];
  units: {
    externalOrderId: string;
    createdAt: Date;
    updatedAt: Date;
    status: string;
    attempts: number;
    lastError: string | null;
  }[];
  actions: { createdAt: Date; action: string; admin: { name: string } }[];
}): TimelineEvent[] {
  const ev: TimelineEvent[] = [{ at: o.createdAt, kind: 'pedido', text: 'Pedido creado' }];
  for (const p of o.payments) {
    ev.push({
      at: p.createdAt,
      kind: 'pago',
      text: `Aviso de pago de $${p.amountArs} (${p.kind})`,
    });
  }
  const reseller = o.channel === 'RESELLER';
  if (o.paidAt) {
    ev.push({
      at: o.paidAt,
      kind: 'pago',
      text: reseller ? 'Pagado con saldo' : 'Pago confirmado',
    });
  }
  for (const u of o.units) {
    ev.push({ at: u.createdAt, kind: 'recarga', text: `Recarga ${u.externalOrderId} creada` });
    if (u.status !== 'QUEUED' || u.lastError) {
      const extra = [u.attempts > 1 && `${u.attempts} intentos`, u.lastError].filter(Boolean);
      const tail = extra.length ? ` (${extra.join(', ')})` : '';
      ev.push({
        at: u.updatedAt,
        kind: 'recarga',
        text: `Recarga ${u.externalOrderId}: ${UNIT_TEXT[u.status] ?? u.status}${tail}`,
      });
    }
  }
  for (const a of o.actions) {
    ev.push({
      at: a.createdAt,
      kind: 'equipo',
      text: `${a.admin.name}: ${describeAction({ ...a, target: null, detail: null }).text.trim()}`,
    });
  }
  if (o.deliveredAt) ev.push({ at: o.deliveredAt, kind: 'pedido', text: 'Pedido entregado' });
  if (o.refundedAt)
    ev.push({
      // Devolver el saldo también toca la recarga: que la devolución quede después de la falla.
      at: new Date(Math.max(o.refundedAt.getTime(), ...o.units.map((u) => u.updatedAt.getTime()))),
      kind: 'pedido',
      text: reseller ? 'Saldo devuelto al revendedor' : 'Plata devuelta al cliente',
    });
  return ev.sort((a, b) => a.at.getTime() - b.at.getTime());
}
