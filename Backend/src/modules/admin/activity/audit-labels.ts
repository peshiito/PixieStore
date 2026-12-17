/**
 * Traduce cada acción de la auditoría (`AdminAction`) a una frase para la pestaña Actividad del equipo
 * (función pura). Una acción que no conoce sale tal cual: nunca se pierde un registro.
 */
export type AuditRow = { action: string; target: string | null; detail: unknown };
export type AuditText = { text: string; href?: string };

import { ars, signed, packageText, settingsText, yes, type Detail } from './audit-texts.js';

const ORDER: Record<string, string> = {
  approve_payment: 'Aprobó el pago del pedido',
  refunded: 'Marcó reembolsado el pedido',
  refunded_balance: 'Devolvió el saldo del pedido',
  retry_recharge: 'Reintentó la recarga del pedido',
  manual_delivery: 'Marcó como cargado a mano el pedido',
  note: 'Dejó una nota en el pedido',
};

const RESELLER: Record<string, (d: Detail) => string> = {
  create: () => 'Creó la cuenta de revendedor',
  update: () => 'Editó los datos de',
  pause: () => 'Pausó la cuenta de',
  resume: () => 'Reanudó la cuenta de',
  password: () => 'Le dio una contraseña nueva a',
  topup: (d) => `Cargó ${ars(d?.['amountArs'])} de saldo a`,
  withdraw: (d) => `Retiró ${ars(d?.['amountArs'])} del saldo de`,
  adjust: (d) => `Ajustó en ${signed(d?.['amountArs'])} el saldo de`,
  binance_credit: (d) => `Acreditó a mano una carga por Binance de ${ars(d?.['amountArs'])} a`,
  binance_reject: () => 'Rechazó una carga por Binance de',
};

/** `names` = nombre de cada revendedor por id (los targets guardan `reseller:<id>`). */
export function describeAction(row: AuditRow, names: Map<number, string> = new Map()): AuditText {
  const [area = '', what = ''] = row.action.split('.');
  const d = row.detail && typeof row.detail === 'object' ? (row.detail as Detail) : null;
  const t = row.target ?? '';
  if (area === 'order' && ORDER[what])
    return { text: `${ORDER[what]} ${t}`, href: `/pedidos/${t}` };
  if (area === 'package')
    return { text: what === 'order' ? 'Cambió el orden de los paquetes' : packageText(t, d) };
  if (area === 'settings') return { text: settingsText(what, d) };
  if (area === 'reseller' && RESELLER[what]) {
    const id = Number(t.replace('reseller:', ''));
    const who = names.get(id) ?? (t.startsWith('reseller:') ? `revendedor #${id}` : t);
    return {
      text: `${RESELLER[what](d)} ${who}`,
      ...(id > 0 && { href: `/revendedores/cuentas/${id}` }),
    };
  }
  if (area === 'review')
    return { text: `${yes(what === 'publish', 'Publicó', 'Ocultó')} una reseña` };
  if (row.action === 'revocation.handled') return { text: 'Resolvió un arrepentimiento' };
  if (row.action === 'team.create') return { text: `Sumó a ${t} al equipo` };
  if (row.action === 'team.update') {
    if (d && 'active' in d) return { text: `${yes(d['active'], 'Reactivó', 'Desactivó')} a ${t}` };
    return { text: `Cambió los permisos de ${t}` };
  }
  return { text: row.target ? `${row.action} · ${row.target}` : row.action };
}
