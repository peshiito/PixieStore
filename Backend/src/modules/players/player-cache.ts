/** Resultado de verificar un ID de jugador. `unavailable` = no se pudo preguntar (no bloquea). */
export type PlayerResult =
  { status: 'valid'; name: string | null } | { status: 'invalid' } | { status: 'unavailable' };

const VALID_TTL = 24 * 3600_000;
const INVALID_TTL = 3600_000;
const cache = new Map<string, { result: PlayerResult; until: number }>();

/** Los IDs ya consultados no se vuelven a preguntar a JADH por un rato. */
export function cachedPlayer(playerId: string, now = Date.now()): PlayerResult | null {
  const hit = cache.get(playerId);
  if (!hit) return null;
  if (hit.until < now) {
    cache.delete(playerId);
    return null;
  }
  return hit.result;
}

export function rememberPlayer(playerId: string, result: PlayerResult, now = Date.now()): void {
  if (result.status === 'unavailable') return;
  if (cache.size > 5000) cache.delete(cache.keys().next().value as string);
  cache.set(playerId, {
    result,
    until: now + (result.status === 'valid' ? VALID_TTL : INVALID_TTL),
  });
}

/** Tope propio de consultas a JADH por minuto, por debajo de su límite (15/min por cuenta). */
const WINDOW = 60_000;
const MAX_PER_MIN = 12;
const calls: number[] = [];

export function takeVerifySlot(now = Date.now()): boolean {
  while (calls.length && (calls[0] as number) < now - WINDOW) calls.shift();
  if (calls.length >= MAX_PER_MIN) return false;
  calls.push(now);
  return true;
}

export function resetPlayerCache(): void {
  cache.clear();
  calls.length = 0;
}
