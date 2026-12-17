/* Base en memoria para las cargas por Binance: lo justo para settle y la acreditación a mano. */
type Row = Record<string, unknown> & { id: number };
type Where = Record<string, unknown>;

export const db = {
  topups: [] as Row[],
  moves: [] as Row[],
  balance: 0,
};

const matches = (r: Row, where: Where): boolean =>
  Object.entries(where).every(([k, v]) => {
    if (k === 'OR') return (v as Where[]).some((w) => matches(r, w));
    if (v && typeof v === 'object' && 'in' in v) return (v.in as unknown[]).includes(r[k]);
    if (v && typeof v === 'object' && 'not' in v) return r[k] !== v.not;
    if (v && typeof v === 'object' && 'contains' in v)
      return String(r[k] ?? '').includes(String(v.contains));
    return r[k] === v;
  });

const unique = (data: Row) => {
  for (const k of ['binanceTxId', 'binanceOrderId', 'movementId']) {
    if (data[k] && db.topups.some((t) => t.id !== data.id && t[k] === data[k])) {
      throw Object.assign(new Error('dup'), { code: 'P2002' });
    }
  }
};

const client: Record<string, unknown> = {
  resellerTopup: {
    findUnique: ({ where }: { where: Where }) =>
      Promise.resolve(db.topups.find((t) => matches(t, where)) ?? null),
    findFirst: ({ where }: { where: Where }) =>
      Promise.resolve(db.topups.find((t) => matches(t, where)) ?? null),
    updateMany: ({ where, data }: { where: Where; data: Where }) => {
      const hit = db.topups.filter((t) => matches(t, where));
      hit.forEach((t) => Object.assign(t, data));
      return Promise.resolve({ count: hit.length });
    },
    update: ({ where, data }: { where: { id: number }; data: Where }) => {
      const t = db.topups.find((x) => x.id === where.id) as Row;
      unique({ ...t, ...data });
      return Promise.resolve(Object.assign(t, data));
    },
  },
  resellerMovement: {
    findUnique: ({ where }: { where: { reference: string } }) =>
      Promise.resolve(db.moves.find((m) => m.reference === where.reference) ?? null),
    findUniqueOrThrow: ({ where }: { where: { reference: string } }) =>
      Promise.resolve(db.moves.find((m) => m.reference === where.reference) as Row),
    create: ({ data }: { data: Where }) =>
      Promise.resolve(db.moves.push({ ...data, id: db.moves.length + 1 })),
  },
  reseller: {
    updateMany: ({ data }: { data: { balanceArs: { increment?: number } } }) => {
      db.balance += data.balanceArs.increment ?? 0;
      return Promise.resolve({ count: 1 });
    },
    findUniqueOrThrow: () => Promise.resolve({ balanceArs: db.balance }),
  },
  /** Como MySQL: si algo falla adentro, se deshace todo. */
  async $transaction<T>(fn: (tx: never) => Promise<T>): Promise<T> {
    // Copia por fila (los montos son Decimal y no se pueden clonar enteros).
    const snap = {
      rows: db.topups.map((t) => ({ ...t })),
      moves: [...db.moves],
      balance: db.balance,
    };
    try {
      return await fn(client as never);
    } catch (err) {
      // Se deshace en el lugar (los tests guardan referencias a las filas).
      db.topups.forEach((t, i) => {
        for (const k of Object.keys(t)) Reflect.deleteProperty(t, k);
        Object.assign(t, snap.rows[i]);
      });
      db.moves = snap.moves;
      db.balance = snap.balance;
      throw err;
    }
  },
};

export const fakePrisma = client;
