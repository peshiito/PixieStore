import type { Request, Response } from 'express';
import { describe, expect, it } from 'vitest';
import {
  isLocked,
  LOCK_MS,
  MAX_RESELLER_FAILS,
  reachedLimit,
} from '../src/modules/resellers/accounts/reseller-lock.js';
import { requirePasswordChanged } from '../src/modules/resellers/accounts/reseller.middleware.js';
import { resellerLoginSchema } from '../src/modules/resellers/reseller.schemas.js';
import { createResellerSchema } from '../src/modules/resellers/reseller-admin.schemas.js';
import { tempPassword } from '../src/modules/resellers/temp-password.js';
import { effectivePermissions, STAFF_DEFAULTS } from '../src/modules/admins/permissions.js';

const t0 = new Date('2026-12-08T12:00:00Z');
const later = (min: number) => new Date(t0.getTime() + min * 60_000);

describe('bloqueo de la cuenta del revendedor', () => {
  it('bloquea al llegar al tope y el bloqueo vence a los 15 min', () => {
    expect(reachedLimit(MAX_RESELLER_FAILS - 1)).toBe(false);
    expect(reachedLimit(MAX_RESELLER_FAILS)).toBe(true);
    const until = new Date(t0.getTime() + LOCK_MS);
    expect(isLocked(until, later(10))).toBe(true);
    expect(isLocked(until, later(16))).toBe(false);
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
