import { vi } from 'vitest';

// Base en memoria para probar los avisos de Chytapay sin MySQL.
export const db = {
  orders: [] as { id: number; code: string; status: string; totalArs: number }[],
  payments: [] as { orderId: number }[],
  hooks: [] as { webhookId: string; signature: string }[],
};
export const paid: string[] = [];

type Where = { id?: number; code?: string; status: { in: string[] } | string };

export const fakePrisma = {
  order: {
    findUnique: ({ where }: { where: { code: string } }) =>
      Promise.resolve(db.orders.find((o) => o.code === where.code) ?? null),
    updateMany: ({ where, data }: { where: Where; data: { status: string } }) => {
      const allowed = typeof where.status === 'string' ? [where.status] : where.status.in;
      for (const o of db.orders) {
        const match = (where.id ?? o.id) === o.id && (where.code ?? o.code) === o.code;
        if (match && allowed.includes(o.status)) o.status = data.status;
      }
      return Promise.resolve({ count: 1 });
    },
  },
  payment: {
    create: ({ data }: { data: { orderId: number } }) => Promise.resolve(db.payments.push(data)),
    count: ({ where }: { where: { orderId: number } }) =>
      Promise.resolve(db.payments.filter((p) => p.orderId === where.orderId).length),
  },
  chytapayWebhook: {
    create: ({ data }: { data: { webhookId: string; signature: string } }) =>
      db.hooks.some((h) => h.webhookId === data.webhookId || h.signature === data.signature)
        ? Promise.reject(Object.assign(new Error('dup'), { code: 'P2002' }))
        : Promise.resolve(db.hooks.push(data)),
    deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
  },
};

export const fakeMarkPaid = (code: string) => {
  paid.push(code);
  return Promise.resolve();
};
