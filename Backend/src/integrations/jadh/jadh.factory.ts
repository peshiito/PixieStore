import { env } from '../../config/env.js';
import { createHttpJadhClient } from './jadh.client.js';
import { createMockJadhClient } from './jadh.mock.js';
import { withSimulatedOutage } from './jadh.outage.js';
import type { JadhClient, JadhMode } from './jadh.types.js';

interface FactoryInput {
  mode: JadhMode;
  liveConfirmed: boolean;
  apiKey?: string | undefined;
  baseUrl: string;
  timeoutMs: number;
}

/** Elige la implementación. live solo con clave y confirmación explícita (gasta saldo real). */
export function buildJadhClient(input: FactoryInput): JadhClient {
  if (input.mode === 'mock') return withSimulatedOutage(createMockJadhClient());
  if (!input.apiKey || !input.liveConfirmed) {
    throw new Error('JADH live necesita JADH_API_KEY y JADH_LIVE_CONFIRM=si');
  }
  return createHttpJadhClient({
    apiKey: input.apiKey,
    baseUrl: input.baseUrl,
    timeoutMs: input.timeoutMs,
  });
}

export const jadhClient: JadhClient = buildJadhClient({
  mode: env.JADH_MODE,
  liveConfirmed: env.JADH_LIVE_CONFIRM === 'si',
  apiKey: env.JADH_API_KEY,
  baseUrl: env.JADH_BASE_URL,
  timeoutMs: env.JADH_TIMEOUT_MS,
});
