import { describe, expect, it } from 'vitest';
import { whyPending } from '../src/modules/fulfillment/why-pending.js';
import { orderStatusFromUnits } from '../src/modules/fulfillment/order-sync-rules.js';
import { orderTimeline } from '../src/modules/admin/order-timeline.js';

const ctx = { manual: false, jadhDown: false, noBalance: false, paused: false };
const u = (status: string, lastError: string | null = null) => ({ status, lastError });
const paid = { status: 'PENDIENTE' };

describe('por qué no se entregó', () => {
  it('pago en revisión y recarga fallida dicen qué hacer', () => {
    expect(whyPending({ status: 'REVISION' }, [], ctx).action).toBe('aprobar_o_devolver');
    const f = whyPending({ status: 'FALLIDO' }, [u('FAILED', 'ID_INVALIDO')], ctx);
    expect(f.action).toBe('reintentar_o_devolver');
    expect(f.text).toContain('ID de jugador no existe');
  });

  it('en revisión de JADH: esperar y NO reenviar', () => {
    expect(whyPending(paid, [u('REVIEW')], ctx)).toMatchObject({
      code: 'revision_jadh',
      action: 'esperar',
    });
  });

  it('en cola: el motivo depende de cómo está el motor', () => {
    const q = [u('QUEUED')];
    expect(whyPending(paid, q, { ...ctx, manual: true }).action).toBe('cargar_a_mano');
    expect(whyPending(paid, q, { ...ctx, jadhDown: true }).code).toBe('jadh_caido');
    expect(whyPending(paid, q, { ...ctx, noBalance: true }).code).toBe('sin_saldo');
    expect(whyPending(paid, q, { ...ctx, paused: true }).code).toBe('pausa_fallas');
    expect(whyPending(paid, [u('QUEUED', 'HTTP_502')], ctx).text).toContain('HTTP_502');
    expect(whyPending(paid, q, ctx).code).toBe('en_cola');
  });
});

describe('carga a mano', () => {
  it('una recarga cargada a mano cuenta como entregada', () => {
    const s = (...st: string[]) => st.map((status) => ({ status })) as { status: 'MANUAL' }[];
    expect(orderStatusFromUnits(s('MANUAL', 'COMPLETED'), new Date())).toBe('ENTREGADO');
    expect(orderStatusFromUnits(s('MANUAL', 'QUEUED'), new Date())).toBe('PENDIENTE');
  });
});

describe('línea de tiempo', () => {
  it('ordena lo que pasó: pedido, pago, recarga, equipo, entrega', () => {
    const t = (m: number) => new Date(Date.UTC(2026, 11, 4, 10, m));
    const tl = orderTimeline({
      ...{ createdAt: t(0), paidAt: t(2), deliveredAt: t(9), refundedAt: null },
      payments: [{ createdAt: t(1), amountArs: 1200, kind: 'total_payment' }],
      units: [
        {
          ...{ externalOrderId: 'AB790-803-1', createdAt: t(3), updatedAt: t(8) },
          ...{ status: 'MANUAL', attempts: 2, lastError: null },
        },
      ],
      actions: [{ createdAt: t(7), action: 'order.manual_delivery', admin: { name: 'Eze' } }],
    });
    expect(tl.map((e) => e.kind)).toEqual([
      'pedido',
      'pago',
      'pago',
      'recarga',
      'equipo',
      'recarga',
      'pedido',
    ]);
    expect(tl[5]?.text).toBe('Recarga AB790-803-1: cargada a mano (2 intentos)');
  });
});
