import type { Request, Response } from 'express';
import { describe, expect, it } from 'vitest';
import {
  afterFailure,
  isLocked,
  MAX_RESELLER_FAILS,
} from '../src/modules/resellers/accounts/reseller-lock.js';
import { requirePasswordChanged } from '../src/modules/resellers/accounts/reseller.middleware.js';
import { resellerLoginSchema } from '../src/modules/resellers/reseller.schemas.js';
import { createResellerSchema } from '../src/modules/resellers/reseller-admin.schemas.js';
import { tempPassword } from '../src/modules/resellers/temp-password.js';
import { effectivePermissions, STAFF_DEFAULTS } from '../src/modules/admins/permissions.js';

const t0 = new Date('2026-12-08T12:00:00Z');
const later = (min: number) => new Date(t0.getTime() + min * 60_000);

describe('bloqueo de la cuenta del revendedor', () => {
  it('bloquea 15 min al llegar al tope dentro de la ventana', () => {
    let s = { failedLogins: 0, failWindowAt: null as Date | null };
    let last = afterFailure(s, t0);
    for (let i = 1; i < MAX_RESELLER_FAILS; i++) {
      s = { failedLogins: last.failedLogins, failWindowAt: last.failWindowAt };
      last = afterFailure(s, later(i * 0.5));
    }
    expect(last.lockedUntil).not.toBeNull();
    expect(isLocked(last.lockedUntil, later(10))).toBe(true);
    expect(isLocked(last.lockedUntil, later(30))).toBe(false);
  });

  it('pasada la ventana, el contador vuelve a empezar', () => {
    const out = afterFailure({ failedLogins: 9, failWindowAt: t0 }, later(16));
    expect(out).toMatchObject({ failedLogins: 1, lockedUntil: null });
  });
});

describe('contraseña temporal', () => {
  it('con la temporal no puede usar nada más que su cuenta', () => {
    const res = (must: boolean) =>
      ({ locals: { reseller: { id: 1, mustChangePassword: must } } }) as unknown as Response;
    let passed = false;
    expect(() => requirePasswordChanged({} as Request, res(true), () => (passed = true))).toThrow(
      /cambiá tu contraseña/,
    );
    requirePasswordChanged({} as Request, res(false), () => (passed = true));
    expect(passed).toBe(true);
  });

  it('se genera sin letras confusas y con 12 caracteres', () => {
    const p = tempPassword();
    expect(p).toHaveLength(12);
    expect(p).not.toMatch(/[0O1lI]/);
  });
});

describe('datos de la cuenta', () => {
  it('el usuario se normaliza y se valida', () => {
    const ok = createResellerSchema.parse({
      username: 'Juan.Rev',
      name: 'Juan',
      whatsapp: '1155556666',
    });
    expect(ok.username).toBe('juan.rev');
    expect(() =>
      createResellerSchema.parse({ username: 'a b', name: 'x', whatsapp: '1155556666' }),
    ).toThrow();
    expect(resellerLoginSchema.parse({ login: ' JUAN@MAIL.COM ', password: 'x' }).login).toBe(
      'juan@mail.com',
    );
  });

  it('ningún ayudante tiene permisos de revendedores por defecto; el dueño sí', () => {
    expect(STAFF_DEFAULTS.some((p) => p.startsWith('resellers.'))).toBe(false);
    expect(effectivePermissions({ role: 'OWNER', permissions: [] })).toContain('resellers.balance');
  });
});
