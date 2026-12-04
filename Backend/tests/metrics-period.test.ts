import { describe, expect, it } from 'vitest';
import { cutAtSameMoment } from '../src/modules/finance/metrics.calc.js';

describe('métricas: período en curso', () => {
  it('compara hoy hasta ahora con ayer hasta la misma hora', () => {
    const d = (iso: string) => new Date(iso);
    const cur = { start: d('2026-12-04T03:00:00Z'), end: d('2026-12-05T03:00:00Z') };
    const prev = { start: d('2026-12-03T03:00:00Z'), end: d('2026-12-04T03:00:00Z') };
    const cut = cutAtSameMoment(cur, prev, d('2026-12-04T13:00:00Z'));
    expect(cut.end).toEqual(d('2026-12-03T13:00:00Z'));
    expect(cutAtSameMoment(cur, prev, d('2026-12-06T00:00:00Z')).end).toEqual(prev.end);
  });
});
