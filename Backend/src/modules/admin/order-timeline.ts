/** Línea de tiempo de un pedido para el panel: qué pasó y cuándo (función pura). */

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
  if (o.paidAt) ev.push({ at: o.paidAt, kind: 'pago', text: 'Pago confirmado' });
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
    ev.push({ at: a.createdAt, kind: 'equipo', text: `${a.admin.name}: ${a.action}` });
  }
  if (o.deliveredAt) ev.push({ at: o.deliveredAt, kind: 'pedido', text: 'Pedido entregado' });
  if (o.refundedAt)
    ev.push({ at: o.refundedAt, kind: 'pedido', text: 'Plata devuelta al cliente' });
  return ev.sort((a, b) => a.at.getTime() - b.at.getTime());
}
