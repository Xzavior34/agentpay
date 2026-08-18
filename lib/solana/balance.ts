import { Connection, PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { getAssociatedTokenAddress } from '@solana/spl-token';
import { getRpcEndpoint } from './config';
import { SupportedNetwork, SupportedCurrency } from '../gateway/types';

export interface BalanceResult {
  sol: number;
  tokenAmount?: number;
}

/**
 * Fetches on-chain SOL balance for the given public key.
 * Never queries a random or placeholder keypair — always uses the supplied address.
 */
export async function getSolBalance(
  publicKey: PublicKey,
  network: SupportedNetwork = 'solana-devnet',
  connection?: Connection
): Promise<number> {
  const conn = connection ?? new Connection(getRpcEndpoint(network), 'confirmed');
  const lamports = await conn.getBalance(publicKey, 'confirmed');
  return lamports / LAMPORTS_PER_SOL;
}

/**
 * Fetches SPL token balance (ui amount) for owner + mint, or 0 if no ATA exists.
 */
export async function getTokenBalance(
  publicKey: PublicKey,
  mint: string,
  network: SupportedNetwork = 'solana-devnet',
  connection?: Connection
): Promise<number> {
  const conn = connection ?? new Connection(getRpcEndpoint(network), 'confirmed');
  try {
    const ata = await getAssociatedTokenAddress(new PublicKey(mint), publicKey);
    const account = await conn.getTokenAccountBalance(ata, 'confirmed');
    return parseFloat(account.value.uiAmountString ?? '0');
  } catch {
    return 0;
  }
}

export async function getAgentBalances(
  publicKey: PublicKey,
  currency: SupportedCurrency,
  mint: string,
  network: SupportedNetwork = 'solana-devnet'
): Promise<BalanceResult> {
  const conn = new Connection(getRpcEndpoint(network), 'confirmed');
  const sol = await getSolBalance(publicKey, network, conn);
  if (currency === 'SOL') {
    return { sol };
  }
  const tokenAmount = await getTokenBalance(publicKey, mint, network, conn);
  return { sol, tokenAmount };
}
