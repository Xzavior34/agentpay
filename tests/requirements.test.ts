import { describe, it, expect } from 'vitest';
import { PublicKey } from '@solana/web3.js';
import { createPaymentRequirement, createHTTP402Response, build402Headers } from '../lib/gateway/requirements';
import { SOLANA_CONFIG, getMerchantWallet } from '../lib/solana/config';
import { toBaseUnits, fromBaseUnits } from '../lib/solana/amount';

describe('payment requirement generation', () => {
  it('produces a complete, machine-readable SOL requirement', () => {
    const r = createPaymentRequirement({ amount: '0.001', currency: 'SOL', resource: 'market-intelligence' });

    expect(r.scheme).toBe('x402-solana-v1');
    expect(r.network).toBe('solana-devnet');
    expect(r.resource).toBe('market-intelligence');
    expect(r.price).toEqual({ amount: '0.001', currency: 'SOL', mint: SOLANA_CONFIG.mints.SOL_NATIVE, decimals: 9 });
    expect(r.recipient).toBe(getMerchantWallet());
    expect(r.memo).toContain('AgentPay');
    expect(new Date(r.expiresAt).getTime()).toBeGreaterThan(new Date(r.issuedAt).getTime());
  });

  it('uses the Devnet USDC mint and 6 decimals for USDC', () => {
    const r = createPaymentRequirement({ amount: '0.01', currency: 'USDC' });
    expect(r.price.mint).toBe(SOLANA_CONFIG.mints.USDC_DEVNET);
    expect(r.price.decimals).toBe(6);
  });

  it('issues a reference that is a usable Solana public key, unique per request', () => {
    const a = createPaymentRequirement({ amount: '0.001', currency: 'SOL' });
    const b = createPaymentRequirement({ amount: '0.001', currency: 'SOL' });

    expect(() => new PublicKey(a.reference)).not.toThrow();
    expect(a.reference).not.toBe(b.reference);
    expect(a.id).not.toBe(b.id);
  });

  it('rejects an invalid recipient and a non-positive amount', () => {
    expect(() => createPaymentRequirement({ amount: '0.001', recipient: 'not-a-key' })).toThrow(/not a valid Solana public key/);
    expect(() => createPaymentRequirement({ amount: '0' })).toThrow(/positive number/);
    expect(() => createPaymentRequirement({ amount: '-1' })).toThrow(/positive number/);
  });

  it('honours a custom TTL', () => {
    const r = createPaymentRequirement({ amount: '0.001', ttlSeconds: 60 });
    const delta = new Date(r.expiresAt).getTime() - new Date(r.issuedAt).getTime();
    expect(delta).toBe(60_000);
  });
});

describe('HTTP 402 response shape', () => {
  it('carries the requirement, a signed token and client instructions', () => {
    const r = createPaymentRequirement({ amount: '0.001', currency: 'SOL' });
    const payload = createHTTP402Response(r);

    expect(payload.status).toBe(402);
    expect(payload.error).toBe('Payment Required');
    expect(payload.paymentRequirement).toEqual(r);
    expect(payload.requirementToken.split('.')).toHaveLength(3);
    expect(Object.keys(payload.instructions).length).toBeGreaterThan(0);
  });

  it('exposes every X-Payment-* header to browser clients', () => {
    const r = createPaymentRequirement({ amount: '0.001', currency: 'SOL' });
    const token = createHTTP402Response(r).requirementToken;
    const headers = build402Headers(r, token);

    expect(headers['X-Payment-Required']).toBe('true');
    expect(headers['X-Payment-Scheme']).toBe('x402-solana-v1');
    expect(headers['X-Payment-Amount']).toBe('0.001');
    expect(headers['X-Payment-Currency']).toBe('SOL');
    expect(headers['X-Payment-Recipient']).toBe(r.recipient);
    expect(headers['X-Payment-Reference']).toBe(r.reference);
    expect(headers['X-Payment-Requirement-Token']).toBe(token);

    const exposed = headers['Access-Control-Expose-Headers'];
    for (const key of Object.keys(headers)) {
      if (key === 'Access-Control-Expose-Headers') continue;
      expect(exposed).toContain(key);
    }
  });
});

describe('base unit conversion', () => {
  it('converts without floating point drift', () => {
    expect(toBaseUnits('0.001', 9)).toBe(1_000_000n);
    expect(toBaseUnits('0.005', 9)).toBe(5_000_000n);
    expect(toBaseUnits('0.01', 6)).toBe(10_000n);
    expect(toBaseUnits('1', 9)).toBe(1_000_000_000n);
    // 0.1 + 0.2 style drift would break naive float maths here
    expect(toBaseUnits('0.29', 9)).toBe(290_000_000n);
  });

  it('round-trips', () => {
    expect(fromBaseUnits(1_000_000n, 9)).toBe('0.001');
    expect(fromBaseUnits(10_000n, 6)).toBe('0.01');
    expect(fromBaseUnits(1_000_000_000n, 9)).toBe('1');
  });

  it('rejects malformed amounts', () => {
    expect(() => toBaseUnits('abc', 9)).toThrow();
    expect(() => toBaseUnits('-1', 9)).toThrow();
    expect(() => toBaseUnits('1e9', 9)).toThrow();
  });
});
