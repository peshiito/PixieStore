import { z } from 'zod';
import { logger } from '../../lib/logger.js';
import { readSetting, writeSetting } from '../settings/settings.store.js';

/**
 * Dólar para pasar a pesos lo que cobra JADH. Automático: precio de COMPRA del USDT en Binance P2P
 * (CriptoYa); si no responde, el dólar cripto de dolarapi. APIs públicas, sin clave y sin mandar datos.
 */
const SOURCES = [
  {
    name: 'Binance P2P (CriptoYa)',
    url: 'https://criptoya.com/api/binancep2p/USDT/ARS/1',
    pick: (b: unknown) => z.object({ ask: z.number() }).parse(b).ask,
  },
  {
    name: 'Dólar cripto (dolarapi)',
    url: 'https://dolarapi.com/v1/dolares/cripto',
    pick: (b: unknown) => z.object({ venta: z.number() }).parse(b).venta,
  },
];

/** Un valor absurdo (API rota) nunca se usa para calcular ganancias. */
export const saneRate = (v: number) => Number.isFinite(v) && v >= 100 && v <= 100_000;

type Fetcher = (url: string) => Promise<unknown>;
const httpGet: Fetcher = async (url) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
};

export async function fetchUsdRate(get: Fetcher = httpGet) {
  for (const s of SOURCES) {
    try {
      const value = s.pick(await get(s.url));
      if (saneRate(value)) return { value, source: s.name, at: new Date().toISOString() };
    } catch (err) {
      logger.warn({ source: s.name, err: String(err) }, 'No se pudo leer la cotización');
    }
  }
  return null;
}

/** Job (10 min): actualiza el dólar automático. Si ninguna fuente responde, queda el último. */
export async function refreshUsdRate(get?: Fetcher): Promise<void> {
  const auto = await fetchUsdRate(get);
  if (!auto) return;
  const current = await readSetting('usd_rate');
  await writeSetting('usd_rate', { ...current, auto });
}

export interface UsdRate {
  value: number;
  mode: 'auto' | 'manual';
  source: string;
  at: string | null;
}

/** El dólar que se usa ahora (manual si Ezequiel lo fijó; si no, el automático). null = sin datos. */
export async function currentUsdRate(): Promise<UsdRate | null> {
  const s = await readSetting('usd_rate');
  if (s.mode === 'manual' && s.manual) {
    return { value: s.manual, mode: 'manual', source: 'Cargado a mano', at: null };
  }
  return s.auto
    ? { value: s.auto.value, mode: 'auto', source: s.auto.source, at: s.auto.at }
    : null;
}
