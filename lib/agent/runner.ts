import { Keypair, Connection, PublicKey, Transaction, VersionedTransaction } from '@solana/web3.js';
import { AgentEvent, PaymentRequirement, HTTP402Response } from '../gateway/types';
import { buildSolanaPaymentTransaction } from '../solana/transaction';
import { getRpcEndpoint, getExplorerTxUrl } from '../solana/config';

export type EventCallback = (event: AgentEvent) => void;
export type WalletSigner = (tx: Transaction) => Promise<Transaction | VersionedTransaction>;

export interface RunAgentOptions {
  endpoint: string;
  /** Autonomous ephemeral keypair mode (Devnet only). */
  useAgentWallet?: boolean;
  agentKeypair?: Keypair;
  /** Browser wallet mode (Phantom / Solflare). */
  walletSigner?: WalletSigner;
  walletPublicKey?: PublicKey;
  onEvent?: EventCallback;
}

export interface AgentRunResult {
  success: boolean;
  statusCode: number;
  data?: unknown;
  error?: string;
  signature?: string;
  explorerUrl?: string;
  requirement?: PaymentRequirement;
  events: AgentEvent[];
}

/**
 * Executes the full machine-payment lifecycle against a protected endpoint.
 *
 * There is no simulated transaction path here. If a real Solana transaction
 * cannot be submitted and confirmed, the run fails and the resource stays
 * locked — a fake signature is never produced.
 */
export class AgentRunner {
  private events: AgentEvent[] = [];
  private onEvent?: EventCallback;

  constructor(onEvent?: EventCallback) {
    this.onEvent = onEvent;
  }

  private emit(
    stage: AgentEvent['stage'],
    title: string,
    details: string,
    data?: Record<string, unknown>
  ) {
    const event: AgentEvent = {
      id: `evt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toISOString(),
      stage,
      title,
      details,
      data,
    };
    this.events.push(event);
    this.onEvent?.(event);
  }

  public async execute(options: RunAgentOptions): Promise<AgentRunResult> {
    this.events = [];
    const endpoint = options.endpoint;

    this.emit('AGENT_INITIATED', 'Agent session active', `Target resource: GET ${endpoint}`);
    this.emit('REQUEST_SENT', 'Requesting resource without payment', `GET ${endpoint}`);

    const response = await fetch(endpoint, { method: 'GET', headers: { Accept: 'application/json' } });

    if (response.status !== 402) {
      this.emit(
        'PAYMENT_FAILED',
        'Unexpected response',
        `Expected HTTP 402 Payment Required, received HTTP ${response.status}.`
      );
      return {
        success: false,
        statusCode: response.status,
        error: `Expected HTTP 402, received HTTP ${response.status}`,
        events: this.events,
      };
    }

    const responseData = (await response.json()) as HTTP402Response;
    const requirement = responseData.paymentRequirement;
    const requirementToken = responseData.requirementToken;

    if (!requirement || !requirementToken) {
      this.emit('PAYMENT_FAILED', 'Malformed 402 response', 'Server did not return a signed payment requirement.');
      return { success: false, statusCode: 402, error: 'Malformed 402 response', events: this.events };
    }

    this.emit(
      'PAYMENT_REQUIRED_402',
      'HTTP 402 Payment Required',
      `${requirement.price.amount} ${requirement.price.currency} on ${requirement.network}`,
      {
        requirementId: requirement.id,
        recipient: requirement.recipient,
        network: requirement.network,
        amount: requirement.price.amount,
        currency: requirement.price.currency,
        mint: requirement.price.mint,
        reference: requirement.reference,
        expiresAt: requirement.expiresAt,
      }
    );

    this.emit(
      'REQUIREMENTS_PARSED',
      'Payment requirements parsed',
      `Scheme ${requirement.scheme}. Reference ${requirement.reference} will be attached to the transfer so the server can correlate this payment with this request.`
    );

    const connection = new Connection(getRpcEndpoint(requirement.network), 'confirmed');
    const payerPublicKey = options.useAgentWallet ? options.agentKeypair?.publicKey : options.walletPublicKey;

    if (!payerPublicKey) {
      this.emit(
        'PAYMENT_FAILED',
        'No signing method available',
        'Live Devnet payment requires either an ephemeral agent keypair or a connected browser wallet. No fallback or simulated transaction is used.'
      );
      return {
        success: false,
        statusCode: 402,
        error: 'No wallet or agent keypair available for signing.',
        requirement,
        events: this.events,
      };
    }

    this.emit(
      'PAYMENT_CONSTRUCTED',
      'Constructing Solana transaction',
      `Building ${requirement.price.currency} transfer of ${requirement.price.amount} from ${payerPublicKey.toBase58()} to ${requirement.recipient}.`
    );

    let signature = '';
    try {
      const { transaction } = await buildSolanaPaymentTransaction(connection, payerPublicKey, requirement);

      let rawTx: Uint8Array;
      if (options.useAgentWallet && options.agentKeypair) {
        transaction.sign(options.agentKeypair);
        this.emit('TRANSACTION_SUBMITTED', 'Submitting transaction', 'Ephemeral agent keypair signed the transaction.');
        rawTx = transaction.serialize();
      } else if (options.walletSigner) {
        this.emit(
          'WALLET_APPROVAL_REQUIRED',
          'Wallet approval required',
          'Requesting a signature from the connected browser wallet.'
        );
        const signed = await options.walletSigner(transaction);
        this.emit('TRANSACTION_SUBMITTED', 'Submitting transaction', 'Wallet returned a signed transaction.');
        rawTx = signed.serialize();
      } else {
        throw new Error('No signer available.');
      }

      signature = await connection.sendRawTransaction(rawTx, {
        skipPreflight: false,
        preflightCommitment: 'confirmed',
      });

      const latest = await connection.getLatestBlockhash('confirmed');
      const confirmation = await connection.confirmTransaction(
        { signature, blockhash: latest.blockhash, lastValidBlockHeight: latest.lastValidBlockHeight },
        'confirmed'
      );

      if (confirmation.value.err) {
        throw new Error(`Transaction failed on-chain: ${JSON.stringify(confirmation.value.err)}`);
      }

      this.emit(
        'CONFIRMATION_RECEIVED',
        'Transaction confirmed on-chain',
        `Confirmed on ${requirement.network}.`,
        { signature, explorerUrl: getExplorerTxUrl(signature, requirement.network) }
      );
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      this.emit(
        'PAYMENT_FAILED',
        'Solana transaction failed',
        `${message}${message.toLowerCase().includes('insufficient') ? ' — fund the payer wallet with Devnet SOL and retry.' : ''}`
      );
      return { success: false, statusCode: 402, error: message, requirement, events: this.events };
    }

    this.emit(
      'RETRY_WITH_PROOF',
      'Retrying request with payment proof',
      'Presenting the transaction signature and the server-signed requirement token.'
    );

    const retriedResponse = await fetch(endpoint, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'X-Payment-Proof': signature,
        'X-Payment-Proof-Details': JSON.stringify({ requirementToken }),
      },
    });

    const explorerUrl = getExplorerTxUrl(signature, requirement.network);

    if (retriedResponse.ok) {
      const data = await retriedResponse.json();
      this.emit(
        'PAYMENT_VERIFIED',
        'Server verified the payment',
        'The server independently fetched the transaction from Solana RPC and checked network, recipient, amount, reference and replay status.'
      );
      this.emit('RESOURCE_UNLOCKED', 'HTTP 200 — resource unlocked', 'Protected payload delivered.', { data });
      return { success: true, statusCode: 200, data, signature, explorerUrl, requirement, events: this.events };
    }

    const errData = await retriedResponse.json().catch(() => ({}) as Record<string, unknown>);
    const errMessage = String(
      (errData as { message?: string; error?: string }).message ??
        (errData as { error?: string }).error ??
        'Verification failed'
    );
    this.emit(
      'PAYMENT_FAILED',
      'Server rejected the payment proof',
      `HTTP ${retriedResponse.status}: ${errMessage}`,
      { error: errData, signature }
    );

    return {
      success: false,
      statusCode: retriedResponse.status,
      error: errMessage,
      signature,
      explorerUrl,
      requirement,
      events: this.events,
    };
  }
}
