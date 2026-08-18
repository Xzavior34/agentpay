import { describe, it, expect } from 'vitest';
import { createPaymentRequirement } from '../lib/gateway/requirements';
import { encodeRequirementToken, decodeRequirementToken } from '../lib/gateway/requirement-token';

describe('signed requirement tokens', () => {
  it('round-trips an issued requirement exactly', () => {
    const r = createPaymentRequirement({ amount: '0.001', currency: 'SOL', resource: 'market-intelligence' });
    const decoded = decodeRequirementToken(encodeRequirementToken(r));

    expect(decoded.ok).toBe(true);
    if (decoded.ok) expect(decoded.requirement).toEqual(r);
  });

  it('rejects a token whose payload was tampered with', () => {
    const r = createPaymentRequirement({ amount: '0.005', currency: 'SOL' });
    const [version, payload, sig] = encodeRequirementToken(r).split('.');

    // Attacker rewrites the price to something cheaper and re-encodes the payload.
    const tampered = { ...JSON.parse(Buffer.from(payload, 'base64url').toString()), price: { ...r.price, amount: '0.000001' } };
    const forged = `${version}.${Buffer.from(JSON.stringify(tampered)).toString('base64url')}.${sig}`;

    const decoded = decodeRequirementToken(forged);
    expect(decoded.ok).toBe(false);
    if (!decoded.ok) expect(decoded.error).toMatch(/signature is invalid/);
  });

  it('rejects a forged signature, a bad version and structural garbage', () => {
    const r = createPaymentRequirement({ amount: '0.001', currency: 'SOL' });
    const [, payload] = encodeRequirementToken(r).split('.');

    expect(decodeRequirementToken(`v1.${payload}.AAAA`).ok).toBe(false);
    expect(decodeRequirementToken(`v9.${payload}.AAAA`).ok).toBe(false);
    expect(decodeRequirementToken('nonsense').ok).toBe(false);
    expect(decodeRequirementToken('').ok).toBe(false);
  });
});
