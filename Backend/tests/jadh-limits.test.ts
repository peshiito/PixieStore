import { beforeEach, describe, expect, it } from 'vitest';
import { resetJadhBudget, takeJadhSlot } from '../src/modules/fulfillment/jadh-budget.js';

const now = 1_000_000_000;

describe('presupuesto de llamadas a JADH', () => {
  beforeEach(() => resetJadhBudget());

  it('no pasa de 18 recargas por minuto', () => {
    for (let i = 0; i < 18; i++) expect(takeJadhSlot('recharge', now)).toBe(true);
    expect(takeJadhSlot('recharge', now)).toBe(false);
    expect(takeJadhSlot('poll', now)).toBe(true);
    expect(takeJadhSlot('recharge', now + 61_000)).toBe(true);
  });
});

describe('protección de la cuenta de JADH', () => {
  it('con 5 recargas fallidas en 10 min se pausan las recargas', async () => {
    const { shouldPause, MAX_RECENT_FAILURES } =
      await import('../src/modules/fulfillment/failure-guard.js');
    expect(MAX_RECENT_FAILURES).toBeLessThan(10); // JADH pausa la cuenta con 10
    expect(shouldPause(4)).toBe(false);
    expect(shouldPause(5)).toBe(true);
  });
});
