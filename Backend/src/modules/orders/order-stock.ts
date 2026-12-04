import { AppError } from '../../shared/errors/app-error.js';
import { cartCovered } from '../finance/stock.calc.js';
import { refreshStock, sellableStock, stockState } from '../providers/stock-state.js';

interface CartLine {
  packageId: string;
  quantity: number;
  jadhCostUsd: { toString(): string } | null;
}

/**
 * Antes de crear el pedido: el saldo libre de JADH tiene que pagar TODO el carrito (los pedidos sin
 * pagar no reservan nada; con las cargas a mano o sin saldo leído no se frena).
 */
export async function assertStockFor(lines: CartLine[]): Promise<void> {
  await refreshStock();
  if (!stockState.limited) return;
  const cost = (l: CartLine) => (l.jadhCostUsd === null ? null : Number(l.jadhCostUsd.toString()));
  const ok = cartCovered(
    stockState.free,
    lines.map((l) => ({ costUsd: cost(l), qty: l.quantity })),
  );
  if (ok) return;
  // El que falta: uno sin stock propio o, si no, el más caro del carrito.
  const missing =
    lines.find((l) => sellableStock(l.jadhCostUsd) === 0) ??
    [...lines].sort((a, b) => (cost(b) ?? 0) - (cost(a) ?? 0))[0];
  throw new AppError(409, 'PACKAGE_UNAVAILABLE', 'No hay stock suficiente para este pedido', {
    packageId: missing?.packageId,
  });
}
