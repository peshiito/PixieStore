import { describe, expect, it } from 'vitest';
import { classifyJadhError } from '../src/integrations/jadh/jadh.errors.js';

describe('clasificación de errores de JADH', () => {
  it('decide por el código HTTP, no por el texto', () => {
    expect(classifyJadhError(401, {}, null).kind).toBe('auth');
    expect(classifyJadhError(402, { error: 'cualquier texto' }, null).kind).toBe(
      'insufficient_balance',
    );
    expect(classifyJadhError(404, {}, null).kind).toBe('not_found');
    expect(classifyJadhError(422, {}, null).kind).toBe('invalid');
    expect(classifyJadhError(503, {}, null).kind).toBe('server');
  });

  it('en 429 guarda cuánto esperar', () => {
    const err = classifyJadhError(429, { error_code: 'RATE_LIMIT' }, '12');
    expect(err.kind).toBe('rate_limited');
    expect(err.retryAfterSec).toBe(12);
    expect(err.code).toBe('RATE_LIMIT');
  });
});
