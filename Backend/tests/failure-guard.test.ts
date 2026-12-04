import { describe, expect, it } from 'vitest';

describe('recargas sin verificar en vuelo', () => {
  it('una por ID (se saltea solo esa); 3 en proceso o 2 en revisión frenan la cola', async () => {
    const m = await import('../src/modules/fulfillment/failure-guard.js');
    expect(m.unverifiedHold(0, 0, 0)).toBe('go');
    expect(m.unverifiedHold(1, 1, 0)).toBe('skip'); // ya hay una para ese ID: las demás siguen
    expect(m.unverifiedHold(0, 3, 0)).toBe('stop'); // 3 sin verificar en proceso
    expect(m.unverifiedHold(0, 0, 2)).toBe('stop'); // 2 sin verificar en revisión de JADH
    // peor caso de fallas posibles, siempre por debajo de las 10 de JADH
    const worst =
      m.MAX_RECENT_FAILURES - 1 + m.MAX_UNVERIFIED_IN_FLIGHT + m.MAX_UNVERIFIED_IN_REVIEW;
    expect(worst).toBeLessThan(10);
  });
});
