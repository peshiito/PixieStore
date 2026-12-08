import { FIRST_NAMES, NICKS } from './data.js';
import type { Rng } from './random.js';

export type Customer = { name: string; phone: string; playerId: string; nick: string };

const fallback: Customer = {
  name: 'Juli',
  phone: '1100000000',
  playerId: '1234567890',
  nick: 'Demo',
};

/** Clientes ficticios: unos 80, y algunos vuelven a comprar. */
export function customers(rng: Rng): Customer[] {
  return Array.from({ length: 80 }, (_, i) => ({
    name: rng.pick(FIRST_NAMES),
    phone: `11${String(rng.int(0, 99_999_999)).padStart(8, '0')}`,
    playerId: String(rng.int(100_000_000, 999_999_899)) + (i % 10),
    nick: `${rng.pick(NICKS)}${rng.int(1, 99)}`,
  }));
}

export const demoCustomer = (rng: Rng): Customer => customers(rng)[0] ?? fallback;
