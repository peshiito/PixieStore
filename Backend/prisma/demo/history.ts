import type { Rng } from './random.js';
import { customers } from './customers.js';
import { createOrder, type DemoOrder } from './order.js';

const DAYS = 45;
/** Más compras a la tarde/noche (hora de Argentina, UTC-3). */
const HOURS = [
  0, 0, 1, 1, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 18, 19, 19, 20, 20, 21, 21, 21, 22, 22, 23,
];

/** Historial de 45 días, más movido los fines de semana. Hoy solo hasta la hora actual. */
export async function createHistory(rng: Rng, nextCode: () => string): Promise<DemoOrder[]> {
  const people = customers(rng);
  const regulars = people.slice(0, 12);
  const out: DemoOrder[] = [];
  const now = Date.now();
  for (let d = DAYS; d >= 0; d--) {
    const day = new Date(now - d * 86_400_000);
    const weekend = [0, 5, 6].includes(day.getDay());
    for (let n = rng.int(3, 7) + (weekend ? rng.int(2, 4) : 0); n > 0; n--) {
      const at = new Date(day);
      at.setUTCHours((rng.pick(HOURS) + 3) % 24, rng.int(0, 59), rng.int(0, 59), 0);
      if (at.getTime() > now) continue;
      const who = rng.pick(rng.next() < 0.35 ? regulars : people);
      const status = rng.next() < 0.07 ? 'VENCIDO' : 'ENTREGADO';
      out.push(await createOrder(rng, nextCode(), who, at, status));
    }
  }
  return out;
}
