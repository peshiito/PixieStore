import { beforeEach, describe, expect, it, vi } from 'vitest';
import { signatureHeader } from '../src/integrations/chytapay/chy.signature.js';

const SECRET = 'whsec_mock_solo_para_desarrollo_local';

vi.mock('../src/modules/orders/order-payment.js', async () => ({
  markPaid: (await import('./helpers/fake-chytapay-db.js')).fakeMarkPaid,
}));
vi.mock('../src/lib/prisma.js', async () => ({
  prisma: (await import('./helpers/fake-chytapay-db.js')).fakePrisma,
}));

const { db, paid } = await import('./helpers/fake-chytapay-db.js');
const { handleChytapayWebhook } = await import('../src/modules/payments/webhook.service.js');

const aviso = (body: object, id = `w-${Math.random()}`, t?: number) => {
  const raw = Buffer.from(JSON.stringify(body));
  return { raw, signature: signatureHeader(raw, SECRET, t), webhookId: id };
};
const pago = (amount: number, stateType = 'total_payment') => ({
  event: 'payment_request.payment_received',
  livemode: false,
  referenceId: 'AB790-803',
  stateType,
  requestedAmount: 1200,
  paidAmount: amount,
});

beforeEach(() => {
  db.orders = [{ id: 1, code: 'AB790-803', status: 'PAGO', totalArs: 1200 }];
  db.payments = [];
  db.hooks = [];
  paid.length = 0;
});

describe('qué hace cada aviso', () => {
  it('un aviso sin firma válida responde 401 y no paga', async () => {
    const w = aviso(pago(1200));
    expect(await handleChytapayWebhook({ ...w, signature: 't=1,v1=00' })).toBe(401);
    expect(paid).toEqual([]);
  });

  it('pago total por el monto exacto aprueba el pedido', async () => {
    expect(await handleChytapayWebhook(aviso(pago(1200)))).toBe(200);
    expect(paid).toEqual(['AB790-803']);
  });

  it('el mismo aviso repetido no paga dos veces', async () => {
    const w = aviso(pago(1200), 'mismo-id');
    await handleChytapayWebhook(w);
    await handleChytapayWebhook(w);
    expect(paid).toEqual(['AB790-803']);
    expect(db.payments).toHaveLength(1);
  });

  it('monto distinto o pago parcial → revisión, no se aprueba solo', async () => {
    await handleChytapayWebhook(aviso(pago(1000)));
    expect(paid).toEqual([]);
    expect(db.orders[0]?.status).toBe('REVISION');
  });

  it('cobro vencido → pedido VENCIDO', async () => {
    await handleChytapayWebhook(
      aviso({ event: 'payment_request.expired', livemode: false, referenceId: 'AB790-803' }),
    );
    expect(db.orders[0]?.status).toBe('VENCIDO');
  });

  it('un aviso de cuenta real (livemode) en modo simulado se ignora', async () => {
    await handleChytapayWebhook(aviso({ ...pago(1200), livemode: true }));
    expect(paid).toEqual([]);
  });
});
