import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cachedPlayer,
  rememberPlayer,
  resetPlayerCache,
  takeVerifySlot,
} from '../src/modules/players/player-cache.js';

beforeEach(() => resetPlayerCache());

describe('caché de verificación de IDs', () => {
  it('recuerda un ID válido 24 h y uno inválido 1 h', () => {
    const now = 1_000_000;
    rememberPlayer('111', { status: 'valid', name: 'Ana' }, now);
    rememberPlayer('222', { status: 'invalid' }, now);
    expect(cachedPlayer('111', now + 3 * 3600_000)).toEqual({ status: 'valid', name: 'Ana' });
    expect(cachedPlayer('222', now + 2 * 3600_000)).toBeNull();
  });

  it('no guarda un "no disponible" (se vuelve a intentar)', () => {
    rememberPlayer('333', { status: 'unavailable' });
    expect(cachedPlayer('333')).toBeNull();
  });
});

describe('tope de consultas a JADH', () => {
  it('permite 12 por minuto y después espera', () => {
    const now = 5_000_000;
    for (let i = 0; i < 12; i++) expect(takeVerifySlot(now)).toBe(true);
    expect(takeVerifySlot(now)).toBe(false);
    expect(takeVerifySlot(now + 61_000)).toBe(true);
  });
});

vi.mock('../src/lib/prisma.js', () => ({
  prisma: { package: { findFirst: vi.fn().mockResolvedValue({ jadhProductId: 63 }) } },
}));

describe('verificar un ID', () => {
  it('si JADH dice que no verifica este juego devuelve "no verificable" (se recarga con límites)', async () => {
    const { verifyPlayer } = await import('../src/modules/players/players.service.js');
    const { JadhError } = await import('../src/integrations/jadh/jadh.errors.js');
    const client = {
      verifyName: vi
        .fn()
        .mockRejectedValue(new JadhError('server', 503, 'verificacion_no_disponible', 'x')),
    } as never;
    expect(await verifyPlayer('123456789', client)).toEqual({ status: 'unverifiable' });
  });

  it('con el simulador distingue válido e inválido', async () => {
    vi.resetModules(); // el test anterior dejó anotado que la verificación estaba apagada
    const { verifyPlayer } = await import('../src/modules/players/players.service.js');
    const { createMockJadhClient } = await import('../src/integrations/jadh/jadh.mock.js');
    const jadh = createMockJadhClient();
    expect(await verifyPlayer('123456789', jadh)).toEqual({ status: 'valid', name: 'Jugador6789' });
    expect(await verifyPlayer('123456000', jadh)).toEqual({ status: 'invalid' });
  });
});
