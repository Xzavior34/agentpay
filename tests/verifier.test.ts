import { describe, it, expect, beforeEach, vi } from 'vitest';
import { PublicKey } from '@solana/web3.js';
import { SOLANA_CONFIG } from '../lib/solana/config';

/**
 * The verifier is tested against a stubbed RPC so that every rejection path is
 * exercised deterministically and offline. The live counterpart of this file is
 * tests/live-devnet.test.ts, which runs a genuine transaction opt-in.
 */

const DEVNET_GENESIS = SOLANA_CONFIG.genesisHashes['solana-devnet'];

const rpcState: {
  genesisHash: string;
  status: { err: unknown; confirmationStatus: string } | null;
  tx: unknown;
} = { genesisHash: DEVNET_GENESIS, status: null, tx: null };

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

const { verifySolanaPayment, resetGenesisHashCache } = await import('../lib/solana/verifier');
const { createPaymentRequirement } = await import('../lib/gateway/requirements');
const { store } = await import('../lib/gateway/store');

const SIG = '4'.repeat(64);
const PAYER = new PublicKey('11111111111111111111111111111112').toBase58();

function solTransaction(opts: {
  recipient: string;
  lamports: number;
  reference?: string;
  signerPresent?: boolean;
}) {
  const keys = [
    { pubkey: new PublicKey(PAYER), signer: opts.signerPresent !== false, writable: true },
    { pubkey: new PublicKey(opts.recipient), signer: false, writable: true },
  ];
  if (opts.reference) keys.push({ pubkey: new PublicKey(opts.reference), signer: false, writable: false });

  return {
    slot: 123456,
    blockTime: 1_700_000_000,
    transaction: { message: { accountKeys: keys, instructions: [] } },
    meta: {
      err: null,
      preBalances: [10_000_000_000, 0, 0],
      postBalances: [10_000_000_000 - opts.lamports, opts.lamports, 0],
      preTokenBalances: [],
      postTokenBalances: [],
    },
  };
}

function usdcTransaction(opts: { recipient: string; mint: string; raw: string; reference?: string }) {
  const keys = [
    { pubkey: new PublicKey(PAYER), signer: true, writable: true },
    { pubkey: new PublicKey(opts.recipient), signer: false, writable: true },
  ];
  if (opts.reference) keys.push({ pubkey: new PublicKey(opts.reference), signer: false, writable: false });

  return {
    slot: 99,
    blockTime: 1_700_000_000,
    transaction: { message: { accountKeys: keys, instructions: [] } },
    meta: {
      err: null,
      preBalances: [1, 1, 1],
      postBalances: [1, 1, 1],
      preTokenBalances: [{ accountIndex: 1, mint: opts.mint, owner: opts.recipient, uiTokenAmount: { amount: '0' } }],
      postTokenBalances: [{ accountIndex: 1, mint: opts.mint, owner: opts.recipient, uiTokenAmount: { amount: opts.raw } }],
    },
  };
}

function newRequirement(overrides: Parameters<typeof createPaymentRequirement>[0] = { amount: '0.001' }) {
  return createPaymentRequirement({ currency: 'SOL', resource: 'market-intelligence', ...overrides });
}

beforeEach(() => {
  store.resetPaymentState();
  resetGenesisHashCache();
  rpcState.genesisHash = DEVNET_GENESIS;
  rpcState.status = { err: null, confirmationStatus: 'confirmed' };
  rpcState.tx = null;
});

describe('happy path', () => {
  it('accepts a confirmed transfer of the exact amount carrying the reference', async () => {
    const req = newRequirement();
    rpcState.tx = solTransaction({ recipient: req.recipient, lamports: 1_000_000, reference: req.reference });

    const result = await verifySolanaPayment(SIG, req);

    expect(result.valid).toBe(true);
    expect(result.payment?.signature).toBe(SIG);
    expect(result.payment?.sender).toBe(PAYER);
    expect(result.payment?.recipient).toBe(req.recipient);
    expect(result.payment?.amountBaseUnits).toBe('1000000');
    expect(result.payment?.slot).toBe(123456);
  });

  it('accepts an overpayment', async () => {
    const req = newRequirement();
    rpcState.tx = solTransaction({ recipient: req.recipient, lamports: 5_000_000, reference: req.reference });
    expect((await verifySolanaPayment(SIG, req)).valid).toBe(true);
  });

  it('accepts an SPL USDC transfer of the exact raw amount', async () => {
    const req = newRequirement({ amount: '0.01', currency: 'USDC' });
    rpcState.tx = usdcTransaction({
      recipient: req.recipient,
      mint: req.price.mint,
      raw: '10000',
      reference: req.reference,
    });
    const result = await verifySolanaPayment(SIG, req);
    expect(result.valid).toBe(true);
    expect(result.payment?.amountBaseUnits).toBe('10000');
  });
});

describe('rejection paths', () => {
  it('rejects an expired requirement before touching the network', async () => {
    const req = { ...newRequirement(), expiresAt: new Date(Date.now() - 1000).toISOString() };
    const result = await verifySolanaPayment(SIG, req);
    expect(result.valid).toBe(false);
    expect(result.code).toBe('REQUIREMENT_EXPIRED');
  });

  it('treats the expiry boundary deterministically', async () => {
    const now = new Date();
    const atBoundary = { ...newRequirement(), expiresAt: now.toISOString() };
    rpcState.tx = solTransaction({ recipient: atBoundary.recipient, lamports: 1_000_000, reference: atBoundary.reference });
    // now > expiresAt is false at exactly the boundary, so it is still valid.
    const { isRequirementExpired, isRequirementValidAt } = await import('../lib/gateway/validate-payment');
    expect(isRequirementExpired(atBoundary, now)).toBe(false);
    expect(isRequirementValidAt(atBoundary, now)).toBe(true);
    expect(isRequirementExpired(atBoundary, new Date(now.getTime() + 1))).toBe(true);
  });

  it('rejects a transaction from a different cluster', async () => {
    const req = newRequirement();
    rpcState.genesisHash = SOLANA_CONFIG.genesisHashes['solana-mainnet-beta'];
    rpcState.tx = solTransaction({ recipient: req.recipient, lamports: 1_000_000, reference: req.reference });

    const result = await verifySolanaPayment(SIG, req, 'https://stub-wrong-cluster.invalid');
    expect(result.valid).toBe(false);
    expect(result.code).toBe('WRONG_NETWORK');
  });

  it('rejects a signature that is not on chain', async () => {
    const req = newRequirement();
    rpcState.status = null;
    const result = await verifySolanaPayment(SIG, req);
    expect(result.code).toBe('TX_NOT_FOUND');
  });

  it('rejects a transaction that failed on chain', async () => {
    const req = newRequirement();
    rpcState.status = { err: { InstructionError: [0, 'Custom'] }, confirmationStatus: 'confirmed' };
    const result = await verifySolanaPayment(SIG, req);
    expect(result.code).toBe('TX_FAILED');
  });

  it('rejects a transaction that is only processed', async () => {
    const req = newRequirement();
    rpcState.status = { err: null, confirmationStatus: 'processed' };
    const result = await verifySolanaPayment(SIG, req);
    expect(result.code).toBe('TX_NOT_CONFIRMED');
  });

  it('rejects payment to the wrong recipient', async () => {
    const req = newRequirement();
    rpcState.tx = solTransaction({
      recipient: 'So11111111111111111111111111111111111111112',
      lamports: 1_000_000,
      reference: req.reference,
    });
    const result = await verifySolanaPayment(SIG, req);
    expect(result.valid).toBe(false);
    expect(result.code).toBe('RECIPIENT_MISMATCH');
  });

  it('rejects an underpayment by a single lamport', async () => {
    const req = newRequirement();
    rpcState.tx = solTransaction({ recipient: req.recipient, lamports: 999_999, reference: req.reference });
    const result = await verifySolanaPayment(SIG, req);
    expect(result.code).toBe('AMOUNT_INSUFFICIENT');
  });

  it('rejects a transfer of the wrong mint', async () => {
    const req = newRequirement({ amount: '0.01', currency: 'USDC' });
    rpcState.tx = usdcTransaction({
      recipient: req.recipient,
      mint: SOLANA_CONFIG.mints.USDC_MAINNET,
      raw: '10000',
      reference: req.reference,
    });
    const result = await verifySolanaPayment(SIG, req);
    expect(result.code).toBe('MINT_MISMATCH');
  });

  it('rejects a payment that does not carry the reference', async () => {
    const req = newRequirement();
    rpcState.tx = solTransaction({ recipient: req.recipient, lamports: 1_000_000 });
    const result = await verifySolanaPayment(SIG, req);
    expect(result.code).toBe('REFERENCE_MISMATCH');
  });

  it('rejects a payment carrying a different requirement reference', async () => {
    const req = newRequirement();
    const other = newRequirement();
    rpcState.tx = solTransaction({ recipient: req.recipient, lamports: 1_000_000, reference: other.reference });
    const result = await verifySolanaPayment(SIG, req);
    expect(result.code).toBe('REFERENCE_MISMATCH');
  });

  it('rejects a transaction with no signer', async () => {
    const req = newRequirement();
    rpcState.tx = solTransaction({
      recipient: req.recipient,
      lamports: 1_000_000,
      reference: req.reference,
      signerPresent: false,
    });
    const result = await verifySolanaPayment(SIG, req);
    expect(result.code).toBe('SENDER_NOT_SIGNER');
  });
});

describe('replay protection', () => {
  it('accepts a signature once and rejects every later use', async () => {
    const req = newRequirement();
    rpcState.tx = solTransaction({ recipient: req.recipient, lamports: 1_000_000, reference: req.reference });

    expect((await verifySolanaPayment(SIG, req)).valid).toBe(true);

    const second = await verifySolanaPayment(SIG, req);
    expect(second.valid).toBe(false);
    expect(second.code).toBe('SIGNATURE_REPLAYED');
  });

  it('rejects a different signature reusing an already fulfilled reference', async () => {
    const req = newRequirement();
    rpcState.tx = solTransaction({ recipient: req.recipient, lamports: 1_000_000, reference: req.reference });
    expect((await verifySolanaPayment(SIG, req)).valid).toBe(true);

    const otherSig = '5'.repeat(64);
    const result = await verifySolanaPayment(otherSig, req);
    expect(result.code).toBe('REFERENCE_REPLAYED');
  });

  it('does not burn the signature when verification fails', async () => {
    const req = newRequirement();
    rpcState.tx = solTransaction({ recipient: req.recipient, lamports: 1, reference: req.reference });
    expect((await verifySolanaPayment(SIG, req)).code).toBe('AMOUNT_INSUFFICIENT');

    rpcState.tx = solTransaction({ recipient: req.recipient, lamports: 1_000_000, reference: req.reference });
    expect((await verifySolanaPayment(SIG, req)).valid).toBe(true);
  });
});
