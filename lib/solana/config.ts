import { PublicKey } from '@solana/web3.js';
import { SupportedNetwork } from '../gateway/types';

/**
 * Devnet-only demo recipient. Overridable via NEXT_PUBLIC_MERCHANT_WALLET.
 * This MUST be a valid base58 Solana public key — an invalid value makes every
 * payment construction throw at runtime, so we validate it explicitly below.
 */
const FALLBACK_MERCHANT_WALLET = 'RxxhvXieiXY2EJcAc73Decs6Dw4ZotacAWuuzEzXfDm';

export const SOLANA_CONFIG = {
  defaultNetwork: (process.env.NEXT_PUBLIC_SOLANA_NETWORK as SupportedNetwork) || ('solana-devnet' as SupportedNetwork),
  rpcEndpoints: {
    'solana-devnet': process.env.NEXT_PUBLIC_SOLANA_DEVNET_RPC || 'https://api.devnet.solana.com',
    'solana-testnet': 'https://api.testnet.solana.com',
    'solana-mainnet-beta': 'https://api.mainnet-beta.solana.com',
  },
  mints: {
    // Circle's official Devnet USDC mint
    USDC_DEVNET: '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDNCDU',
    USDC_MAINNET: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    // Sentinel used to mark "native SOL, not an SPL mint" (System Program ID)
    SOL_NATIVE: '11111111111111111111111111111111',
  },
  decimals: {
    USDC: 6,
    SOL: 9,
  },
  defaultMerchantWallet: process.env.NEXT_PUBLIC_MERCHANT_WALLET || FALLBACK_MERCHANT_WALLET,

  // SPL Memo Program v2
  MEMO_PROGRAM_ID: 'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr',

  /**
   * Genesis hashes are the only reliable way to prove an RPC endpoint really is
   * the cluster it claims to be. Used by the verifier to reject cross-cluster
   * transaction substitution.
   */
  genesisHashes: {
    'solana-devnet': 'EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG',
    'solana-testnet': '4uhcVJyU9pJkvQyS88uRDiswHXSCkY3zQawwpjk2NsNY',
    'solana-mainnet-beta': '5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d',
  } as Record<SupportedNetwork, string>,

  /** Requirement validity window in seconds (server-enforced). */
  requirementTtlSeconds: Number(process.env.PAYMENT_REQUIREMENT_TTL_SECONDS || 900),
};

/** Throws a descriptive error if the configured merchant wallet is not a valid public key. */
export function getMerchantWallet(): string {
  const candidate = SOLANA_CONFIG.defaultMerchantWallet;
  try {
    new PublicKey(candidate);
  } catch {
    throw new Error(
      `Invalid NEXT_PUBLIC_MERCHANT_WALLET: "${candidate}" is not a valid base58 Solana public key. ` +
        'Set NEXT_PUBLIC_MERCHANT_WALLET in your environment to a real Devnet address.'
    );
  }
  return candidate;
}

export function isValidPublicKey(value: string): boolean {
  try {
    new PublicKey(value);
    return true;
  } catch {
    return false;
  }
}

export function getRpcEndpoint(network: SupportedNetwork = 'solana-devnet'): string {
  return SOLANA_CONFIG.rpcEndpoints[network] || SOLANA_CONFIG.rpcEndpoints['solana-devnet'];
}

export function getExplorerTxUrl(signature: string, network: SupportedNetwork = 'solana-devnet'): string {
  const clusterParam = network === 'solana-mainnet-beta' ? '' : `?cluster=${network.replace('solana-', '')}`;
  return `https://explorer.solana.com/tx/${signature}${clusterParam}`;
}

export function getExplorerAddressUrl(address: string, network: SupportedNetwork = 'solana-devnet'): string {
  const clusterParam = network === 'solana-mainnet-beta' ? '' : `?cluster=${network.replace('solana-', '')}`;
  return `https://explorer.solana.com/address/${address}${clusterParam}`;
}
