/** Cálculo de ganancias (funciones puras: sin base de datos, fáciles de testear). */

type Num = number | { toString(): string } | null | undefined;
const num = (v: Num) => (v === null || v === undefined ? null : Number(v.toString()));

export interface UnitCostInput {
  status: string;
  /** Revendedor: se le devolvió el saldo de esta recarga (no cuenta como venta). */
  refundedAt?: Date | null;
  costUsd: Num;
  usdRate: Num;
  manualCostArs: number | null;
}

/** Estados en los que JADH ya descontó (o va a descontar) la recarga del saldo. */
const CHARGED = new Set(['SENDING', 'PROCESSING', 'REVIEW', 'COMPLETED']);

/**
 * Costo en pesos de una recarga. Fallida = 0 (JADH la reembolsa sola); en cola = 0 (todavía no se
 * mandó). `known: false` = no hay costo o dólar guardado (la ganancia del pedido es aproximada).
 */
export function unitCostArs(u: UnitCostInput): { ars: number; known: boolean } {
  if (u.status === 'MANUAL') return { ars: u.manualCostArs ?? 0, known: u.manualCostArs !== null };
  if (!CHARGED.has(u.status)) return { ars: 0, known: true };
  const cost = num(u.costUsd);
  const rate = num(u.usdRate);
  if (cost === null || rate === null) return { ars: 0, known: false };
  return { ars: Math.round(cost * rate), known: true };
}

export interface OrderProfitInput {
  totalArs: number;
  feeArs: number;
  refundedAt: Date | null;
  units: UnitCostInput[];
}

/** Ganancia = venta − comisión de Chytapay − costo de las recargas. Devuelto = sin venta. */
export function orderProfit(o: OrderProfitInput) {
  const costs = o.units.map(unitCostArs);
  // Revendedor: se devuelve por recarga (puede quedar una parte vendida). Tienda: todo o nada.
  const back = o.units.filter((u) => u.refundedAt).length;
  const revenue = back
    ? o.totalArs - Math.round((o.totalArs * back) / o.units.length)
    : o.refundedAt
      ? 0
      : o.totalArs;
  const cost = costs.reduce((s, c) => s + c.ars, 0);
  return {
    revenue,
    fee: o.feeArs,
    cost,
    profit: revenue - o.feeArs - cost,
    complete: costs.every((c) => c.known),
  };
}

/** Lo que deja un paquete al precio actual (para la tabla de precios). null = falta costo o dólar. */
export function packageMargin(
  priceArs: number,
  costUsd: Num,
  usdRate: number | null,
  fees: { chytapayPercent: number; chytapayFixedArs: number },
) {
  const fee = Math.round((priceArs * fees.chytapayPercent) / 100 + fees.chytapayFixedArs);
  const cost = num(costUsd);
  if (cost === null || usdRate === null) return { fee, costArs: null, profit: null, margin: null };
  const costArs = Math.round(cost * usdRate);
  const profit = priceArs - fee - costArs;
  return {
    fee,
    costArs,
    profit,
    margin: priceArs ? Math.round((profit / priceArs) * 1000) / 10 : 0,
  };
}

/** Precio (redondeado hacia arriba a $100) que deja el margen pedido, después de la comisión. */
export function priceForMargin(
  costArs: number,
  marginPct: number,
  fees: { chytapayPercent: number; chytapayFixedArs: number },
) {
  const share = 1 - marginPct / 100 - fees.chytapayPercent / 100;
  if (share <= 0) return null;
  return Math.ceil((costArs + fees.chytapayFixedArs) / share / 100) * 100;
}
