/* eslint-disable no-console -- script de terminal */
import { createHttpJadhClient } from '../src/integrations/jadh/jadh.client.js';
import { prisma } from '../src/lib/prisma.js';

/**
 * Chequeo REAL de JADH, solo lectura (saldo y catálogo): nunca recarga ni gasta.
 * Uso: npm run jadh:check            (con --precios muestra también los costos; no copiarlos al repo)
 */
const apiKey = process.env['JADH_API_KEY'];
if (!apiKey) throw new Error('Falta JADH_API_KEY en Backend/.env');
const client = createHttpJadhClient({
  apiKey,
  baseUrl: process.env['JADH_BASE_URL'] ?? 'https://jadh.co/api/v1',
  timeoutMs: 15_000,
});
const showPrices = process.argv.includes('--precios');

console.log(`Saldo en JADH: ${await client.getBalance()}`);
const products = await client.getProducts();
const ff = products.filter((p) => /free\s*fire/i.test(p.name));
console.log(
  `\nProductos de Free Fire: ${ff.map((p) => `${p.product_id} ${p.name} (${p.mode})`).join(' · ')}`,
);
console.log('\nPaquetes de la tienda y su equivalente en JADH:');
for (const pkg of await prisma.package.findMany({ orderBy: { sortOrder: 'asc' } })) {
  const product = products.find((p) => p.product_id === pkg.jadhProductId);
  const j = product?.packages.find((k) => k.package_id === pkg.jadhPackageId);
  const state = !j ? 'NO EXISTE en JADH' : j.available ? 'disponible' : 'SIN STOCK / pausado';
  const cost = showPrices && j ? ` · costo ${j.price}` : '';
  console.log(
    `  ${pkg.id.padStart(5)} 💎 → ${product?.name ?? '?'} / ${j?.name ?? '?'}: ${state}${cost}`,
  );
}
await prisma.$disconnect();
