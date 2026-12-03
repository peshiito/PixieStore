import { z } from 'zod';

// Variable opcional: vacía en el .env cuenta como ausente.
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === '' ? undefined : v), schema.optional());

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4100),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:5173'),
  /** Cuántos proxies hay delante (Caddy = 1). Sin esto todas las visitas parecen de la misma IP. */
  TRUST_PROXY: z.coerce.number().int().min(0).max(3).default(0),
  DATABASE_URL: z.string().startsWith('mysql://'),
  /** mock = botón "Ya pagué" de prueba. Chytapay llega en la Etapa 4. */
  PAYMENTS_MODE: z.enum(['mock']).default('mock'),
  /** fake = se marca entregado solo a los segundos; jadh = recarga real o simulada con JADH. */
  FULFILLMENT_MODE: z.enum(['fake', 'jadh']).default('fake'),
  /** mock = JADH simulado (no gasta saldo); live = API real. */
  JADH_MODE: z.enum(['mock', 'live']).default('mock'),
  /** Seguro extra: live solo arranca con JADH_LIVE_CONFIRM=si. */
  JADH_LIVE_CONFIRM: optional(z.literal('si')),
  JADH_BASE_URL: z.url().default('https://jadh.co/api/v1'),
  JADH_API_KEY: optional(z.string().startsWith('jadh_')),
  JADH_TIMEOUT_MS: z.coerce.number().int().positive().default(15_000),
});

export type Env = z.infer<typeof envSchema>;

/** Valida variables de entorno. Si falta o sobra algo inválido, la app no arranca. */
export function parseEnv(source: NodeJS.ProcessEnv): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const fields = result.error.issues.map((i) => i.path.join('.')).join(', ');
    throw new Error(`Variables de entorno inválidas: ${fields}`);
  }
  const data = result.data;
  if (data.JADH_MODE === 'live' && !data.JADH_API_KEY) {
    throw new Error('JADH_MODE=live necesita JADH_API_KEY');
  }
  if (data.JADH_MODE === 'live' && data.JADH_LIVE_CONFIRM !== 'si') {
    throw new Error('JADH_MODE=live gasta saldo real: confirmalo con JADH_LIVE_CONFIRM=si');
  }
  return data;
}

export const env = parseEnv(process.env);
