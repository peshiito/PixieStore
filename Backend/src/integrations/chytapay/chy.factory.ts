import { env } from '../../config/env.js';
import { createMockChyClient } from './chy.mock.js';
import type { ChyClient } from './chy.types.js';

/** Secreto de los avisos del simulador. Público (está en el código): NUNCA vale en producción. */
const MOCK_WEBHOOK_SECRET = 'whsec_mock_solo_para_desarrollo_local';

const production = () => env.NODE_ENV === 'production';

/** Con qué secreto se verifican los avisos. undefined = no se acepta ninguno. */
export function webhookSecret(): string | undefined {
  if (env.CHYTAPAY_WEBHOOK_SECRET) return env.CHYTAPAY_WEBHOOK_SECRET;
  return env.CHYTAPAY_MODE === 'mock' && !production() ? MOCK_WEBHOOK_SECRET : undefined;
}

/** `livemode` que tienen que traer los avisos: solo `live` recibe eventos reales. */
export const expectedLivemode = () => env.CHYTAPAY_MODE === 'live';

/**
 * Por ahora solo el simulado: sandbox y live necesitan las credenciales del Portal de Ezequiel y la
 * conexión de su cuenta (se copian de StarPage cuando estén). env.ts ya no deja arrancar sin mock.
 */
export const chyClient: ChyClient = createMockChyClient();
