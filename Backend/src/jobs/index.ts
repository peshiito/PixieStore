import { env } from '../config/env.js';
import { scheduleJob } from '../lib/scheduler.js';
import { deliverFakeOrders } from '../modules/fulfillment/fake-fulfillment.js';

/** Arranca los jobs en segundo plano. Devuelve una función para detenerlos. */
export function startJobs(): () => void {
  const stops = [
    ...(env.FULFILLMENT_MODE === 'fake'
      ? [scheduleJob('fake-fulfillment', 2000, () => deliverFakeOrders())]
      : []),
  ];
  return () => stops.forEach((stop) => stop());
}
