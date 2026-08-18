import { z } from 'zod';

export type SupportedNetwork = 'solana-devnet' | 'solana-mainnet-beta' | 'solana-testnet';
export type SupportedCurrency = 'USDC' | 'SOL';

export interface PaymentPrice {
  amount: string; // e.g. "0.01" or "0.001"
  currency: SupportedCurrency;
  mint: string;   // Token mint address or native SOL indicator
  decimals: number;
}

export interface PaymentRequirement {
  id: string;             // Unique requirement ID (e.g. req_xyz123)
  scheme: 'x402-solana-v1';
  network: SupportedNetwork;
  resource?: string;      // Slug of the protected resource this requirement pays for
  recipient: string;       // Solana public key of merchant/recipient
  price: PaymentPrice;
  reference: string;       // Unique Solana public key generated per 402 request for correlation & replay prevention
  memo: string;            // Human-readable memo
  issuedAt: string;        // ISO Timestamp
  expiresAt: string;       // ISO Timestamp
}

export interface HTTP402Response {
  status: 402;
  error: string;
  message: string;
  paymentRequirement: PaymentRequirement;
  /** HMAC-signed copy of paymentRequirement. Must be echoed back as payment proof. */
  requirementToken: string;
  instructions: Record<string, string>;
}

export interface PaymentProof {
  signature: string;          // Solana transaction signature
  requirementToken: string;   // Signed requirement issued in the 402 response
}

export interface VerifiedPayment {
  signature: string;
  requirementId: string;
  sender: string;
  recipient: string;
  amount: string;
  amountBaseUnits: string;
  currency: SupportedCurrency;
  mint: string;
  network: SupportedNetwork;
  slot: number;
  blockTime: number | null;
  confirmationStatus?: string;
  verifiedAt: string;
}

export interface PaidAPIEndpoint {
  id: string;
  slug: string;
  name: string;
  description: string;
  priceAmount: string;
  currency: SupportedCurrency;
  recipientWallet: string;
  network: SupportedNetwork;
  createdAt: string;
  requestCount: number;
  revenueTotal: number;
  active: boolean;
}

// Zod Schemas for Validation
// Base58 alphabet, 64–88 chars — the shape of an ed25519 signature in base58.
export const SIGNATURE_REGEX = /^[1-9A-HJ-NP-Za-km-z]{64,88}$/;

export const PaymentProofSchema = z.object({
  signature: z.string().regex(SIGNATURE_REGEX, 'Not a valid base58 Solana transaction signature'),
  requirementToken: z.string().min(16, 'requirementToken from the HTTP 402 response is required'),
});

export const CreatePaidAPISchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  slug: z.string().min(2, 'Slug must be at least 2 characters').regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  description: z.string().min(5, 'Description required'),
  priceAmount: z.string().refine((val) => !isNaN(parseFloat(val)) && parseFloat(val) > 0, 'Price must be a positive number'),
  currency: z.enum(['USDC', 'SOL']),
  recipientWallet: z.string().min(32, 'Valid Solana wallet address required'),
  network: z.enum(['solana-devnet', 'solana-mainnet-beta', 'solana-testnet']).default('solana-devnet'),
});

export interface AgentEvent {
  id: string;
  timestamp: string;
  stage: 
    | 'AGENT_INITIATED'
    | 'REQUEST_SENT'
    | 'PAYMENT_REQUIRED_402'
    | 'REQUIREMENTS_PARSED'
    | 'PAYMENT_CONSTRUCTED'
    | 'WALLET_APPROVAL_REQUIRED'
    | 'TRANSACTION_SUBMITTED'
    | 'CONFIRMATION_RECEIVED'
    | 'RETRY_WITH_PROOF'
    | 'PAYMENT_VERIFIED'
    | 'RESOURCE_UNLOCKED'
    | 'PAYMENT_FAILED';
  title: string;
  details: string;
  data?: Record<string, unknown>;
}
