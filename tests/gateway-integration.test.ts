import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { PublicKey } from '@solana/web3.js';
import { SOLANA_CONFIG } from '../lib/solana/config';

/**
 * Exercises the real route handler end to end at the HTTP layer, with the
 * Solana RPC stubbed. Everything above the RPC boundary — headers, 402 payload,
 * token verification, requirement/resource binding, replay — is the real code.
 */

const rpcState: { genesisHash: string; status: unknown; tx: unknown } = {
  genesisHash: SOLANA_CONFIG.genesisHashes['solana-devnet'],
  status: { err: null, confirmationStatus: 'confirmed' },
  tx: null,
};

vi.mock('@solana/web3.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@solana/web3.js')>();
  class StubConnection {
    async getGenesisHash() {
      return rpcState.genesisHash;
    }
    async getSignatureStatuses() {
      return { value: [rpcState.status] };
    }
    async getParsedTransaction() {
      return rpcState.tx;
    }
  }
  return { ...actual, Connection: StubConnection };
});

const { GET } = await import('../app/api/demo/market-intelligence/route');
const { store } = await import('../lib/gateway/store');
const { encodeRequirementToken } = await import('../lib/gateway/requirement-token');
const { resetGenesisHashCache } = await import('../lib/solana/verifier');

const ENDPOINT = 'http://localhost:3000/api/demo/market-intelligence';
const SIG = '7'.repeat(64);
const PAYER = '11111111111111111111111111111112';

function request(headers: Record<string, string> = {}) {
  return new NextRequest(ENDPOINT, { headers });
}

function paidTx(recipient: string, lamports: number, reference?: string) {
  const keys = [
    { pubkey: new PublicKey(PAYER), signer: true, writable: true },
    { pubkey: new PublicKey(recipient), signer: false, writable: true },
  ];
  if (reference) keys.push({ pubkey: new PublicKey(reference), signer: false, writable: false });
  return {
    slot: 1,
    blockTime: 1_700_000_000,
    transaction: { message: { accountKeys: keys, instructions: [] } },
    meta: {
      err: null,
      preBalances: [10_000_000_000, 0, 0],
      postBalances: [10_000_000_000 - lamports, lamports, 0],
      preTokenBalances: [],
      postTokenBalances: [],
    },
  };
}

async function get402() {
  const res = await GET(request());
  return { res, body: await res.json() };
}

beforeEach(() => {
  store.resetPaymentState();
  resetGenesisHashCache();
  rpcState.genesisHash = SOLANA_CONFIG.genesisHashes['solana-devnet'];
  rpcState.status = { err: null, confirmationStatus: 'confirmed' };
  rpcState.tx = null;
});

describe('unpaid request', () => {
  it('returns HTTP 402 with machine-readable requirements and headers', async () => {
    const { res, body } = await get402();

    expect(res.status).toBe(402);
    expect(res.headers.get('X-Payment-Required')).toBe('true');
    expect(res.headers.get('X-Payment-Scheme')).toBe('x402-solana-v1');
    expect(res.headers.get('X-Payment-Amount')).toBe('0.001');
    expect(res.headers.get('X-Payment-Currency')).toBe('SOL');
    expect(res.headers.get('X-Payment-Requirement-Token')).toBeTruthy();

    expect(body.paymentRequirement.recipient).toBe(res.headers.get('X-Payment-Recipient'));
    expect(body.paymentRequirement.resource).toBe('market-intelligence');
    expect(body.data).toBeUndefined();
  });

  it('never leaks the protected payload in the 402 body', async () => {
    const { body } = await get402();
    expect(JSON.stringify(body)).not.toContain('marketSentiment');
  });
});

describe('paid request', () => {
  it('returns HTTP 200 and the resource after a verified payment', async () => {
    const { body } = await get402();
    const req = body.paymentRequirement;
    rpcState.tx = paidTx(req.recipient, 1_000_000, req.reference);

    const res = await GET(
      request({
        'x-payment-proof': SIG,
        'x-payment-proof-details': JSON.stringify({ requirementToken: body.requirementToken }),
      })
    );
    const payload = await res.json();

    expect(res.status).toBe(200);
    expect(res.headers.get('X-Payment-Verified')).toBe('true');
    expect(payload.data.marketSentiment).toBeDefined();
    expect(payload.verifiedPayment.signature).toBe(SIG);
  });

  it('rejects a replayed proof on the second request', async () => {
    const first = await get402();
    rpcState.tx = paidTx(first.body.paymentRequirement.recipient, 1_000_000, first.body.paymentRequirement.reference);

    const headers = {
      'x-payment-proof': SIG,
      'x-payment-proof-details': JSON.stringify({ requirementToken: first.body.requirementToken }),
    };

    expect((await GET(request(headers))).status).toBe(200);

    const replay = await GET(request(headers));
    expect(replay.status).toBe(402);
    expect((await replay.json()).code).toBe('SIGNATURE_REPLAYED');
  });
});

describe('malformed and hostile proofs', () => {
  it('rejects a proof with no details header', async () => {
    const res = await GET(request({ 'x-payment-proof': SIG }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('Missing Payment Proof Details');
  });

  it('rejects non-JSON details', async () => {
    const res = await GET(request({ 'x-payment-proof': SIG, 'x-payment-proof-details': 'not json' }));
    expect(res.status).toBe(400);
  });

  it('rejects a signature that is not base58 of the right length', async () => {
    const { body } = await get402();
    const res = await GET(
      request({
        'x-payment-proof': 'too-short',
        'x-payment-proof-details': JSON.stringify({ requirementToken: body.requirementToken }),
      })
    );
    expect(res.status).toBe(400);
    expect((await res.json()).message).toMatch(/base58/);
  });

  it('rejects a requirement token that was not signed by this server', async () => {
    const { body } = await get402();
    const [v, payload] = body.requirementToken.split('.');
    const res = await GET(
      request({
        'x-payment-proof': SIG,
        'x-payment-proof-details': JSON.stringify({ requirementToken: `${v}.${payload}.forged` }),
      })
    );
    expect(res.status).toBe(403);
    expect((await res.json()).message).toMatch(/signature is invalid/);
  });

  it('rejects a client-inflated discount: a token whose price was rewritten', async () => {
    const { body } = await get402();
    const cheap = { ...body.paymentRequirement, price: { ...body.paymentRequirement.price, amount: '0.000000001' } };
    const [v, payload, sig] = body.requirementToken.split('.');
    void payload;
    const forged = `${v}.${Buffer.from(JSON.stringify(cheap)).toString('base64url')}.${sig}`;

    const res = await GET(
      request({ 'x-payment-proof': SIG, 'x-payment-proof-details': JSON.stringify({ requirementToken: forged }) })
    );
    expect(res.status).toBe(403);
  });

  it('rejects a validly signed token issued for a different resource', async () => {
    const { body } = await get402();
    const foreign = encodeRequirementToken({ ...body.paymentRequirement, resource: 'ai-research' });

    const res = await GET(
      request({ 'x-payment-proof': SIG, 'x-payment-proof-details': JSON.stringify({ requirementToken: foreign }) })
    );
    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe('Requirement Mismatch');
  });

  it('rejects a validly signed but expired token', async () => {
    const { body } = await get402();
    const expired = encodeRequirementToken({
      ...body.paymentRequirement,
      expiresAt: new Date(Date.now() - 60_000).toISOString(),
    });
    rpcState.tx = paidTx(body.paymentRequirement.recipient, 1_000_000, body.paymentRequirement.reference);

    const res = await GET(
      request({ 'x-payment-proof': SIG, 'x-payment-proof-details': JSON.stringify({ requirementToken: expired }) })
    );
    expect(res.status).toBe(402);
    expect((await res.json()).code).toBe('REQUIREMENT_EXPIRED');
  });

  it('rejects an underpayment and keeps the resource locked', async () => {
    const { body } = await get402();
    rpcState.tx = paidTx(body.paymentRequirement.recipient, 999_999, body.paymentRequirement.reference);

    const res = await GET(
      request({
        'x-payment-proof': SIG,
        'x-payment-proof-details': JSON.stringify({ requirementToken: body.requirementToken }),
      })
    );
    const payload = await res.json();
    expect(res.status).toBe(402);
    expect(payload.code).toBe('AMOUNT_INSUFFICIENT');
    expect(payload.data).toBeUndefined();
  });

  it('rejects a payment sent to a different recipient', async () => {
    const { body } = await get402();
    rpcState.tx = paidTx('So11111111111111111111111111111111111111112', 1_000_000, body.paymentRequirement.reference);

    const res = await GET(
      request({
        'x-payment-proof': SIG,
        'x-payment-proof-details': JSON.stringify({ requirementToken: body.requirementToken }),
      })
    );
    expect((await res.json()).code).toBe('RECIPIENT_MISMATCH');
  });

  it('rejects an unrelated payment that omits this request reference', async () => {
    const { body } = await get402();
    rpcState.tx = paidTx(body.paymentRequirement.recipient, 1_000_000);

    const res = await GET(
      request({
        'x-payment-proof': SIG,
        'x-payment-proof-details': JSON.stringify({ requirementToken: body.requirementToken }),
      })
    );
    expect((await res.json()).code).toBe('REFERENCE_MISMATCH');
  });

  it('rejects a transaction from the wrong cluster', async () => {
    const { body } = await get402();
    rpcState.genesisHash = SOLANA_CONFIG.genesisHashes['solana-mainnet-beta'];
    rpcState.tx = paidTx(body.paymentRequirement.recipient, 1_000_000, body.paymentRequirement.reference);

    const res = await GET(
      request({
        'x-payment-proof': SIG,
        'x-payment-proof-details': JSON.stringify({ requirementToken: body.requirementToken }),
      })
    );
    expect((await res.json()).code).toBe('WRONG_NETWORK');
  });
});
