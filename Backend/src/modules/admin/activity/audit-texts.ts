/** Frases de la auditoría para paquetes y ajustes (funciones puras, las usa audit-labels.ts). */
export type Detail = Record<string, unknown> | null;

export const ars = (n: unknown) => `$ ${Number(n).toLocaleString('es-AR')}`;
/** +$ 500 / −$ 500 */
export const signed = (n: unknown) => `${Number(n) < 0 ? '−' : '+'}${ars(Math.abs(Number(n)))}`;
export const yes = (v: unknown, on: string, off: string) => (v ? on : off);

export function packageText(id: string, d: Detail): string {
  if (!d) return `Editó el paquete de ${id} 💎`;
  if ('priceArs' in d) return `Cambió el precio de ${id} 💎 a ${ars(d['priceArs'])}`;
  if ('resellerPriceArs' in d)
    return d['resellerPriceArs'] === null
      ? `Sacó ${id} 💎 de la lista de revendedores`
      : `Puso ${id} 💎 a ${ars(d['resellerPriceArs'])} para revendedores`;
  if ('active' in d) return `${yes(d['active'], 'Reactivó', 'Pausó')} el paquete de ${id} 💎`;
  if ('popular' in d) return `Marcó ${id} 💎 como "Más pedido"`;
  return `Editó el paquete de ${id} 💎`;
}

export function settingsText(key: string, d: Detail): string {
  switch (key) {
    case 'fulfillment':
      return d?.['mode'] === 'MANUAL' ? 'Pasó las cargas a mano' : 'Prendió las cargas automáticas';
    case 'maintenance':
      return yes(d?.['enabled'], 'Puso la tienda en mantenimiento', 'Sacó el mantenimiento');
    case 'usd_rate':
      return d?.['mode'] === 'manual'
        ? `Fijó el dólar en ${ars(d['manual'])}`
        : 'Puso el dólar automático';
    case 'fees':
      return 'Cambió la comisión de Chytapay';
    case 'watch':
      return 'Cambió la espera antes del mantenimiento automático';
    case 'stock':
      return 'Cambió el aviso de stock bajo';
    case 'resellers':
      return `Cambió la carga mínima de revendedores a ${ars(d?.['minTopupArs'])}`;
    default:
      return `Cambió un ajuste (${key})`;
  }
}
