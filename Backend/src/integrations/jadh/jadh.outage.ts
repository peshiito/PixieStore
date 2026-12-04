import { simulatedOutage } from '../simulated-outage.js';
import { JadhError } from './jadh.errors.js';
import type { JadhClient } from './jadh.types.js';

/** Envuelve el JADH simulado: con la caída simulada prendida, todo falla como si no hubiera red. */
export function withSimulatedOutage(client: JadhClient): JadhClient {
  const guard =
    <A extends unknown[], R>(fn: (...args: A) => Promise<R>) =>
    (...args: A): Promise<R> =>
      simulatedOutage.jadh
        ? Promise.reject(new JadhError('network', 0, 'SIMULATED_OUTAGE', 'JADH simulado caído'))
        : fn(...args);
  return {
    mode: client.mode,
    getBalance: guard(client.getBalance),
    getProducts: guard(client.getProducts),
    verifyName: guard(client.verifyName),
    recharge: guard(client.recharge),
    getOrder: guard(client.getOrder),
  };
}
