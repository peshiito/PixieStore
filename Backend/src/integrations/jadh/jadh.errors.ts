/** Qué hacer ante el error (se decide por el código HTTP y el código de JADH, nunca por el texto). */
export type JadhErrorKind =
  | 'auth' // 401/403: clave mala o cuenta bloqueada. No reintentar.
  | 'insufficient_balance' // 402: falta saldo (contando la cola). Esperar a que carguen.
  | 'rate_limited' // 429: esperar Retry-After.
  | 'not_found' // 404
  | 'invalid' // 400/422: datos que JADH no acepta (ID inválido, paquete pausado…).
  | 'server' // 5xx
  | 'network' // sin respuesta: la orden PUDO haber entrado → reintentar con el mismo external_order_id.
  | 'unknown_outcome'; // respuesta rara: no sabemos si entró → consultar, nunca crear otra.

export class JadhError extends Error {
  constructor(
    public readonly kind: JadhErrorKind,
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly retryAfterSec?: number,
  ) {
    super(message);
    this.name = 'JadhError';
  }
}

export function classifyJadhError(
  status: number,
  body: { error?: string; error_code?: string; code?: string },
  retryAfter: string | null,
): JadhError {
  const code = body.error_code ?? body.code ?? `HTTP_${status}`;
  const msg = body.error ?? `JADH respondió ${status}`;
  const wait = retryAfter ? Number(retryAfter) : undefined;
  if (status === 401 || status === 403) return new JadhError('auth', status, code, msg);
  if (status === 402) return new JadhError('insufficient_balance', status, code, msg);
  if (status === 429) return new JadhError('rate_limited', status, code, msg, wait);
  if (status === 404) return new JadhError('not_found', status, code, msg);
  if (status >= 500) return new JadhError('server', status, code, msg);
  return new JadhError('invalid', status, code, msg);
}

export function networkJadhError(err: unknown): JadhError {
  const timeout = err instanceof Error && err.name === 'TimeoutError';
  return new JadhError('network', 0, timeout ? 'TIMEOUT' : 'NETWORK', 'Sin respuesta de JADH');
}
