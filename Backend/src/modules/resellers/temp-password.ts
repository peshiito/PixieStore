import { randomInt } from 'node:crypto';

// Sin letras que se confunden al dictarla (0/O, 1/l/I).
const ALPHABET = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Contraseña temporal para pasarle por WhatsApp: 12 caracteres, la cambia al entrar. */
export function tempPassword(length = 12): string {
  return Array.from({ length }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
}
