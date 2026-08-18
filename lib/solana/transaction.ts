import { Buffer } from 'buffer';
import {
  Connection,
  PublicKey,
  Transaction,
  SystemProgram,
  TransactionInstruction,
} from '@solana/web3.js';
import {
  createTransferCheckedInstruction,
  getAssociatedTokenAddress,
  createAssociatedTokenAccountInstruction,
} from '@solana/spl-token';
import { PaymentRequirement } from '../gateway/types';
import { SOLANA_CONFIG } from './config';
import { toBaseUnits } from './amount';

export interface BuildTransactionResult {
  transaction: Transaction;
  reference: string;
}

/**
 * Builds a Solana payment transaction based on a 402 PaymentRequirement.
 * Handles both SPL Token transfers (e.g. USDC) and native SOL transfers.
 */
export async function buildSolanaPaymentTransaction(
  connection: Connection,
  payerPublicKey: PublicKey,
  requirement: PaymentRequirement
): Promise<BuildTransactionResult> {
  const transaction = new Transaction();
  const recipientPublicKey = new PublicKey(requirement.recipient);
  const referencePublicKey = new PublicKey(requirement.reference);

  const price = requirement.price;
  // Exact integer base units — never float maths on money.
  const rawAmount = toBaseUnits(price.amount, price.decimals);

  if (price.currency === 'SOL') {
    // Native SOL transfer instruction
    const transferIx = SystemProgram.transfer({
      fromPubkey: payerPublicKey,
      toPubkey: recipientPublicKey,
      lamports: rawAmount,
    });

    // Attach reference key to transfer instruction accounts
    transferIx.keys.push({
      pubkey: referencePublicKey,
      isWritable: false,
      isSigner: false,
    });

    transaction.add(transferIx);
  } else {
    // SPL Token Transfer (USDC)
    const mintPublicKey = new PublicKey(price.mint);

    const payerATA = await getAssociatedTokenAddress(mintPublicKey, payerPublicKey);
    const recipientATA = await getAssociatedTokenAddress(mintPublicKey, recipientPublicKey);

    // Check if recipient ATA exists on-chain
    const recipientAccountInfo = await connection.getAccountInfo(recipientATA);
    if (!recipientAccountInfo) {
      // Create recipient ATA if missing
      transaction.add(
        createAssociatedTokenAccountInstruction(
          payerPublicKey,
          recipientATA,
          recipientPublicKey,
          mintPublicKey
        )
      );
    }

    // Build SPL Token TransferChecked instruction
    const transferIx = createTransferCheckedInstruction(
      payerATA,
      mintPublicKey,
      recipientATA,
      payerPublicKey,
      rawAmount,
      price.decimals
    );

    // Attach reference key for correlation & index lookup
    transferIx.keys.push({
      pubkey: referencePublicKey,
      isWritable: false,
      isSigner: false,
    });

    transaction.add(transferIx);
  }

  // Attach SPL Memo instruction
  if (requirement.memo) {
    const memoInstruction = new TransactionInstruction({
      keys: [{ pubkey: payerPublicKey, isSigner: true, isWritable: false }],
      programId: new PublicKey(SOLANA_CONFIG.MEMO_PROGRAM_ID),
      // TextEncoder keeps this working in the browser bundle, where Buffer is not global.
      data: Buffer.from(new TextEncoder().encode(requirement.memo)),
    });
    transaction.add(memoInstruction);
  }

  // Set recent blockhash & fee payer
  const { blockhash } = await connection.getLatestBlockhash('confirmed');
  transaction.recentBlockhash = blockhash;
  transaction.feePayer = payerPublicKey;

  return {
    transaction,
    reference: requirement.reference,
  };
}
