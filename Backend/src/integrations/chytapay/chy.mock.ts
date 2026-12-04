import { randomUUID } from 'node:crypto';
import { simulatedOutage } from '../simulated-outage.js';
import { ChyError, type ChyClient, type ChyPaymentRequest } from './chy.types.js';

const outage = () => new ChyError('unavailable', 503, 'SIMULATED_OUTAGE');

/**
 * Chytapay simulado (CHYTAPAY_MODE=mock): guarda los cobros en memoria y no cobra nada. Los pagos se
 * simulan con `POST /api/dev/chytapay/simulate`, que manda un aviso firmado igual que el real.
 */
export function createMockChyClient(): ChyClient {
  const requests = new Map<string, ChyPaymentRequest>();
  return {
    mode: 'mock',
    ping: () => (simulatedOutage.chytapay ? Promise.reject(outage()) : Promise.resolve()),
    createCheckout(input) {
      if (simulatedOutage.chytapay) return Promise.reject(outage());
      if (requests.has(input.referenceId)) {
        return Promise.reject(new ChyError('duplicate', 409, 'ReferenceIdAlreadyExists'));
      }
      const pr = { ...input, paymentRequestId: `mock-${randomUUID()}`, state: 'pending' };
      requests.set(input.referenceId, pr);
      return Promise.resolve(pr);
    },
  };
}
