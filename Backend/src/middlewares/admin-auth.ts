import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../shared/errors/app-error.js';
import { effectivePermissions, type Permission } from '../modules/admins/permissions.js';
import { findSession } from '../modules/auth/session.service.js';
import { readSessionToken } from '../modules/auth/session-cookie.js';

export interface AuthAdmin {
  id: number;
  name: string;
  email: string;
  role: 'OWNER' | 'STAFF';
  permissions: Permission[];
  sessionId: number;
}

/** Usuario del panel de este request (lo deja requireSession). */
export function currentAdmin(res: Response): AuthAdmin {
  const admin = res.locals['admin'] as AuthAdmin | undefined;
  if (!admin) throw new AppError(401, 'UNAUTHORIZED', 'Iniciá sesión');
  return admin;
}

export async function requireSession(req: Request, res: Response, next: NextFunction) {
  const token = readSessionToken(req);
  const session = token ? await findSession(token) : null;
  if (!session) throw new AppError(401, 'UNAUTHORIZED', 'Iniciá sesión');
  const { admin } = session;
  res.locals['admin'] = {
    ...{ id: admin.id, name: admin.name, email: admin.email, role: admin.role },
    permissions: effectivePermissions(admin),
    sessionId: session.id,
  } satisfies AuthAdmin;
  next();
}

/** Anti-CSRF: todo lo que modifica exige un header propio (otro sitio no puede mandarlo). */
export function requireCsrfHeader(req: Request, _res: Response, next: NextFunction): void {
  const safe = req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS';
  if (!safe && req.get('x-requested-with') !== 'PixieEze') {
    throw new AppError(403, 'CSRF_HEADER_MISSING', 'Falta el header X-Requested-With');
  }
  next();
}

export const requirePermission =
  (permission: Permission) => (_req: Request, res: Response, next: NextFunction) => {
    if (!currentAdmin(res).permissions.includes(permission)) {
      throw new AppError(403, 'FORBIDDEN', 'No tenés permiso para esto');
    }
    next();
  };

/** Solo el dueño: el equipo y sus permisos. No se puede delegar. */
export function requireOwner(_req: Request, res: Response, next: NextFunction): void {
  if (currentAdmin(res).role !== 'OWNER') {
    throw new AppError(403, 'FORBIDDEN', 'Solo el dueño puede hacer esto');
  }
  next();
}
