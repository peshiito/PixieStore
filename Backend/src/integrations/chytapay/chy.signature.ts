import { createHmac, timingSafeEqual } from 'node:crypto';

/** Cuánto puede diferir la hora del webhook de la nuestra (lo que pide Chytapay). */
export const TOLERANCE_S = 300;

/** Firma de Chytapay: HMAC-SHA256 en hexa de "{t}.{cuerpo crudo}" con el secreto whsec_. */
export const signPayload = (t: number, raw: Buffer, secret: string) =>
  createHmac('sha256', secret).update(`${t}.`).update(raw).digest('hex');

/** Header `X-Chytapay-Signature` para un cuerpo (lo usa el simulador en modo mock). */
export const signatureHeader = (raw: Buffer, secret: string, t = Math.floor(Date.now() / 1000)) =>
  `t=${t},v1=${signPayload(t, raw, secret)}`;

/**
 * Verifica `t=<unix>,v1=<hex>`: formato, hora (±5 min, contra reenvíos viejos) y firma comparada en
 * tiempo constante. El cuerpo tiene que ser el CRUDO (re-serializar el JSON rompe la firma).
 * Devuelve la firma (v1) si es válida, o null: sirve para frenar reenvíos del mismo aviso.
 */
export function verifySignature(
  header: string | undefined,
  raw: Buffer,
  secret: string,
  nowS: number,
): string | null {
  if (!header) return null;
  const parts = new Map(header.split(',').map((p) => p.trim().split('=', 2) as [string, string]));
  const t = Number(parts.get('t'));
  const v1 = parts.get('v1') ?? '';
  if (!Number.isInteger(t) || Math.abs(nowS - t) > TOLERANCE_S || !/^[0-9a-f]{64}$/.test(v1)) {
    return null;
  }
  const expected = Buffer.from(signPayload(t, raw, secret), 'hex');
  return timingSafeEqual(expected, Buffer.from(v1, 'hex')) ? v1 : null;
}
