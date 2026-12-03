import { beforeEach, describe, expect, it } from 'vitest';
import { JadhError } from '../src/integrations/jadh/jadh.errors.js';
import {
  fromJadhOrder,
  fromSendError,
  nextCheckAfter,
} from '../src/modules/fulfillment/unit-outcome.js';
import {
  SLOW_AFTER_MS,
  orderStatusFromUnits,
} from '../src/modules/fulfillment/order-sync-rules.js';
import { resetJadhBudget, takeJadhSlot } from '../src/modules/fulfillment/jadh-budget.js';

const now = 1_000_000_000;
const order = (status: 'en_cola' | 'procesando' | 'en_revision' | 'completada' | 'fallida') => ({
  order_id: '7',
  status,
});

describe('estado de JADH → recarga', () => {
  it('completada y fallida son finales; en curso se vuelve a consultar', () => {
    expect(fromJadhOrder(order('completada'), 1, now)).toMatchObject({
      status: 'COMPLETED',
      nextCheckAt: null,
    });
    expect(fromJadhOrder(order('fallida'), 1, now)).toMatchObject({
      status: 'FAILED',
      nextCheckAt: null,
    });
    expect(fromJadhOrder(order('en_revision'), 1, now).status).toBe('REVIEW');
    expect(fromJadhOrder(order('en_cola'), 0, now)).toMatchObject({
      status: 'PROCESSING',
      jadhOrderId: '7',
    });
  });

  it('espera al menos 3 s entre consultas y nunca más de 1 min', () => {
    expect(nextCheckAfter(0, now).getTime() - now).toBe(3000);
    expect(nextCheckAfter(20, now).getTime() - now).toBe(60_000);
  });
});

describe('error al enviar → qué hacer', () => {
  const err = (kind: JadhError['kind'], retry?: number) => new JadhError(kind, 0, 'X', 'x', retry);

  it('datos que JADH no acepta: falla sin reintentar (no se cobró)', () => {
    expect(fromSendError(err('invalid'), now)).toMatchObject({ status: 'FAILED' });
  });

  it('red, servidor o respuesta rara: vuelve a la cola (se reenvía con la MISMA referencia)', () => {
    for (const kind of ['network', 'server', 'unknown_outcome'] as const) {
      expect(fromSendError(err(kind), now).status).toBe('QUEUED');
    }
  });

  it('sin saldo espera 1 min y con 429 respeta Retry-After', () => {
    expect(fromSendError(err('insufficient_balance'), now).nextCheckAt?.getTime()).toBe(
      now + 60_000,
    );
    expect(fromSendError(err('rate_limited', 9), now).nextCheckAt?.getTime()).toBe(now + 9000);
  });
});

describe('estado del pedido según sus recargas', () => {
  const paid = new Date(now);
  const u = (...s: ('QUEUED' | 'PROCESSING' | 'REVIEW' | 'COMPLETED' | 'FAILED')[]) =>
    s.map((status) => ({ status }));

  it('entregado solo si TODAS se completaron', () => {
    expect(orderStatusFromUnits(u('COMPLETED', 'COMPLETED'), paid, now)).toBe('ENTREGADO');
    expect(orderStatusFromUnits(u('COMPLETED', 'PROCESSING'), paid, now)).toBe('PENDIENTE');
  });

  it('alguna en revisión o más de 15 min → demorado', () => {
    expect(orderStatusFromUnits(u('REVIEW', 'COMPLETED'), paid, now)).toBe('DEMORADO');
    expect(orderStatusFromUnits(u('QUEUED'), paid, now + SLOW_AFTER_MS + 1)).toBe('DEMORADO');
  });

  it('terminó y alguna falló → fallido (hay que devolver)', () => {
    expect(orderStatusFromUnits(u('COMPLETED', 'FAILED'), paid, now)).toBe('FALLIDO');
  });
});

describe('presupuesto de llamadas a JADH', () => {
  beforeEach(() => resetJadhBudget());

  it('no pasa de 18 recargas por minuto', () => {
    for (let i = 0; i < 18; i++) expect(takeJadhSlot('recharge', now)).toBe(true);
    expect(takeJadhSlot('recharge', now)).toBe(false);
    expect(takeJadhSlot('poll', now)).toBe(true);
    expect(takeJadhSlot('recharge', now + 61_000)).toBe(true);
  });
});
