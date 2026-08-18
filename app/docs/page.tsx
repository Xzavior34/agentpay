import React from 'react';
import { ArchitectureFlow } from '@/components/architecture-flow';
import { FileText, ShieldCheck, Zap, Code2, Terminal } from 'lucide-react';

export const metadata = {
  title: 'Documentation | AgentPay',
  description: 'Developer documentation, protocol specification, and Solana payment verifier guide for AgentPay.',
};

export default function DocsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-12">
      
      {/* Doc Header */}
      <div className="space-y-3 border-b border-slate-800 pb-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-purple-950/60 px-3 py-1 text-xs font-semibold text-purple-300 ring-1 ring-purple-500/30">
          <FileText className="h-3.5 w-3.5" />
          <span>Technical Documentation</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          AgentPay Infrastructure Guide
        </h1>
        <p className="text-sm text-slate-300 max-w-3xl leading-relaxed">
          AgentPay protects an API resource with a machine-readable HTTP 402 payment requirement, then verifies
          settlement on Solana Devnet before releasing the resource. The demo endpoints price in native SOL by
          default; a Devnet USDC endpoint is included for SPL-token settlement.
        </p>
      </div>

      {/* Quick Start Section */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Zap className="h-5 w-5 text-emerald-400" />
          <span>Quick Start (3-Minute Integration)</span>
        </h2>
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 space-y-4 text-xs text-slate-300 leading-relaxed">
          <p>
            When an agent sends an unauthenticated request to an AgentPay-protected route, the gateway responds with HTTP 402. The response contains machine-readable headers and a JSON payload detailing the price, currency, recipient wallet, and reference key.
          </p>

          <div className="rounded-lg bg-slate-950 p-4 font-mono text-emerald-300 border border-slate-800 space-y-2">
            <div className="text-slate-400 font-semibold">{'// 1. Handle HTTP 402 Response'}</div>
            <div>GET /api/demo/market-intelligence HTTP/1.1</div>
            <div className="text-amber-400">← 402 Payment Required</div>
            <div className="pt-2 text-slate-400 font-semibold">{'// 2. Machine Payment Headers'}</div>
            <div>X-Payment-Required: true</div>
            <div>X-Payment-Amount: 0.001</div>
            <div>X-Payment-Currency: SOL</div>
            <div>X-Payment-Network: solana-devnet</div>
            <div>X-Payment-Recipient: &lt;merchant public key&gt;</div>
            <div>X-Payment-Reference: &lt;per-request reference pubkey&gt;</div>
            <div>X-Payment-Requirement-Token: &lt;server-signed requirement&gt;</div>
          </div>
        </div>
      </section>

      {/* Protocol Spec Section */}
      <section id="x402-protocol" className="space-y-4 pt-4">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Code2 className="h-5 w-5 text-purple-400" />
          <span>The x402-solana-v1 scheme</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 space-y-3">
            <h3 className="text-sm font-bold text-white">402 Payment Requirement Payload</h3>
            <p className="text-xs text-slate-400">
              Machine-readable JSON delivered on HTTP 402. <code>x402-solana-v1</code> is AgentPay&apos;s own
              scheme name; this project does not claim conformance with any external x402 specification.
            </p>
            <div className="rounded-lg bg-slate-950 p-3 font-mono text-[11px] text-emerald-300 border border-slate-800 overflow-x-auto">
              <pre>{`{
  "status": 402,
  "error": "Payment Required",
  "paymentRequirement": {
    "id": "req_...",
    "scheme": "x402-solana-v1",
    "network": "solana-devnet",
    "resource": "market-intelligence",
    "recipient": "<merchant public key>",
    "price": {
      "amount": "0.001",
      "currency": "SOL",
      "mint": "11111111111111111111111111111111",
      "decimals": 9
    },
    "reference": "<per-request reference pubkey>",
    "memo": "AgentPay:market-intelligence:req_...",
    "issuedAt": "...",
    "expiresAt": "..."
  },
  "requirementToken": "v1.<payload>.<hmac>"
}`}</pre>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 space-y-3">
            <h3 className="text-sm font-bold text-white">Payment Proof Retry Header</h3>
            <p className="text-xs text-slate-400">
              Submitted on the retried request after the transaction confirms. The client echoes back the
              server-signed requirement, so amount, recipient, mint, network and expiry all come from the
              server — never from the client.
            </p>
            <div className="rounded-lg bg-slate-950 p-3 font-mono text-[11px] text-emerald-300 border border-slate-800 overflow-x-auto">
              <pre>{`GET /api/demo/market-intelligence HTTP/1.1
Host: your-agentpay-deployment
X-Payment-Proof: <transaction signature>
X-Payment-Proof-Details: {
  "requirementToken": "v1.<payload>.<hmac>"
}`}</pre>
            </div>
          </div>

        </div>
      </section>

      {/* Interactive Architecture Diagram */}
      <section className="pt-4">
        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <Terminal className="h-5 w-5 text-emerald-400" />
          <span>Interactive Machine Protocol Flow</span>
        </h2>
        <ArchitectureFlow />
      </section>

      {/* Security & Replay Protection */}
      <section id="security" className="space-y-4 pt-4">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-emerald-400" />
          <span>Security Model & Replay Protection</span>
        </h2>

        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 space-y-4 text-xs text-slate-300 leading-relaxed">
          <p>
            The server treats the client as untrusted and re-derives every expected value itself. This is a Devnet
            MVP — see <code>SECURITY.md</code> and <code>KNOWN_LIMITATIONS.md</code> for what it does not do.
          </p>

          <ul className="space-y-2.5 list-disc pl-5 text-slate-300">
            <li>
              <strong>Independent on-chain verification</strong>: the gateway never trusts client-reported success. It calls
              <code>getSignatureStatuses</code> and <code>getParsedTransaction</code> itself and checks the RPC&apos;s genesis
              hash so a transaction from another cluster cannot be substituted.
            </li>
            <li>
              <strong>Replay protection</strong>: spent transaction signatures and requirement references are burned in an
              in-memory registry before success is returned. Reusing a signature yields HTTP 402 with code
              <code>SIGNATURE_REPLAYED</code>. The registry is per-instance and resets on restart.
            </li>
            <li>
              <strong>Amount, asset and recipient</strong>: the verifier computes the net balance delta credited to the
              expected recipient — lamports for SOL, raw SPL units for token payments — in exact integer maths, and
              requires it to meet or exceed the required amount.
            </li>
            <li>
              <strong>Request correlation</strong>: each 402 issues a unique reference public key that must appear in the
              transaction, so an unrelated payment of the right size cannot be reused.
            </li>
            <li>
              <strong>No key exposure</strong>: private keys are never requested, stored or transmitted. Signing happens in
              the browser, either with an ephemeral Devnet keypair or a wallet adapter.
            </li>
          </ul>
        </div>
      </section>

    </div>
  );
}
