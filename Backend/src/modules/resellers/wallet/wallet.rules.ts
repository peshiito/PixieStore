/** Reglas puras de la billetera (testeadas sin base). */

export type Direction = 'in' | 'out';

/** Saldo después del movimiento, o null si no alcanza (el saldo nunca queda negativo). */
export function nextBalance(balance: number, amount: number, direction: Direction): number | null {
  if (!Number.isInteger(amount) || amount <= 0) throw new Error('Monto inválido');
  if (direction === 'in') return balance + amount;
  return balance >= amount ? balance - amount : null;
}

/** Cuentas cuyo saldo guardado no es la suma de sus movimientos (no debería pasar nunca). */
export function walletMismatches(
  balances: { id: number; balanceArs: number }[],
  sums: Map<number, number>,
): { id: number; balanceArs: number; movementsArs: number }[] {
  return balances
    .map((r) => ({ ...r, movementsArs: sums.get(r.id) ?? 0 }))
    .filter((r) => r.balanceArs !== r.movementsArs);
}

/** Referencia en USDT del saldo en pesos (solo para mostrar). */
export const usdtReference = (ars: number, rate: number | null) =>
  rate && rate > 0 ? Math.floor((ars / rate) * 100) / 100 : null;
