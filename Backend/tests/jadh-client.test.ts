import { afterEach, describe, expect, it, vi } from 'vitest';
import { createHttpJadhClient } from '../src/integrations/jadh/jadh.client.js';

const config = { apiKey: 'jadh_test_dummy', baseUrl: 'https://jadh.test/api/v1', timeoutMs: 1000 };
const reply = (status: number, body: unknown) =>
  vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));

afterEach(() => vi.unstubAllGlobals());

describe('cliente HTTP de JADH', () => {
  it('manda la clave en X-API-Key y lee el saldo sin guardar el titular', async () => {
    const fetchMock = reply(200, {
      ok: true,
      user: { user_id: 'X', name: 'Titular', balance: 12.5 },
    });
    vi.stubGlobal('fetch', fetchMock);
    expect(await createHttpJadhClient(config).getBalance()).toBe(12.5);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://jadh.test/api/v1/balance');
    expect((init.headers as Record<string, string>)['X-API-Key']).toBe('jadh_test_dummy');
  });

  it('la recarga siempre lleva nuestro external_order_id y respeta el 202', async () => {
    const fetchMock = reply(202, { ok: true, order: { order_id: 99, status: 'en_cola' } });
    vi.stubGlobal('fetch', fetchMock);
    const res = await createHttpJadhClient(config).recharge({
      productId: 63,
      packageId: 314,
      playerId: '123456789',
      externalOrderId: 'AB790-803-1',
    });
    expect(res).toMatchObject({ httpStatus: 202, order: { order_id: '99', status: 'en_cola' } });
    const body = JSON.parse((fetchMock.mock.calls[0] as [string, RequestInit])[1].body as string);
    expect(body).toEqual({
      product_id: 63,
      package_id: 314,
      player_id: '123456789',
      external_order_id: 'AB790-803-1',
    });
  });

  it('un 402 es "sin saldo" y una caída de red es "network"', async () => {
    vi.stubGlobal('fetch', reply(402, { ok: false, error: 'Saldo insuficiente' }));
    await expect(createHttpJadhClient(config).getBalance()).rejects.toMatchObject({
      kind: 'insufficient_balance',
    });
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')));
    await expect(createHttpJadhClient(config).getBalance()).rejects.toMatchObject({
      kind: 'network',
    });
  });
});
