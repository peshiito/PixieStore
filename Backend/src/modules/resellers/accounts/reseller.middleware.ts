import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../../shared/errors/app-error.js';
import { readResellerToken } from './reseller-cookie.js';
import { findResellerSession } from './reseller-session.js';

export interface AuthReseller {
  id: number;
  username: string;
  name: string;
  mustChangePassword: boolean;
  sessionId: number;
}

/** Revendedor de este request (lo deja requireReseller). */
export function currentReseller(res: Response): AuthReseller {
  const r = res.locals['reseller'] as AuthReseller | undefined;
  if (!r) throw new AppError(401, 'UNAUTHORIZED', 'Iniciá sesión');
  return r;
}

export async function requireReseller(req: Request, res: Response, next: NextFunction) {
  const token = readResellerToken(req);
  const session = token ? await findResellerSession(token) : null;
  if (!session) throw new AppError(401, 'UNAUTHORIZED', 'Iniciá sesión');
  const { reseller: r } = session;
  res.locals['reseller'] = {
    ...{ id: r.id, username: r.username, name: r.name },
    mustChangePassword: r.mustChangePassword,
    sessionId: session.id,
  } satisfies AuthReseller;
  next();
}

/** Con la contraseña temporal solo puede ver su cuenta y cambiarla. */
export function requirePasswordChanged(_req: Request, res: Response, next: NextFunction): void {
  if (currentReseller(res).mustChangePassword) {
    throw new AppError(403, 'PASSWORD_CHANGE_REQUIRED', 'Primero cambiá tu contraseña');
  }
  next();
}
