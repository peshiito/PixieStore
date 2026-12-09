import type { Request, Response } from 'express';
import { env } from '../../../config/env.js';

/** Cookie de Pixie Revendedores: distinta de la del panel y solo para /api/resellers. */
export const RESELLER_COOKIE = 'pe_rev';
const PATH = '/api/resellers';

export function setResellerCookie(res: Response, token: string, expires: Date): void {
  res.cookie(RESELLER_COOKIE, token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: env.NODE_ENV === 'production',
    path: PATH,
    expires,
  });
}

export function clearResellerCookie(res: Response): void {
  res.clearCookie(RESELLER_COOKIE, { path: PATH });
}

export function readResellerToken(req: Request): string | null {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === RESELLER_COOKIE) return rest.join('=') || null;
  }
  return null;
}
