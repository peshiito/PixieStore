import type { JadhClient } from '../../integrations/jadh/jadh.types.js';
import type { JadhProduct } from '../../integrations/jadh/jadh.schemas.js';
import { jadhClient } from '../../integrations/jadh/jadh.factory.js';
import { logger } from '../../lib/logger.js';
import { prisma } from '../../lib/prisma.js';
import { jadhState } from './jadh-balance.js';

interface Mapped {
  id: string;
  jadhProductId: number | null;
  jadhPackageId: number | null;
}

/** Disponible = el paquete existe en JADH, en un producto de recarga por ID, y no está pausado. */
export function availabilityFromCatalog(
  packages: Mapped[],
  products: JadhProduct[],
): Map<string, boolean> {
  const result = new Map<string, boolean>();
  for (const p of packages) {
    const product = products.find((x) => x.product_id === p.jadhProductId);
    const jadhPkg = product?.packages.find((k) => k.package_id === p.jadhPackageId);
    result.set(p.id, Boolean(product?.mode === 'id' && jadhPkg?.available));
  }
  return result;
}

/** Job: marca en la tienda los paquetes que JADH tiene sin stock o pausados. */
export async function syncJadhCatalog(client: JadhClient = jadhClient): Promise<void> {
  const [products, packages] = await Promise.all([
    client.getProducts(),
    prisma.package.findMany({ where: { active: true } }),
  ]);
  const costs = packages
    .map(
      (p) =>
        products
          .find((x) => x.product_id === p.jadhProductId)
          ?.packages.find((k) => k.package_id === p.jadhPackageId)?.price,
    )
    .filter((c): c is number => c !== undefined);
  jadhState.minCost = costs.length ? Math.min(...costs) : null;
  await saveCosts(packages, products);
  for (const [id, available] of availabilityFromCatalog(packages, products)) {
    const current = packages.find((p) => p.id === id);
    if (current?.jadhAvailable === available) continue;
    await prisma.package.update({ where: { id }, data: { jadhAvailable: available } });
    logger.warn({ packageId: id, available }, 'Cambió la disponibilidad de un paquete en JADH');
  }
}

/** Guarda lo que nos cobra JADH por cada paquete (solo en la base; nunca va al repo). */
async function saveCosts(
  packages: (Mapped & { jadhCostUsd: { toString(): string } | null })[],
  products: JadhProduct[],
) {
  for (const p of packages) {
    const price = products
      .find((x) => x.product_id === p.jadhProductId)
      ?.packages.find((k) => k.package_id === p.jadhPackageId)?.price;
    if (price === undefined || Number(p.jadhCostUsd?.toString()) === price) continue;
    await prisma.package.update({ where: { id: p.id }, data: { jadhCostUsd: price } });
  }
}
