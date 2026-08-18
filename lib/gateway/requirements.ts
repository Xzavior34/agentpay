import { Keypair } from '@solana/web3.js';
import { PaymentRequirement, SupportedNetwork, SupportedCurrency, HTTP402Response } from './types';
import { SOLANA_CONFIG, getMerchantWallet, isValidPublicKey } from '../solana/config';
import { encodeRequirementToken } from './requirement-token';

export function createPaymentRequirement(options: {
  amount: string;
  currency?: SupportedCurrency;
  recipient?: string;
  network?: SupportedNetwork;
  memoPrefix?: string;
  resource?: string;
  ttlSeconds?: number;
}): PaymentRequirement {
  const currency = options.currency || 'SOL';
  const network = options.network || SOLANA_CONFIG.defaultNetwork;
  const recipient = options.recipient || getMerchantWallet();

  if (!isValidPublicKey(recipient)) {
    throw new Error(`Payment recipient "${recipient}" is not a valid Solana public key.`);
  }
  const amountFloat = parseFloat(options.amount);
  if (!Number.isFinite(amountFloat) || amountFloat <= 0) {
    throw new Error(`Payment amount "${options.amount}" must be a positive number.`);
  }

  // A fresh reference public key per 402 response. It is attached as a
  // read-only account on the transfer instruction, which is what lets the
  // server prove *this* transaction settles *this* request.
  const reference = Keypair.generate().publicKey.toBase58();

  const id = `req_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
  const mint =
    currency === 'USDC'
      ? network === 'solana-mainnet-beta'
        ? SOLANA_CONFIG.mints.USDC_MAINNET
        : SOLANA_CONFIG.mints.USDC_DEVNET
      : SOLANA_CONFIG.mints.SOL_NATIVE;

  const decimals = SOLANA_CONFIG.decimals[currency];
  const ttl = options.ttlSeconds ?? SOLANA_CONFIG.requirementTtlSeconds;
  const issuedAt = new Date();
  const expiresAt = new Date(issuedAt.getTime() + ttl * 1000).toISOString();

  return {
    id,
    scheme: 'x402-solana-v1',
    network,
    resource: options.resource,
    recipient,
    price: {
      amount: options.amount,
      currency,
      mint,
      decimals,
    },
    reference,
    memo: `${options.memoPrefix || 'AgentPay'}:${id}`,
    issuedAt: issuedAt.toISOString(),
    expiresAt,
  };
}

export function createHTTP402Response(requirement: PaymentRequirement): HTTP402Response {
  return {
    status: 402,
    error: 'Payment Required',
    message: `Payment of ${requirement.price.amount} ${requirement.price.currency} on ${requirement.network} is required to access this resource.`,
    paymentRequirement: requirement,
    requirementToken: encodeRequirementToken(requirement),
    instructions: {
      step1: 'Build a Solana transfer of the exact amount to `recipient`, including `reference` as a read-only account on the transfer instruction.',
      step2: 'Submit and confirm the transaction on the network named in `network`.',
      step3: 'Retry this request with headers `X-Payment-Proof: <signature>` and `X-Payment-Proof-Details: {"requirementToken":"<requirementToken>"}`.',
    },
  };
}

export function build402Headers(requirement: PaymentRequirement, requirementToken: string): Record<string, string> {
  const headers: Record<string, string> = {
    'X-Payment-Required': 'true',
    'X-Payment-Scheme': requirement.scheme,
    'X-Payment-Amount': requirement.price.amount,
    'X-Payment-Currency': requirement.price.currency,
    'X-Payment-Recipient': requirement.recipient,
    'X-Payment-Network': requirement.network,
    'X-Payment-Reference': requirement.reference,
    'X-Payment-Mint': requirement.price.mint,
    'X-Payment-Requirement-ID': requirement.id,
    'X-Payment-Expires-At': requirement.expiresAt,
    'X-Payment-Requirement-Token': requirementToken,
  };
  headers['Access-Control-Expose-Headers'] = Object.keys(headers).join(', ');
  return headers;
}
