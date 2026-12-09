/** Avisos (no prohíben nada): señales de que un revendedor usa sus precios para otra cosa. */

export const SAME_ID_SHARE = 0.6;
export const MIN_ORDERS = 10;
export const MAX_INVALID = 3;

export interface AbuseOrder {
  resellerId: number;
  playerId: string;
  invalidId: boolean;
}

export interface AbuseFlag {
  resellerId: number;
  kind: 'same_id' | 'store_ids' | 'invalid_ids';
  text: string;
  playerId?: string;
}

const mask = (id: string) => `${id.slice(0, 3)}•••${id.slice(-3)}`;

/**
 * - casi todo a un mismo ID (¿se carga barato a su propia cuenta?);
 * - IDs que también compran en la tienda a precio normal;
 * - varios IDs inexistentes (JADH pausa la cuenta con 10).
 */
export function abuseFlags(orders: AbuseOrder[], storeIds: Set<string>): AbuseFlag[] {
  const by = new Map<number, AbuseOrder[]>();
  for (const o of orders) by.set(o.resellerId, [...(by.get(o.resellerId) ?? []), o]);
  const flags: AbuseFlag[] = [];
  for (const [resellerId, list] of by) {
    const count = new Map<string, number>();
    for (const o of list) count.set(o.playerId, (count.get(o.playerId) ?? 0) + 1);
    const [topId, top] = [...count].sort((a, b) => b[1] - a[1])[0] ?? ['', 0];
    if (list.length >= MIN_ORDERS && top / list.length >= SAME_ID_SHARE) {
      const pct = Math.round((top / list.length) * 100);
      const text = `${pct}% de sus recargas van al ID ${mask(topId)} (${top} de ${list.length})`;
      flags.push({ resellerId, kind: 'same_id', text, playerId: topId });
    }
    const shared = [...count.keys()].filter((id) => storeIds.has(id));
    if (shared.length) {
      const text = `${shared.length} de sus IDs también compran en la tienda a precio normal`;
      flags.push({ resellerId, kind: 'store_ids', text });
    }
    const invalid = list.filter((o) => o.invalidId).length;
    if (invalid >= MAX_INVALID) {
      flags.push({
        resellerId,
        kind: 'invalid_ids',
        text: `${invalid} recargas a IDs que no existen`,
      });
    }
  }
  return flags;
}
