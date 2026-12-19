/* eslint-disable no-console */
/**
 * Revisa la clave de Binance de Ezequiel (SOLO LECTURA, no mueve plata): que funcione, que NO pueda
 * retirar ni operar y que llegue el nombre de quien paga. Uso: npm run binance:check
 */
import { createHttpBinanceClient, sign } from '../src/integrations/binance/binance.http.js';

const apiKey = process.env['BINANCE_API_KEY'] ?? '';
const apiSecret = process.env['BINANCE_API_SECRET'] ?? '';
if (!apiKey || !apiSecret) {
  console.error('Faltan BINANCE_API_KEY y BINANCE_API_SECRET en el .env');
  process.exit(1);
}

const query = `recvWindow=10000&timestamp=${Date.now()}`;
const res = await fetch(
  `https://api.binance.com/sapi/v1/account/apiRestrictions?${query}&signature=${sign(query, apiSecret)}`,
  { headers: { 'X-MBX-APIKEY': apiKey }, signal: AbortSignal.timeout(10_000) },
);
const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
if (!res.ok) {
  console.error(
    `Binance rechazó la clave: ${res.status} (${String(body['code'] ?? 'sin código')})`,
  );
  process.exit(1);
}
// Todo permiso que no sea leer sobra: una clave filtrada no tiene que poder mover nada.
const extra = Object.entries(body)
  .filter(([k, v]) => v === true && /^(enable|permits)/.test(k) && k !== 'enableReading')
  .map(([k]) => k);
console.log(`Lectura: ${body['enableReading'] === true ? 'sí' : 'NO (hay que activarla)'}`);
console.log(`Limitada a la IP del servidor: ${body['ipRestrict'] === true ? 'sí' : 'NO'}`);
console.log(`Permisos de más: ${extra.length ? extra.join(', ') : 'ninguno'}`);

const client = createHttpBinanceClient({ apiKey, apiSecret, timeoutMs: 10_000 });
const rows = await client.payTransactions(Date.now() - 30 * 86_400_000, Date.now());
const income = rows.filter((r) => Number(r.amount) > 0);
const named = income.filter((r) => r.payerName).length;
console.log(
  `Historial de Pay (30 días): ${income.length} cobros, ${named} con nombre de quien pagó`,
);
if (extra.length || body['enableReading'] !== true) process.exit(1);
