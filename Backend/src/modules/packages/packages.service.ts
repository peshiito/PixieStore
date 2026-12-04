import { prisma } from '../../lib/prisma.js';
import { sellableStock } from '../providers/stock-state.js';

/** Vista pública de un paquete (lo que necesita el frontend; nada del proveedor). */
export interface PackageView {
  id: string;
  amount: number;
  price: number;
  popular: boolean;
  available: boolean;
}

/** Paquetes que se venden, en el orden de la tienda. */
export async function listPackages(): Promise<PackageView[]> {
  const rows = await prisma.package.findMany({
    where: { active: true },
    orderBy: { sortOrder: 'asc' },
  });
  return rows.map((p) => ({
    id: p.id,
    amount: p.diamonds,
    price: p.priceArs,
    popular: p.popular,
    // Sin stock si JADH lo pausó o si el saldo libre no alcanza (el número de stock no se publica).
    available: p.jadhAvailable && sellableStock(p.jadhCostUsd) !== 0,
  }));
}
