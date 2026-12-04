import { describe, expect, it } from 'vitest';
import { signatureHeader, verifySignature } from '../src/integrations/chytapay/chy.signature.js';

const SECRET = 'whsec_mock_solo_para_desarrollo_local';

describe('firma de los avisos', () => {
  it('acepta la firma correcta y rechaza una alterada o vieja', () => {
    const raw = Buffer.from('{"a":1}');
    const now = Math.floor(Date.now() / 1000);
    expect(verifySignature(signatureHeader(raw, SECRET, now), raw, SECRET, now)).not.toBeNull();
    expect(
      verifySignature(signatureHeader(raw, SECRET, now), Buffer.from('{"a":2}'), SECRET, now),
    ).toBeNull();
    expect(verifySignature(signatureHeader(raw, SECRET, now - 600), raw, SECRET, now)).toBeNull();
  });
});
