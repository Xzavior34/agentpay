import { Connection, ParsedTransactionWithMeta } from '@solana/web3.js';
import { PaymentRequirement, VerifiedPayment, SupportedNetwork } from '../gateway/types';
import { getRpcEndpoint, SOLANA_CONFIG } from './config';
import { store } from '../gateway/store';
import { isRequirementExpired } from '../gateway/validate-payment';
import { transactionIncludesReference } from './reference';
import { toBaseUnits } from './amount';

export interface VerificationResult {
  valid: boolean;
  error?: string;
  code?: VerificationFailureCode;
  payment?: VerifiedPayment;
}

export type VerificationFailureCode =
  | 'REQUIREMENT_EXPIRED'
  | 'SIGNATURE_REPLAYED'
  | 'REFERENCE_REPLAYED'
  | 'WRONG_NETWORK'
  | 'TX_NOT_FOUND'
  | 'TX_FAILED'
  | 'TX_NOT_CONFIRMED'
  | 'RECIPIENT_MISMATCH'
  | 'MINT_MISMATCH'
  | 'AMOUNT_INSUFFICIENT'
  | 'REFERENCE_MISMATCH'
  | 'SENDER_NOT_SIGNER'
  | 'RPC_ERROR';

function fail(code: VerificationFailureCode, error: string): VerificationResult {
  return { valid: false, code, error };
}

const genesisHashCache = new Map<string, string>();

/** Test-only: a given RPC URL's cluster never changes at runtime, so the cache is otherwise permanent. */
export function resetGenesisHashCache() {
  genesisHashCache.clear();
}

/**
 * Proves the RPC endpoint really serves the cluster the requirement names.
 * Without this, a transaction from a different cluster (or a private validator)
 * could be presented as settlement.
 */
export async function assertNetwork(
  connection: Connection,
  network: SupportedNetwork,
  rpcUrl: string
): Promise<string | null> {
  const expected = SOLANA_CONFIG.genesisHashes[network];
  if (!expected) return `No known genesis hash for network ${network}.`;

  let actual = genesisHashCache.get(rpcUrl);
  if (!actual) {
    actual = await connection.getGenesisHash();
    genesisHashCache.set(rpcUrl, actual);
  }
  if (actual !== expected) {
    return `RPC endpoint genesis hash ${actual} does not match ${network} (${expected}). Refusing to verify a cross-cluster transaction.`;
  }
  return null;
}

/** Net lamports credited to `recipient` by this transaction. */
function nativeCredit(tx: ParsedTransactionWithMeta, recipient: string): bigint | null {
  const keys = tx.transaction.message.accountKeys.map((k) => k.pubkey.toBase58());
  const idx = keys.indexOf(recipient);
  if (idx === -1 || !tx.meta) return null;
  const pre = BigInt(tx.meta.preBalances[idx] ?? 0);
  const post = BigInt(tx.meta.postBalances[idx] ?? 0);
  return post - pre;
}

/** Net raw token units of `mint` credited to accounts owned by `recipient`. */
function tokenCredit(tx: ParsedTransactionWithMeta, recipient: string, mint: string): bigint | null {
  if (!tx.meta) return null;
  const post = tx.meta.postTokenBalances || [];
  const pre = tx.meta.preTokenBalances || [];
  const matching = post.filter((b) => b.mint === mint && b.owner === recipient);
  if (matching.length === 0) return null;

  let delta = 0n;
  for (const p of matching) {
    const before = pre.find((b) => b.accountIndex === p.accountIndex);
    const beforeAmount = BigInt(before?.uiTokenAmount.amount ?? '0');
    const afterAmount = BigInt(p.uiTokenAmount.amount ?? '0');
    delta += afterAmount - beforeAmount;
  }
  return delta;
}

export async function verifySolanaPayment(
  signature: string,
  requirement: PaymentRequirement,
  customRpcUrl?: string
): Promise<VerificationResult> {
  try {
    // 1. Expiration — enforced server-side, never trusted to a frontend timer.
    if (isRequirementExpired(requirement)) {
      return fail(
        'REQUIREMENT_EXPIRED',
        `Payment requirement expired at ${requirement.expiresAt}. Request the resource again to receive a fresh HTTP 402.`
      );
    }

    // 2. Replay protection — a settled transaction unlocks exactly once.
    if (store.isSignatureSpent(signature)) {
      return fail('SIGNATURE_REPLAYED', 'Transaction signature has already been consumed by a previous request.');
    }
    if (requirement.reference && store.isReferenceSpent(requirement.reference)) {
      return fail('REFERENCE_REPLAYED', 'This payment requirement reference has already been fulfilled.');
    }

    // 3. Connect and prove the cluster identity.
    const rpcUrl = customRpcUrl || getRpcEndpoint(requirement.network);
    const connection = new Connection(rpcUrl, 'confirmed');

    const networkError = await assertNetwork(connection, requirement.network, rpcUrl);
    if (networkError) return fail('WRONG_NETWORK', networkError);

    // 4. Confirmation status, read independently of anything the client claimed.
    const statuses = await connection.getSignatureStatuses([signature], { searchTransactionHistory: true });
    const status = statuses.value[0];
    if (!status) {
      return fail('TX_NOT_FOUND', `Transaction ${signature} was not found on ${requirement.network}.`);
    }
    if (status.err) {
      return fail('TX_FAILED', `Transaction ${signature} failed on-chain: ${JSON.stringify(status.err)}.`);
    }
    if (status.confirmationStatus !== 'confirmed' && status.confirmationStatus !== 'finalized') {
      return fail(
        'TX_NOT_CONFIRMED',
        `Transaction ${signature} is only "${status.confirmationStatus ?? 'processed'}". At least "confirmed" is required.`
      );
    }

    // 5. Fetch and inspect the actual transaction.
    const tx = await connection.getParsedTransaction(signature, {
      commitment: 'confirmed',
      maxSupportedTransactionVersion: 0,
    });
    if (!tx || !tx.meta) {
      return fail('TX_NOT_FOUND', `Transaction ${signature} could not be retrieved from ${requirement.network}.`);
    }
    if (tx.meta.err) {
      return fail('TX_FAILED', `Transaction ${signature} failed on-chain: ${JSON.stringify(tx.meta.err)}.`);
    }

    const accountKeys = tx.transaction.message.accountKeys;
    const signer = accountKeys.find((k) => k.signer);
    if (!signer) {
      return fail('SENDER_NOT_SIGNER', 'Transaction contains no signer account.');
    }
    const sender = signer.pubkey.toBase58();

    const requiredBaseUnits = toBaseUnits(requirement.price.amount, requirement.price.decimals);
    const isNative = requirement.price.currency === 'SOL';

    const credited = isNative
      ? nativeCredit(tx, requirement.recipient)
      : tokenCredit(tx, requirement.recipient, requirement.price.mint);

    if (credited === null) {
      return fail(
        isNative ? 'RECIPIENT_MISMATCH' : 'MINT_MISMATCH',
        isNative
          ? `Transaction does not touch the expected recipient account ${requirement.recipient}.`
          : `Transaction contains no ${requirement.price.mint} token account owned by ${requirement.recipient}.`
      );
    }

    if (credited <= 0n) {
      return fail(
        'RECIPIENT_MISMATCH',
        `Recipient ${requirement.recipient} was not credited by this transaction (net change ${credited.toString()} base units).`
      );
    }

    if (credited < requiredBaseUnits) {
      return fail(
        'AMOUNT_INSUFFICIENT',
        `Insufficient payment. Required ${requiredBaseUnits.toString()} base units of ${requirement.price.currency}, transaction credited ${credited.toString()}.`
      );
    }

    // 6. Request/payment correlation — the reference issued in *this* 402 must
    //    be present in the transaction, so an unrelated payment cannot be reused.
    if (requirement.reference && !transactionIncludesReference(tx, requirement.reference)) {
      return fail(
        'REFERENCE_MISMATCH',
        `Transaction does not carry the expected reference account ${requirement.reference}.`
      );
    }

    const verifiedPayment: VerifiedPayment = {
      signature,
      requirementId: requirement.id,
      sender,
      recipient: requirement.recipient,
      amount: requirement.price.amount,
      amountBaseUnits: credited.toString(),
      currency: requirement.price.currency,
      mint: requirement.price.mint,
      network: requirement.network,
      slot: tx.slot,
      blockTime: tx.blockTime ?? null,
      confirmationStatus: status.confirmationStatus,
      verifiedAt: new Date().toISOString(),
    };

    // 7. Burn the signature and the reference before returning success.
    const recorded = store.recordVerifiedPayment(verifiedPayment, requirement.reference);
    if (!recorded) {
      return fail('SIGNATURE_REPLAYED', 'Transaction signature was consumed by a concurrent request.');
    }

    return { valid: true, payment: verifiedPayment };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return fail('RPC_ERROR', `Solana RPC verification failed: ${message}`);
  }
}
