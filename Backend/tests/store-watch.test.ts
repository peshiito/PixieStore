import { describe, expect, it } from 'vitest';
import { nextAutoMaintenance } from '../src/modules/maintenance/store-watch.js';
import {
  jadhDownFor,
  jadhState,
  refreshJadhBalance,
} from '../src/modules/providers/jadh-balance.js';
import { createMockJadhClient } from '../src/integrations/jadh/jadh.mock.js';
import { withSimulatedOutage } from '../src/integrations/jadh/jadh.outage.js';
import { simulatedOutage } from '../src/integrations/simulated-outage.js';

const open = { enabled: false, auto: false, reason: null };
const base = { maintenance: open, manualFulfillment: false, jadhDown: false, chytapayDown: false };

describe('mantenimiento automático', () => {
  it('JADH o Chytapay caídos → prende con el motivo; todo bien → no toca nada', () => {
    expect(nextAutoMaintenance({ ...base, jadhDown: true })).toBe('jadh_down');
    expect(nextAutoMaintenance({ ...base, chytapayDown: true })).toBe('chytapay_down');
    expect(nextAutoMaintenance(base)).toBeUndefined();
  });

  it('cuando vuelven, apaga el automático', () => {
    const auto = { enabled: true, auto: true, reason: 'jadh_down' as const };
    expect(nextAutoMaintenance({ ...base, maintenance: auto })).toBeNull();
    expect(nextAutoMaintenance({ ...base, maintenance: auto, jadhDown: true })).toBeUndefined();
  });

  it('nunca toca un mantenimiento puesto a mano', () => {
    const manual = { enabled: true, auto: false, reason: null };
    expect(nextAutoMaintenance({ ...base, maintenance: manual })).toBeUndefined();
    expect(nextAutoMaintenance({ ...base, maintenance: manual, jadhDown: true })).toBeUndefined();
  });

  it('con las cargas a mano, JADH caído no frena la tienda', () => {
    expect(
      nextAutoMaintenance({ ...base, jadhDown: true, manualFulfillment: true }),
    ).toBeUndefined();
  });
});

describe('chequeo de JADH (no tiene /health: se usa el saldo)', () => {
  it('anota desde cuándo falla y cuenta los minutos; al volver se limpia', async () => {
    const client = withSimulatedOutage(createMockJadhClient());
    simulatedOutage.jadh = true;
    await refreshJadhBalance(client);
    const since = jadhState.failingSince?.getTime() ?? 0;
    expect(since).toBeGreaterThan(0);
    expect(jadhDownFor(3, since + 2 * 60_000)).toBe(false);
    expect(jadhDownFor(3, since + 3 * 60_000)).toBe(true);
    simulatedOutage.jadh = false;
    await refreshJadhBalance(client);
    expect(jadhState.failingSince).toBeNull();
    expect(jadhState.balance).toBe(100);
  });
});
