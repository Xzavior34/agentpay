import { describe, it, expect } from 'vitest';
import { createPaymentRequirement } from '../lib/gateway/requirements';
import { verifySolanaPayment } from '../lib/solana/verifier';
import { store } from '../lib/gateway/store';

describe('Solana Payment Verifier & Replay Protection', () => {
  it('should reject invalid or non-existent transaction signatures', async () => {
    const requirement = createPaymentRequirement({
      amount: '0.01',
      currency: 'USDC',
    });

    const fakeSignature = '5K4W6r1f4z2x9y8z7w6v5u4t3s2r1q0p9o8n7m6l5k4j3i2h1g0f9e8d7c6b5a4';
    const result = await verifySolanaPayment(fakeSignature, requirement);

    expect(result.valid).toBe(false);
    expect(result.error).toBeDefined();
  });

  it('should enforce replay protection on used signatures', async () => {
    const requirement = createPaymentRequirement({
      amount: '0.01',
      currency: 'USDC',
    });

    const testSignature = '5UsedSignatureForReplayCheckTestSignature11111111111111111111111111111111';
    
    // Record signature in store manually
    store.recordVerifiedPayment({
      signature: testSignature,
      requirementId: requirement.id,
      sender: 'TestSenderWallet',
      recipient: requirement.recipient,
      amount: '0.01',
      currency: 'USDC',
      mint: requirement.price.mint,
      network: 'solana-devnet',
      slot: 123456,
      blockTime: Date.now(),
      verifiedAt: new Date().toISOString(),
    });

    const result = await verifySolanaPayment(testSignature, requirement);

    expect(result.valid).toBe(false);
    expect(result.error).toContain('Replay protection error');
  });
});
