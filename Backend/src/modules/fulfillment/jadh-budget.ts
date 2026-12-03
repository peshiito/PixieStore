/**
 * Presupuesto de llamadas a JADH, por debajo de sus límites por cuenta:
 * 60 solicitudes/min en total y 20 recargas/min. Usamos 50 y 18 para dejar margen.
 */
const WINDOW = 60_000;
const LIMITS = { any: 50, recharge: 18 } as const;
const log: { at: number; kind: 'any' | 'recharge' }[] = [];

export function takeJadhSlot(kind: 'poll' | 'recharge', now = Date.now()): boolean {
  while (log.length && (log[0]?.at ?? now) < now - WINDOW) log.shift();
  if (log.length >= LIMITS.any) return false;
  if (kind === 'recharge' && log.filter((e) => e.kind === 'recharge').length >= LIMITS.recharge) {
    return false;
  }
  log.push({ at: now, kind: kind === 'recharge' ? 'recharge' : 'any' });
  return true;
}

export function resetJadhBudget(): void {
  log.length = 0;
}
