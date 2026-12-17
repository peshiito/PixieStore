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
  /** mock = Chytapay simulado (no cobra nada). sandbox/live necesitan las credenciales del Portal. */
  CHYTAPAY_MODE: z.enum(['mock', 'sandbox', 'live']).default('mock'),
  /** Secreto de los avisos (whsec_). En mock se usa uno de prueba que nunca vale en producción. */
  CHYTAPAY_WEBHOOK_SECRET: optional(z.string().startsWith('whsec_')),
  /** Minutos para pagar un pedido y minutos de gracia antes de darlo por vencido. */
  ORDER_PAY_MINUTES: z.coerce.number().int().min(3).max(60).default(15),
  ORDER_GRACE_MINUTES: z.coerce.number().int().min(0).max(60).default(15),
  /** fake = se marca entregado solo a los segundos; jadh = recarga real o simulada con JADH. */
  FULFILLMENT_MODE: z.enum(['fake', 'jadh']).default('fake'),
  /** mock = JADH simulado (no gasta saldo); live = API real. */
  JADH_MODE: z.enum(['mock', 'live']).default('mock'),
  /** Seguro extra: live solo arranca con JADH_LIVE_CONFIRM=si. */
  JADH_LIVE_CONFIRM: optional(z.literal('si')),
  JADH_BASE_URL: z.url().default('https://jadh.co/api/v1'),
  JADH_API_KEY: optional(z.string().startsWith('jadh_')),
  JADH_TIMEOUT_MS: z.coerce.number().int().positive().default(15_000),
  /** Carpeta de archivos subidos (fotos de reseñas). Fuera del repo. */
  UPLOADS_DIR: z.string().min(1).default('uploads'),
  /**
   * Binance de Ezequiel, SOLO para leer el historial y encontrar las cargas de saldo de revendedores.
   * off = no se busca (las cargas quedan para revisar a mano); mock = simulado; live = real (solo
   * producción, con una clave de SOLO LECTURA restringida a la IP del servidor).
   */
  BINANCE_MODE: z.enum(['off', 'mock', 'live']).default('off'),
  BINANCE_API_KEY: optional(z.string().regex(/^[A-Za-z0-9]{32,128}$/)),
  BINANCE_API_SECRET: optional(z.string().regex(/^[A-Za-z0-9]{32,128}$/)),
  BINANCE_TIMEOUT_MS: z.coerce.number().int().positive().default(10_000),
  /** si = demo pública para mostrar (todo simulado, sin claves; ver docs/demo-guia.md). */
  DEMO_MODE: optional(z.literal('si')),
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
  if (data.CHYTAPAY_MODE !== 'mock') {
    throw new Error('Chytapay real todavía no está conectado: usar CHYTAPAY_MODE=mock');
  }
  const binanceKeys = data.BINANCE_API_KEY && data.BINANCE_API_SECRET;
  if (data.BINANCE_MODE === 'live' && (data.NODE_ENV !== 'production' || !binanceKeys)) {
    throw new Error('BINANCE_MODE=live necesita NODE_ENV=production y las dos claves');
  }
  if (data.BINANCE_MODE === 'mock' && data.NODE_ENV === 'production') {
    throw new Error('BINANCE_MODE=mock no está permitido en producción');
  }
  if (data.DEMO_MODE && data.BINANCE_MODE === 'live') {
    throw new Error('DEMO_MODE=si no puede usar Binance real');
  }
  if (data.DEMO_MODE && (data.JADH_MODE !== 'mock' || data.JADH_API_KEY)) {
    throw new Error('DEMO_MODE=si exige JADH_MODE=mock y SIN JADH_API_KEY (nunca gastar saldo)');
  }
  return data;
}

export const env = parseEnv(process.env);
