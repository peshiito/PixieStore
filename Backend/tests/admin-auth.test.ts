import type { Request, Response } from 'express';
import { describe, expect, it } from 'vitest';
import { effectivePermissions } from '../src/modules/admins/permissions.js';
import {
  requireCsrfHeader,
  requireOwner,
  requirePermission,
} from '../src/middlewares/admin-auth.js';
import { nextRetryReference } from '../src/modules/admin/order-actions.service.js';

const res = (role: 'OWNER' | 'STAFF', permissions: string[]) =>
  ({
    locals: { admin: { id: 1, name: 'x', email: 'x@x', role, permissions, sessionId: 1 } },
  }) as unknown as Response;
const run = (
  mw: (req: Request, res: Response, next: () => void) => void,
  r: Response,
  req = {},
) => {
  let passed = false;
  mw(req as Request, r, () => (passed = true));
  return passed;
};

describe('permisos del panel', () => {
  it('el dueño tiene todo; un ayudante solo lo suyo (y una clave inventada no da nada)', () => {
    expect(effectivePermissions({ role: 'OWNER', permissions: [] })).toContain('orders.manage');
    expect(
      effectivePermissions({ role: 'STAFF', permissions: ['orders.view', 'hackear.todo'] }),
    ).toEqual(['orders.view']);
  });

  it('un ayudante sin el permiso recibe 403', () => {
    expect(() => run(requirePermission('orders.manage'), res('STAFF', ['orders.view']))).toThrow(
      /permiso/,
    );
    expect(run(requirePermission('orders.view'), res('STAFF', ['orders.view']))).toBe(true);
  });

  it('el equipo lo maneja solo el dueño', () => {
    expect(() => run(requireOwner, res('STAFF', []))).toThrow(/dueño/);
    expect(run(requireOwner, res('OWNER', []))).toBe(true);
  });

  it('lo que modifica exige el header anti-CSRF', () => {
    const post = (h?: string) => ({ method: 'POST', get: () => h }) as unknown as Request;
    expect(() => run(requireCsrfHeader, res('OWNER', []), post())).toThrow(/X-Requested-With/);
    expect(run(requireCsrfHeader, res('OWNER', []), post('PixieEze'))).toBe(true);
    expect(run(requireCsrfHeader, res('OWNER', []), { method: 'GET' })).toBe(true);
  });
});

describe('reintento de una recarga fallida', () => {
  it('cada reintento usa una referencia nueva (con la misma, JADH devolvería la fallida)', () => {
    expect(nextRetryReference('AB790-803-1')).toBe('AB790-803-1-R1');
    expect(nextRetryReference('AB790-803-1-R1')).toBe('AB790-803-1-R2');
  });
});
