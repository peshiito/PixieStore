import { env } from '../config/env.js';
import { scheduleJob } from '../lib/scheduler.js';
import { deliverFakeOrders } from '../modules/fulfillment/fake-fulfillment.js';
import { kickJadhFulfillment } from '../modules/fulfillment/jadh-fulfillment.js';
import { onOrderPaid } from '../modules/fulfillment/fulfillment-trigger.js';
import { syncJadhCatalog } from '../modules/providers/jadh-catalog.js';
import { expireOverdueOrders } from '../modules/payments/expiry.service.js';
import { refreshJadhBalance } from '../modules/providers/jadh-balance.js';
import { refreshUsdRate } from '../modules/finance/usd-rate.js';
import { refreshChyHealth } from '../modules/payments/chy-health.js';
import { watchStore } from '../modules/maintenance/store-watch.js';
import { refreshStock } from '../modules/providers/stock-state.js';
import { reconcileResellerWallets } from '../modules/resellers/wallet/wallet-reconcile.js';
import { sweepResellerRefunds } from '../modules/resellers/orders/reseller-refund.js';
import { matchPendingTopups } from '../modules/resellers/topups/topup-matcher.js';
import { syncBinanceKeys } from '../modules/resellers/topups/binance-keys.js';

/** Arranca los jobs en segundo plano. Devuelve una función para detenerlos. */
export function startJobs(): () => void {
  const stops = [
    // Pedidos que no se pagaron a tiempo (más la gracia) → VENCIDO.
    scheduleJob('order-expiry', 60_000, () => expireOverdueOrders()),
    // JADH: paquetes sin stock o pausados (15 min) y saldo (1 min). Simulado con JADH_MODE=mock.
    // Después de cada lectura se recalcula el stock según el saldo libre.
    scheduleJob('jadh-catalog', 15 * 60_000, () => syncJadhCatalog().then(refreshStock)),
    scheduleJob('jadh-balance', 60_000, () => refreshJadhBalance().then(refreshStock)),
    // Un pedido pagado reserva saldo: el stock baja al toque.
    onOrderPaid(() => void refreshStock().catch(() => undefined)),
    // Dólar automático (USDT en Binance P2P) para pasar los costos a pesos.
    scheduleJob('usd-rate', 10 * 60_000, () => refreshUsdRate()),
    // ¿Chytapay responde? y mantenimiento automático si JADH o Chytapay están caídos unos minutos.
    scheduleJob('chytapay-health', 60_000, () => refreshChyHealth()),
    scheduleJob('store-watch', 60_000, () => watchStore(), false),
    // Control diario: el saldo de cada revendedor = la suma de sus movimientos.
    // Compras de revendedores que fallaron y todavía no tienen el saldo devuelto.
    scheduleJob('reseller-refunds', 5 * 60_000, () => sweepResellerRefunds()),
    // Cargas de saldo por Binance que esperan: se buscan en el Binance de Ezequiel (solo lectura).
    scheduleJob('binance-keys', 24 * 60 * 60_000, () => syncBinanceKeys()),
    scheduleJob('reseller-topups', 30_000, () => matchPendingTopups()),
    scheduleJob('reseller-reconcile', 24 * 60 * 60_000, () => reconcileResellerWallets()),
    ...(env.FULFILLMENT_MODE === 'fake'
      ? [scheduleJob('fake-fulfillment', 2000, () => deliverFakeOrders())]
      : [
          // Recarga automática con JADH (real o simulado según JADH_MODE).
          scheduleJob('jadh-fulfillment', 5000, () => kickJadhFulfillment()),
          // Al pagarse un pedido no se espera al próximo ciclo.
          onOrderPaid(() => void kickJadhFulfillment().catch(() => undefined)),
        ]),
  ];
  return () => stops.forEach((stop) => stop());
}
