import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SETTINGS } from '../src/modules/settings/settings.schemas.js';

const saved = new Map<string, unknown>();
vi.mock('../src/modules/settings/settings.store.js', () => ({
  readSetting: (key: keyof typeof SETTINGS) =>
    Promise.resolve(SETTINGS[key].parse(saved.get(key) ?? {})),
  writeSetting: (key: string, value: unknown) => {
    saved.set(key, value);
    return Promise.resolve(value);
  },
}));
const m = await import('../src/modules/maintenance/maintenance.js');

beforeEach(() => saved.clear());

describe('ajustes de la tienda', () => {
  it('sin nada guardado: cargas automáticas, tienda abierta, dólar automático, sin comisión, 3 min', () => {
    expect(SETTINGS.fulfillment.parse({})).toEqual({ mode: 'AUTO' });
    expect(SETTINGS.maintenance.parse({}).enabled).toBe(false);
    expect(SETTINGS.usd_rate.parse({}).mode).toBe('auto');
    expect(SETTINGS.fees.parse({})).toEqual({ chytapayPercent: 0, chytapayFixedArs: 0 });
    expect(SETTINGS.watch.parse({}).downMinutes).toBe(3);
  });

  it('rechaza valores fuera de rango (comisión de 90 %, esperar 1 hora)', () => {
    expect(SETTINGS.fees.safeParse({ chytapayPercent: 90 }).success).toBe(false);
    expect(SETTINGS.watch.safeParse({ downMinutes: 60 }).success).toBe(false);
  });
});

describe('mantenimiento', () => {
  it('a mano: corta los pedidos nuevos con 503 y la tienda ve el mensaje', async () => {
    await m.setManualMaintenance(true, 'Volvemos a las 20 h');
    await expect(m.assertOpen()).rejects.toMatchObject({ status: 503, code: 'MAINTENANCE' });
    expect(await m.publicMaintenance()).toEqual({ on: true, message: 'Volvemos a las 20 h' });
    const s = await m.getMaintenance();
    expect(s.auto).toBe(false);
  });

  it('automático: guarda el motivo; al apagarse la tienda vuelve a vender', async () => {
    await m.setAutoMaintenance('jadh_down');
    expect(await m.getMaintenance()).toMatchObject({
      enabled: true,
      auto: true,
      reason: 'jadh_down',
    });
    await m.setAutoMaintenance(null);
    await expect(m.assertOpen()).resolves.toBeUndefined();
  });
});
