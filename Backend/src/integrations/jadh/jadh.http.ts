import type { z } from 'zod';
import { JadhError, classifyJadhError, networkJadhError } from './jadh.errors.js';
import { jadhErrorBodySchema } from './jadh.schemas.js';

export interface JadhHttpConfig {
  baseUrl: string;
  apiKey: string;
  timeoutMs: number;
}

export interface JadhResponse<T> {
  status: number;
  data: T;
}

/** Request a JADH: valida la respuesta y convierte cualquier falla en un JadhError. */
export async function jadhRequest<T>(
  config: JadhHttpConfig,
  method: 'GET' | 'POST',
  path: string,
  schema: z.ZodType<T>,
  body?: unknown,
): Promise<JadhResponse<T>> {
  let res: Response;
  try {
    res = await fetch(`${config.baseUrl}${path}`, {
      method,
      signal: AbortSignal.timeout(config.timeoutMs),
      headers: {
        'X-API-Key': config.apiKey,
        Accept: 'application/json',
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
      },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
  } catch (err) {
    throw networkJadhError(err);
  }
  const json: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const parsed = jadhErrorBodySchema.catch({}).parse(json ?? {});
    throw classifyJadhError(res.status, parsed, res.headers.get('retry-after'));
  }
  const data = schema.safeParse(json);
  if (!data.success) {
    throw new JadhError(
      'unknown_outcome',
      res.status,
      'INVALID_RESPONSE',
      'Respuesta inesperada de JADH',
    );
  }
  return { status: res.status, data: data.data };
}
