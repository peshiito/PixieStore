import { env } from '../config/env.js';
import { scheduleJob } from '../lib/scheduler.js';
import { deliverFakeOrders } from '../modules/fulfillment/fake-fulfillment.js';
import { syncJadhCatalog } from '../modules/providers/jadh-catalog.js';
import { refreshJadhBalance } from '../modules/providers/jadh-balance.js';

/** Arranca los jobs en segundo plano. Devuelve una función para detenerlos. */
export function startJobs(): () => void {
  const stops = [
    // JADH: paquetes sin stock o pausados (15 min) y saldo (1 min). Simulado con JADH_MODE=mock.
    scheduleJob('jadh-catalog', 15 * 60_000, () => syncJadhCatalog()),
    scheduleJob('jadh-balance', 60_000, () => refreshJadhBalance()),
    ...(env.FULFILLMENT_MODE === 'fake'
      ? [scheduleJob('fake-fulfillment', 2000, () => deliverFakeOrders())]
      : []),
  ];
  return () => stops.forEach((stop) => stop());
}
