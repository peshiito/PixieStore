import { afterEach, describe, expect, it, vi } from 'vitest';
import { createHttpJadhClient } from '../src/integrations/jadh/jadh.client.js';

const config = { apiKey: 'jadh_test_dummy', baseUrl: 'https://jadh.test/api/v1', timeoutMs: 1000 };
const reply = (status: number, body: unknown) =>
  vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));

afterEach(() => vi.unstubAllGlobals());

describe('verificación de nombre y consulta de orden (rutas reales de JADH)', () => {
  it('manda player_id y product_id; si JADH la tiene apagada tira el error para tomarlo como "no disponible"', async () => {
    const fetchMock = reply(503, {
      ok: false,
      error_code: 'verificacion_no_disponible',
      error: 'apagada',
    });
    vi.stubGlobal('fetch', fetchMock);
    await expect(createHttpJadhClient(config).verifyName(63, '123456789')).rejects.toMatchObject({
      code: 'verificacion_no_disponible',
    });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://jadh.test/api/v1/verify-name');
    expect(JSON.parse(init.body as string)).toEqual({ player_id: '123456789', product_id: 63 });
  });

  it('un ID que no existe da "inválido"; uno que existe, su nick', async () => {
    vi.stubGlobal('fetch', reply(404, { ok: false, error_code: 'jugador_no_encontrado' }));
    expect(await createHttpJadhClient(config).verifyName(63, '1')).toEqual({
      valid: false,
      name: null,
    });
    vi.stubGlobal('fetch', reply(200, { ok: true, name: 'Pepe' }));
    expect(await createHttpJadhClient(config).verifyName(63, '1')).toEqual({
      valid: true,
      name: 'Pepe',
    });
  });

  it('el estado de una orden se consulta en GET /orders/{id}', async () => {
    const fetchMock = reply(200, { ok: true, order: { order_id: 55, status: 'completada' } });
    vi.stubGlobal('fetch', fetchMock);
    expect(await createHttpJadhClient(config).getOrder('55')).toMatchObject({
      order_id: '55',
      status: 'completada',
    });
    expect((fetchMock.mock.calls[0] as [string])[0]).toBe('https://jadh.test/api/v1/orders/55');
  });
});
