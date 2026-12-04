import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../shared/errors/app-error.js';
import { assertStockFor } from './order-stock.js';
import type { CreateOrderInput } from './orders.schemas.js';

export type CartCheck = { ok: true } | { ok: false; packageId: string };

/**
 * La tienda pregunta antes de sumar un paquete al carrito: ¿el saldo libre paga TODO el carrito así?
 * Misma regla que al crear el pedido (que igual vuelve a chequear). Nunca devuelve cuántos quedan.
 */
export async function checkCart(items: CreateOrderInput['items']): Promise<CartCheck> {
  const ids = [...new Set(items.map((i) => i.id))];
  const packages = await prisma.package.findMany({ where: { id: { in: ids } } });
  const lines = [];
  for (const item of items) {
    const p = packages.find((x) => x.id === item.id);
    if (!p || !p.active || !p.jadhAvailable) return { ok: false, packageId: item.id };
    lines.push({ packageId: p.id, quantity: item.qty, jadhCostUsd: p.jadhCostUsd });
  }
  try {
    await assertStockFor(lines);
    return { ok: true };
  } catch (err) {
    if (err instanceof AppError && err.code === 'PACKAGE_UNAVAILABLE') {
      const details = err.details as { packageId?: string } | undefined;
      return { ok: false, packageId: details?.packageId ?? items[0]?.id ?? '' };
    }
    throw err;
  }
}
