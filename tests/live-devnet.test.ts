import { describe, it, expect } from 'vitest';
import { Connection, Keypair, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { createPaymentRequirement } from '../lib/gateway/requirements';
import { buildSolanaPaymentTransaction } from '../lib/solana/transaction';
import { verifySolanaPayment } from '../lib/solana/verifier';
import { getRpcEndpoint, getExplorerTxUrl } from '../lib/solana/config';
import { store } from '../lib/gateway/store';

/**
 * Opt-in live Solana Devnet test.
 *
 * It is skipped unless RUN_LIVE_DEVNET_TESTS=true, because it spends real
 * Devnet SOL and depends on the public faucet, which is aggressively rate
 * limited. CI must not depend on it.
 *
 *   RUN_LIVE_DEVNET_TESTS=true npx vitest run tests/live-devnet.test.ts
 *
 * The test prints the transaction signature, slot and explorer URL so the
 * output can be pasted into docs/grant-evidence.md as real evidence.
 */

const ENABLED = process.env.RUN_LIVE_DEVNET_TESTS === 'true';

describe.skipIf(!ENABLED)('live Solana Devnet payment lifecycle', () => {
  it('funds an agent, pays, and verifies the payment on-chain', async () => {
    const connection = new Connection(getRpcEndpoint('solana-devnet'), 'confirmed');
    const agent = Keypair.generate();

    // 1. Fund via the public Devnet faucet.
    const airdropSig = await connection.requestAirdrop(agent.publicKey, LAMPORTS_PER_SOL);
    const latest = await connection.getLatestBlockhash('confirmed');
    await connection.confirmTransaction(
      { signature: airdropSig, blockhash: latest.blockhash, lastValidBlockHeight: latest.lastValidBlockHeight },
      'confirmed'
    );
    const funded = await connection.getBalance(agent.publicKey, 'confirmed');
    expect(funded).toBeGreaterThan(0);

    // 2. Server issues a payment requirement.
    const requirement = createPaymentRequirement({
      amount: '0.001',
      currency: 'SOL',
      resource: 'market-intelligence',
    });

    // 3. Agent builds, signs and submits a real transaction.
    const { transaction } = await buildSolanaPaymentTransaction(connection, agent.publicKey, requirement);
    transaction.sign(agent);
    const signature = await connection.sendRawTransaction(transaction.serialize(), {
      preflightCommitment: 'confirmed',
    });
    const latest2 = await connection.getLatestBlockhash('confirmed');
    const confirmation = await connection.confirmTransaction(
      { signature, blockhash: latest2.blockhash, lastValidBlockHeight: latest2.lastValidBlockHeight },
      'confirmed'
    );
    expect(confirmation.value.err).toBeNull();

    // 4. Server verifies independently.
    const result = await verifySolanaPayment(signature, requirement);

    console.log(
      JSON.stringify(
        {
          network: 'solana-devnet',
          agent: agent.publicKey.toBase58(),
          recipient: requirement.recipient,
          amount: `${requirement.price.amount} ${requirement.price.currency}`,
          reference: requirement.reference,
          signature,
          slot: result.payment?.slot ?? null,
          blockTime: result.payment?.blockTime ?? null,
          verified: result.valid,
          error: result.error ?? null,
          explorer: getExplorerTxUrl(signature, 'solana-devnet'),
        },
        null,
        2
      )
    );

    expect(result.valid, result.error).toBe(true);
    expect(result.payment?.recipient).toBe(requirement.recipient);
    expect(result.payment?.amountBaseUnits).toBe('1000000');

    // 5. The same signature must not unlock anything twice.
    const replay = await verifySolanaPayment(signature, requirement);
    expect(replay.valid).toBe(false);
    expect(replay.code).toBe('SIGNATURE_REPLAYED');

    store.resetPaymentState();
  });

  /**
   * Full HTTP lifecycle against a running AgentPay server. Start it first:
   *
   *   npm run build && npm start
   *   RUN_LIVE_DEVNET_TESTS=true AGENTPAY_BASE_URL=http://localhost:3000 \
   *     npx vitest run tests/live-devnet.test.ts
   */
  it.skipIf(!process.env.AGENTPAY_BASE_URL)('drives 402 → pay → verify → 200 over HTTP', async () => {
    const base = process.env.AGENTPAY_BASE_URL!;
    const endpoint = `${base}/api/demo/market-intelligence`;
    const connection = new Connection(getRpcEndpoint('solana-devnet'), 'confirmed');
    const agent = Keypair.generate();

    const airdropSig = await connection.requestAirdrop(agent.publicKey, LAMPORTS_PER_SOL);
    const l1 = await connection.getLatestBlockhash('confirmed');
    await connection.confirmTransaction(
      { signature: airdropSig, blockhash: l1.blockhash, lastValidBlockHeight: l1.lastValidBlockHeight },
      'confirmed'
    );

    // 402
    const unpaid = await fetch(endpoint);
    expect(unpaid.status).toBe(402);
    const body = await unpaid.json();
    const requirement = body.paymentRequirement;

    // pay
    const { transaction } = await buildSolanaPaymentTransaction(connection, agent.publicKey, requirement);
    transaction.sign(agent);
    const signature = await connection.sendRawTransaction(transaction.serialize(), { preflightCommitment: 'confirmed' });
    const l2 = await connection.getLatestBlockhash('confirmed');
    await connection.confirmTransaction(
      { signature, blockhash: l2.blockhash, lastValidBlockHeight: l2.lastValidBlockHeight },
      'confirmed'
    );

    // retry with proof
    const headers = {
      'X-Payment-Proof': signature,
      'X-Payment-Proof-Details': JSON.stringify({ requirementToken: body.requirementToken }),
    };
    const paid = await fetch(endpoint, { headers });
    const paidBody = await paid.json();

    console.log(
      JSON.stringify(
        {
          scenario: 'HTTP 402 → real Devnet payment → server verification → HTTP 200',
          baseUrl: base,
          agent: agent.publicKey.toBase58(),
          signature,
          explorer: getExplorerTxUrl(signature, 'solana-devnet'),
          status: paid.status,
          verifiedPayment: paidBody.verifiedPayment ?? null,
          error: paidBody.message ?? null,
        },
        null,
        2
      )
    );

    expect(paid.status, JSON.stringify(paidBody)).toBe(200);
    expect(paidBody.data).toBeDefined();

    // replay must be rejected
    const replay = await fetch(endpoint, { headers });
    expect(replay.status).toBe(402);
    expect((await replay.json()).code).toBe('SIGNATURE_REPLAYED');
  });
});
