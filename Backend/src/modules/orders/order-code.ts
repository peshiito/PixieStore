import { randomInt } from 'node:crypto';

/** Sin letras que se confunden (I/O). */
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const digits = (n: number) => String(randomInt(10 ** n)).padStart(n, '0');

/** Código público del pedido, formato pedido por el cliente: AB790-803. */
export function generateOrderCode(): string {
  const l = () => LETTERS[randomInt(LETTERS.length)];
  return `${l()}${l()}${digits(3)}-${digits(3)}`;
}

export const ORDER_CODE = /^[A-HJ-NP-Z]{2}\d{3}-\d{3}$/;
