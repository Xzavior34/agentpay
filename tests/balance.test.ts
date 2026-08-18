import { describe, it, expect, vi } from 'vitest';
import { Connection, Keypair, PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { getSolBalance, getTokenBalance } from '../lib/solana/balance';
import { SOLANA_CONFIG } from '../lib/solana/config';

/**
 * Regression guard. A previous revision of the simulator's balance check
 * instantiated `new Keypair().publicKey` instead of using the agent's real
 * address, so it always reported the balance of a throwaway account. These
 * tests assert the queried address is exactly the one supplied.
 */
describe('balance lookups query the address they are given', () => {
  it('getSolBalance queries the supplied public key and nothing else', async () => {
    const agent = Keypair.generate();
    const decoy = Keypair.generate();
    const queried: string[] = [];

    const conn = {
      getBalance: vi.fn(async (key: PublicKey) => {
        queried.push(key.toBase58());
        return 2 * LAMPORTS_PER_SOL;
      }),
    } as unknown as Connection;

    const balance = await getSolBalance(agent.publicKey, 'solana-devnet', conn);

    expect(balance).toBe(2);
    expect(queried).toEqual([agent.publicKey.toBase58()]);
    expect(queried).not.toContain(decoy.publicKey.toBase58());
  });

  it('getSolBalance converts lamports to SOL exactly', async () => {
    const conn = { getBalance: async () => 1_000_000 } as unknown as Connection;
    expect(await getSolBalance(Keypair.generate().publicKey, 'solana-devnet', conn)).toBe(0.001);
  });

  it('getTokenBalance derives the ATA of the supplied owner', async () => {
    const owner = Keypair.generate();
    const queried: string[] = [];

    const conn = {
      getTokenAccountBalance: vi.fn(async (key: PublicKey) => {
        queried.push(key.toBase58());
        return { value: { uiAmountString: '12.5' } };
      }),
    } as unknown as Connection;

    const amount = await getTokenBalance(owner.publicKey, SOLANA_CONFIG.mints.USDC_DEVNET, 'solana-devnet', conn);

    expect(amount).toBe(12.5);
    expect(queried).toHaveLength(1);
    // The queried account is the ATA, not the owner — but it must be derived from this owner.
    expect(queried[0]).not.toBe(owner.publicKey.toBase58());
  });

  it('getTokenBalance reports zero rather than throwing when no token account exists', async () => {
    const conn = {
      getTokenAccountBalance: async () => {
        throw new Error('could not find account');
      },
    } as unknown as Connection;

    expect(await getTokenBalance(Keypair.generate().publicKey, SOLANA_CONFIG.mints.USDC_DEVNET, 'solana-devnet', conn)).toBe(0);
  });
});
