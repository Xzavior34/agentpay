import { ParsedTransactionWithMeta } from '@solana/web3.js';

/**
 * Checks whether the expected reference public key appears in the transaction's account keys.
 * Reference keys are attached to transfer instructions for payment/request correlation.
 */
export function transactionIncludesReference(
  tx: ParsedTransactionWithMeta,
  expectedReference: string
): boolean {
  const accountKeys = tx.transaction.message.accountKeys.map((k) => k.pubkey.toBase58());
  return accountKeys.includes(expectedReference);
}
