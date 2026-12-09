import { describe, expect, it } from 'vitest';
import { toOrderSummary, toOrderView } from '../src/modules/orders/order-view.js';

const order = {
  id: 1,
  code: 'AB790-803',
  name: 'Nombre Privado',
  phone: '1199998888',
  playerId: '123456789',
  playerName: null,
  diamonds: 110,
  totalArs: 1200,
  status: 'PENDIENTE' as const,
  isDemo: false,
  channel: 'STORE' as const,
  resellerId: null,
  paymentRequestId: null,
  refundedAt: null,
  feeArs: 0,
  expiresAt: new Date('2026-12-01T10:15:00Z'),
  paidAt: new Date(),
  deliveredAt: null,
  createdAt: new Date('2026-12-01T10:00:00Z'),
  updatedAt: new Date(),
  lines: [{ id: 1, orderId: 1, packageId: '110', quantity: 1, unitArs: 1200 }],
};

describe('vista pública del pedido', () => {
  it('nunca incluye nombre ni teléfono del comprador', () => {
    const json = JSON.stringify(toOrderView(order));
    expect(json).not.toContain('Nombre Privado');
    expect(json).not.toContain('1199998888');
  });

  it('manda el estado en minúsculas como espera el frontend', () => {
    expect(toOrderView(order).status).toBe('pendiente');
  });
});

describe('historial por ID de jugador', () => {
  it('no deja ver el código completo (que abre el pedido) ni datos privados', () => {
    const json = JSON.stringify(toOrderSummary(order));
    expect(json).not.toContain('AB790-803');
    expect(json).not.toContain('Nombre Privado');
    expect(json).not.toContain('1199998888');
    expect(toOrderSummary(order).ref).toBe('AB•••-••3');
  });
});
