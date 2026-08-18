import { PaidAPIEndpoint, VerifiedPayment } from './types';
import { getMerchantWallet } from '../solana/config';

// In-Memory Storage for Demo & Local Runtime Persistence
class AgentPayStore {
  private apis: Map<string, PaidAPIEndpoint> = new Map();
  private verifiedPayments: Map<string, VerifiedPayment> = new Map();
  private spentSignatures: Set<string> = new Set();
  private spentReferences: Set<string> = new Set();

  constructor() {
    this.seedDefaultAPIs();
  }

  private seedDefaultAPIs() {
    const defaultAPIs: PaidAPIEndpoint[] = [
      {
        id: 'api_market_intel',
        slug: 'market-intelligence',
        name: 'Market Intelligence API',
        description: 'Real-time financial, macroeconomic, and crypto sentiment intelligence feed.',
        priceAmount: '0.001',
        currency: 'SOL',
        recipientWallet: getMerchantWallet(),
        network: 'solana-devnet',
        createdAt: new Date().toISOString(),
        requestCount: 0,
        revenueTotal: 0,
        active: true,
      },
      {
        id: 'api_ai_research',
        slug: 'ai-research',
        name: 'AI Research Snapshot API',
        description: 'Curated vector embeddings, paper summaries, and research synthesis.',
        priceAmount: '0.005',
        currency: 'SOL',
        recipientWallet: getMerchantWallet(),
        network: 'solana-devnet',
        createdAt: new Date().toISOString(),
        requestCount: 0,
        revenueTotal: 0,
        active: true,
      },
      {
        id: 'api_market_intel_usdc',
        slug: 'market-intelligence-usdc',
        name: 'Market Intelligence API (USDC)',
        description: 'Same feed priced in Devnet USDC — requires SPL USDC balance in payer wallet.',
        priceAmount: '0.01',
        currency: 'USDC',
        recipientWallet: getMerchantWallet(),
        network: 'solana-devnet',
        createdAt: new Date().toISOString(),
        requestCount: 0,
        revenueTotal: 0,
        active: true,
      },
    ];

    defaultAPIs.forEach((api) => this.apis.set(api.slug, api));
  }

  // API Endpoints Management
  public getAPIBySlug(slug: string): PaidAPIEndpoint | undefined {
    return this.apis.get(slug);
  }

  public getAllAPIs(): PaidAPIEndpoint[] {
    return Array.from(this.apis.values());
  }

  public addAPI(api: PaidAPIEndpoint): PaidAPIEndpoint {
    this.apis.set(api.slug, api);
    return api;
  }

  public incrementAPIStats(slug: string, priceAmount: number) {
    const api = this.apis.get(slug);
    if (api) {
      api.requestCount += 1;
      api.revenueTotal += priceAmount;
      this.apis.set(slug, api);
    }
  }

  // Replay Protection Registry
  public isSignatureSpent(signature: string): boolean {
    return this.spentSignatures.has(signature);
  }

  public isReferenceSpent(reference: string): boolean {
    return this.spentReferences.has(reference);
  }

  /**
   * Burns a signature (and its reference) so it can never unlock a resource
   * twice. Returns false if the signature was already consumed — this is the
   * check-and-set that makes replay protection safe against two concurrent
   * requests carrying the same proof within a single instance.
   *
   * NOTE: this registry is in-memory and per-instance. See
   * KNOWN_LIMITATIONS.md — a multi-instance production deployment needs a
   * shared atomic store (Redis/Postgres) instead.
   */
  public recordVerifiedPayment(payment: VerifiedPayment, reference?: string): boolean {
    if (this.spentSignatures.has(payment.signature)) {
      return false;
    }
    if (reference && this.spentReferences.has(reference)) {
      return false;
    }
    this.spentSignatures.add(payment.signature);
    if (reference) {
      this.spentReferences.add(reference);
    }
    this.verifiedPayments.set(payment.signature, payment);
    return true;
  }

  /** Test-only helper so replay state does not leak between test cases. */
  public resetPaymentState() {
    this.spentSignatures.clear();
    this.spentReferences.clear();
    this.verifiedPayments.clear();
  }

  public getAllVerifiedPayments(): VerifiedPayment[] {
    return Array.from(this.verifiedPayments.values()).sort(
      (a, b) => new Date(b.verifiedAt).getTime() - new Date(a.verifiedAt).getTime()
    );
  }
}

// Global Singleton for Next.js hot-reloading stability
const globalForStore = globalThis as unknown as { agentPayStore?: AgentPayStore };

export const store = globalForStore.agentPayStore || new AgentPayStore();

if (process.env.NODE_ENV !== 'production') {
  globalForStore.agentPayStore = store;
}
