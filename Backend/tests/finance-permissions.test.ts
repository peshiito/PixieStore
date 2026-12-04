import type { Request, Response } from 'express';
import { describe, expect, it } from 'vitest';
import { requirePermission } from '../src/middlewares/admin-auth.js';
import { effectivePermissions, STAFF_DEFAULTS } from '../src/modules/admins/permissions.js';

const res = (permissions: string[]) =>
  ({
    locals: { admin: { id: 2, name: 'x', email: 'x@x', role: 'STAFF', permissions, sessionId: 1 } },
  }) as unknown as Response;

describe('permisos de finanzas y de la tienda', () => {
  it('un ayudante nuevo no ve costos ni ganancias, ni toca mantenimiento o cargas', () => {
    expect(STAFF_DEFAULTS).not.toContain('finance.view');
    expect(STAFF_DEFAULTS).not.toContain('store.manage');
    expect(() =>
      requirePermission('finance.view')({} as Request, res(STAFF_DEFAULTS), () => undefined),
    ).toThrow(expect.objectContaining({ status: 403 }));
  });

  it('el dueño tiene los dos; a un ayudante se le pueden dar', () => {
    const owner = effectivePermissions({ role: 'OWNER', permissions: [] });
    expect(owner).toEqual(expect.arrayContaining(['finance.view', 'store.manage']));
    expect(effectivePermissions({ role: 'STAFF', permissions: ['finance.view'] })).toEqual([
      'finance.view',
    ]);
  });
});
