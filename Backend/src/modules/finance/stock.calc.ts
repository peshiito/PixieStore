/**
 * Stock según el saldo de JADH (funciones puras). El saldo es uno solo para todos los paquetes:
 * "stock" de un paquete = cuántas recargas de ESE paquete paga el saldo libre si se comprara solo ese.
 * `null` = no se sabe (sin saldo leído o sin costo guardado): en ese caso NUNCA se bloquea la venta.
 */

/** Saldo libre = saldo − lo reservado por pedidos pagos que todavía no salieron a JADH. */
export function freeBalance(balance: number | null, reserved: number): number | null {
  return balance === null ? null : Math.max(0, balance - reserved);
}

export function packageStock(free: number | null, costUsd: number | null): number | null {
  if (free === null || costUsd === null || costUsd <= 0) return null;
  // Redondeo a centavos de dólar para que 1.00 / 0.10 no dé 9 por error de coma flotante.
  return Math.floor(Math.round((free / costUsd) * 100) / 100);
}

/** ¿El saldo libre paga todo el carrito? Lo que no tiene costo conocido no cuenta. */
export function cartCovered(free: number | null, lines: { costUsd: number | null; qty: number }[]) {
  if (free === null) return true;
  const cost = lines.reduce((s, l) => s + (l.costUsd ?? 0) * l.qty, 0);
  return Math.round(cost * 100) <= Math.round(free * 100);
}

/** Stock bajo: el saldo cubre menos recargas del paquete más vendido que el umbral (0 = apagado). */
export function lowStock(covers: number | null, threshold: number): boolean {
  return threshold > 0 && covers !== null && covers < threshold;
}
