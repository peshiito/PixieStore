import { describe, expect, it } from 'vitest';
import { parseEnv } from '../src/config/env.js';

const base = { DATABASE_URL: 'mysql://a:b@localhost:1/x' };

describe('configuración de JADH', () => {
  it('por defecto arranca simulado (no gasta saldo)', () => {
    expect(parseEnv(base).JADH_MODE).toBe('mock');
  });

  it('el modo real se niega sin clave o sin la confirmación explícita', () => {
    expect(() => parseEnv({ ...base, JADH_MODE: 'live' })).toThrow(/JADH_API_KEY/);
    expect(() => parseEnv({ ...base, JADH_MODE: 'live', JADH_API_KEY: 'jadh_x' })).toThrow(
      /JADH_LIVE_CONFIRM/,
    );
    const live = parseEnv({
      ...base,
      JADH_MODE: 'live',
      JADH_API_KEY: 'jadh_x',
      JADH_LIVE_CONFIRM: 'si',
    });
    expect(live.JADH_MODE).toBe('live');
  });
});

describe('modo demo', () => {
  it('arranca solo con todo simulado y sin la clave de JADH', () => {
    expect(parseEnv({ ...base, DEMO_MODE: 'si' }).DEMO_MODE).toBe('si');
    expect(() => parseEnv({ ...base, DEMO_MODE: 'si', JADH_API_KEY: 'jadh_x' })).toThrow(
      /DEMO_MODE/,
    );
    expect(() =>
      parseEnv({
        ...base,
        DEMO_MODE: 'si',
        JADH_MODE: 'live',
        JADH_API_KEY: 'jadh_x',
        JADH_LIVE_CONFIRM: 'si',
      }),
    ).toThrow(/DEMO_MODE/);
  });
});
