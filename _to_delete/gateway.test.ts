import { describe, it, expect } from 'vitest';
import { CreatePaidAPISchema, PaymentProofSchema } from '../lib/gateway/types';
import { store } from '../lib/gateway/store';

describe('AgentPay Gateway Validation & Store Integration', () => {
  it('should validate CreatePaidAPISchema inputs', () => {
    const validAPI = {
      name: 'Weather Intelligence API',
      slug: 'weather-intel',
      description: 'Global weather radar feed for AI agent navigation.',
      priceAmount: '0.02',
      currency: 'USDC',
      recipientWallet: 'AgentPay1111111111111111111111111111111111',
      network: 'solana-devnet',
    };

    const result = CreatePaidAPISchema.safeParse(validAPI);
    expect(result.success).toBe(true);

    const invalidAPI = {
      name: 'A',
      slug: 'INVALID SLUG WITH SPACES',
      description: 'Short',
      priceAmount: '-5.00',
      currency: 'INVALID_CURRENCY',
      recipientWallet: 'short',
    };

    const invalidResult = CreatePaidAPISchema.safeParse(invalidAPI);
    expect(invalidResult.success).toBe(false);
  });

  it('should parse valid PaymentProofSchema', () => {
    const validProof = {
      signature: '5K4W6r1f4z2x9y8z7w6v5u4t3s2r1q0p9o8n7m6l5k4j3i2h1g0f9e8d7c6b5a4',
      requirementId: 'req_12345',
      network: 'solana-devnet',
    };

    const result = PaymentProofSchema.safeParse(validProof);
    expect(result.success).toBe(true);
  });

  it('should retrieve seeded APIs from store', () => {
    const apis = store.getAllAPIs();
    expect(apis.length).toBeGreaterThanOrEqual(2);

    const marketIntel = store.getAPIBySlug('market-intelligence');
    expect(marketIntel).toBeDefined();
    expect(marketIntel?.priceAmount).toBe('0.01');
    expect(marketIntel?.currency).toBe('USDC');
  });
});
