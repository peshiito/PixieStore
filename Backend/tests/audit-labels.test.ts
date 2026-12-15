import { describe, expect, it } from 'vitest';
import { describeAction } from '../src/modules/admin/activity/audit-labels.js';

const row = (action: string, target: string | null = null, detail: unknown = null) => ({
  action,
  target,
  detail,
});

describe('actividad del equipo: frases', () => {
  it('pedidos con link al detalle', () => {
    expect(describeAction(row('order.approve_payment', 'AB790-803'))).toEqual({
      text: 'Aprobó el pago del pedido AB790-803',
      href: '/pedidos/AB790-803',
    });
  });

  it('paquetes según lo que cambió', () => {
    expect(describeAction(row('package.update', '110', { priceArs: 1200 })).text).toBe(
      'Cambió el precio de 110 💎 a $ 1.200',
    );
    expect(describeAction(row('package.update', '572', { resellerPriceArs: null })).text).toMatch(
      /Sacó 572/,
    );
    expect(describeAction(row('package.update', '110', { active: false })).text).toMatch(/^Pausó/);
    expect(describeAction(row('package.order')).text).toBe('Cambió el orden de los paquetes');
  });

  it('revendedores con su nombre y link a la cuenta', () => {
    const names = new Map([[3, 'Lucía']]);
    expect(describeAction(row('reseller.topup', 'reseller:3', { amountArs: 5000 }), names)).toEqual(
      {
        text: 'Cargó $ 5.000 de saldo a Lucía',
        href: '/revendedores/cuentas/3',
      },
    );
    expect(describeAction(row('reseller.create', 'lucia')).text).toBe(
      'Creó la cuenta de revendedor lucia',
    );
  });

  it('ajustes y equipo', () => {
    expect(describeAction(row('settings.fulfillment', null, { mode: 'MANUAL' })).text).toBe(
      'Pasó las cargas a mano',
    );
    expect(describeAction(row('team.update', 'a@b.c', { active: false })).text).toBe(
      'Desactivó a a@b.c',
    );
  });

  it('una acción desconocida sale tal cual', () => {
    expect(describeAction(row('algo.nuevo', 'x'))).toEqual({ text: 'algo.nuevo · x' });
  });
});

describe('notas internas', () => {
  it('valida el texto', async () => {
    const { noteSchema } = await import('../src/modules/admin/order-notes.routes.js');
    expect(noteSchema.parse({ text: '  le escribí  ' }).text).toBe('le escribí');
    expect(() => noteSchema.parse({ text: '   ' })).toThrow();
    expect(() => noteSchema.parse({ text: 'x'.repeat(501) })).toThrow();
  });
});
