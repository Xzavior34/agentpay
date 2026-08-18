'use client';

import React, { useState } from 'react';
import { ArrowRight, Bot, Server, ShieldCheck, RefreshCw } from 'lucide-react';

interface StageInfo {
  number: number;
  title: string;
  actor: 'AI Agent' | 'AgentPay Gateway' | 'Solana Network';
  httpStatus?: string;
  description: string;
  payload: string;
}

export function ArchitectureFlow() {
  const [activeStep, setActiveStep] = useState(1);

  const stages: StageInfo[] = [
    {
      number: 1,
      title: '1. Unauthenticated GET Request',
      actor: 'AI Agent',
      httpStatus: 'GET /api/demo/market-intelligence',
      description: 'An AI agent or client application requests a paid API resource without traditional subscription credentials or API keys.',
      payload: `// Agent Request
GET /api/demo/market-intelligence HTTP/1.1
Host: your-agentpay-deployment
Accept: application/json`,
    },
    {
      number: 2,
      title: '2. HTTP 402 Payment Required',
      actor: 'AgentPay Gateway',
      httpStatus: 'HTTP/1.1 402 Payment Required',
      description: 'The gateway intercepts the request and responds with HTTP 402 containing machine-readable payment specs (price, recipient wallet, SPL token mint, reference key).',
      payload: `HTTP/1.1 402 Payment Required
X-Payment-Required: true
X-Payment-Amount: 0.001
X-Payment-Currency: SOL
X-Payment-Network: solana-devnet
X-Payment-Recipient: <merchant public key>
X-Payment-Reference: <per-request reference pubkey>
X-Payment-Requirement-Token: v1.<payload>.<hmac>

{
  "status": 402,
  "error": "Payment Required",
  "paymentRequirement": {
    "scheme": "x402-solana-v1",
    "network": "solana-devnet",
    "price": { "amount": "0.001", "currency": "SOL" }
  }
}`,
    },
    {
      number: 3,
      title: '3. Parse Specs & Build Solana Tx',
      actor: 'AI Agent',
      description: 'The agent parses the requirement, builds a native SOL transfer (or an SPL transferChecked for the USDC endpoint), and attaches the per-request reference key and memo for correlation.',
      payload: `// Agent Payment Construction
const tx = new Transaction();
// Native SOL by default; SPL transferChecked for the USDC endpoint.
const ix = SystemProgram.transfer({ fromPubkey: payer, toPubkey: recipient, lamports: 1_000_000n });
// The reference makes this payment provably belong to this request.
ix.keys.push({ pubkey: reference, isSigner: false, isWritable: false });
tx.add(ix).add(memoInstruction(requirement.memo));`,
    },
    {
      number: 4,
      title: '4. Sign & Submit to Solana',
      actor: 'Solana Network',
      description: 'The transaction is signed (via connected wallet or autonomous keypair) and broadcast to the Solana Devnet validator network and awaits confirmation.',
      payload: `// Broadcast to Solana Devnet RPC
const signature = await connection.sendRawTransaction(signedTx.serialize());
await connection.confirmTransaction(signature, 'confirmed');

// The signature returned here is the only proof the agent presents.
// No signature is ever generated locally or simulated.`,
    },
    {
      number: 5,
      title: '5. Retry Request with Payment Proof',
      actor: 'AI Agent',
      httpStatus: 'GET /api/demo/market-intelligence',
      description: 'The agent retries the API request attaching the Solana transaction signature in the X-Payment-Proof header.',
      payload: `GET /api/demo/market-intelligence HTTP/1.1
Host: your-agentpay-deployment
X-Payment-Proof: <transaction signature>
X-Payment-Proof-Details: {"requirementToken": "v1.<payload>.<hmac>"}`,
    },
    {
      number: 6,
      title: '6. On-Chain RPC Verification',
      actor: 'AgentPay Gateway',
      description: 'The server re-derives the expected payment from its own signed requirement, then checks the cluster, confirmation status, recipient, asset, amount, reference correlation and replay status against the real transaction.',
      payload: `// Server Verification Logic
assert(await connection.getGenesisHash() === DEVNET_GENESIS);   // right cluster
const status = await connection.getSignatureStatuses([signature]);
assert(status.confirmationStatus === 'confirmed' || 'finalized');
const tx = await connection.getParsedTransaction(signature, { commitment: 'confirmed' });
assert(tx.meta.err === null);
assert(creditedToRecipient >= requiredBaseUnits);                // exact integer maths
assert(accountKeys.includes(requirement.reference));             // this request
assert(store.recordVerifiedPayment(...));                        // burn, once only`,
    },
    {
      number: 7,
      title: '7. HTTP 200 OK - Resource Unlocked',
      actor: 'AgentPay Gateway',
      httpStatus: 'HTTP/1.1 200 OK',
      description: 'Payment verification succeeds. The gateway unlocks and returns the protected payload data with X-Payment-Verified header.',
      payload: `HTTP/1.1 200 OK
X-Payment-Verified: true

{
  "status": 200,
  "resource": "market-intelligence",
  "data": {
    "marketSentiment": { "solana": { "score": 94.2 } }
  }
}`,
    },
  ];

  const currentStage = stages[activeStep - 1];

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8 backdrop-blur-xl shadow-2xl">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400 ring-1 ring-emerald-500/30 mb-2">
            <RefreshCw className="h-3.5 w-3.5 animate-spin text-emerald-400" />
            <span>Interactive Machine Protocol Flow</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            How AgentPay Settles Microtransactions
          </h3>
        </div>
        
        {/* Step Selector Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 md:pb-0 scrollbar-none">
          {stages.map((stg) => (
            <button
              key={stg.number}
              onClick={() => setActiveStep(stg.number)}
              className={`flex h-9 w-9 items-center justify-center rounded-lg text-xs font-bold transition-all ${
                activeStep === stg.number
                  ? 'bg-emerald-500 text-slate-950 ring-2 ring-emerald-400 shadow-lg scale-105'
                  : 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700'
              }`}
            >
              {stg.number}
            </button>
          ))}
        </div>
      </div>

      {/* Visual Pipeline Nodes */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        
        {/* Node 1: AI Agent */}
        <div
          className={`rounded-xl p-5 border transition-all ${
            currentStage.actor === 'AI Agent'
              ? 'border-emerald-500/60 bg-emerald-950/20 ring-1 ring-emerald-500/30'
              : 'border-slate-800 bg-slate-950/50 opacity-70'
          }`}
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2.5 rounded-lg bg-emerald-500/20 text-emerald-400">
              <Bot className="h-6 w-6" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white">AI Agent Client</h4>
              <p className="text-xs text-slate-400">Autonomous Requestor</p>
            </div>
          </div>
          <div className="text-xs text-slate-300">
            Parses the 402 requirement, builds and signs a Solana transfer, retries with proof.
          </div>
        </div>

        {/* Node 2: AgentPay Gateway */}
        <div
          className={`rounded-xl p-5 border transition-all ${
            currentStage.actor === 'AgentPay Gateway'
              ? 'border-emerald-500/60 bg-emerald-950/20 ring-1 ring-emerald-500/30'
              : 'border-slate-800 bg-slate-950/50 opacity-70'
          }`}
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2.5 rounded-lg bg-blue-500/20 text-blue-400">
              <Server className="h-6 w-6" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white">AgentPay Gateway</h4>
              <p className="text-xs text-slate-400">Micro-Pricing Middleware</p>
            </div>
          </div>
          <div className="text-xs text-slate-300">
            Issues HTTP 402 requirements & verifies transaction on Solana RPC.
          </div>
        </div>

        {/* Node 3: Solana Network */}
        <div
          className={`rounded-xl p-5 border transition-all ${
            currentStage.actor === 'Solana Network'
              ? 'border-purple-500/60 bg-purple-950/20 ring-1 ring-purple-500/30'
              : 'border-slate-800 bg-slate-950/50 opacity-70'
          }`}
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2.5 rounded-lg bg-purple-500/20 text-purple-400">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white">Solana Devnet RPC</h4>
              <p className="text-xs text-slate-400">Sub-Second Settlement</p>
            </div>
          </div>
          <div className="text-xs text-slate-300">
            On-chain consensus, immutable ledger, reference key indexing.
          </div>
        </div>

      </div>

      {/* Stage Detail Card & Code Inspector */}
      <div className="rounded-xl border border-slate-800 bg-slate-950 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-xs font-bold text-slate-950">
              {currentStage.number}
            </span>
            <h4 className="text-base font-semibold text-white">{currentStage.title}</h4>
          </div>
          {currentStage.httpStatus && (
            <span className="font-mono text-xs px-2.5 py-1 rounded bg-slate-900 text-emerald-400 border border-slate-800">
              {currentStage.httpStatus}
            </span>
          )}
        </div>

        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
          {currentStage.description}
        </p>

        {/* Code Payload Inspector */}
        <div className="rounded-lg bg-slate-900/90 border border-slate-800/80 p-4 font-mono text-xs text-emerald-300 overflow-x-auto">
          <pre>{currentStage.payload}</pre>
        </div>

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between pt-2">
          <button
            disabled={activeStep === 1}
            onClick={() => setActiveStep((prev) => Math.max(1, prev - 1))}
            className="px-4 py-2 rounded-lg text-xs font-medium bg-slate-800 text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-700 transition-colors"
          >
            ← Previous Step
          </button>
          <button
            disabled={activeStep === stages.length}
            onClick={() => setActiveStep((prev) => Math.min(stages.length, prev + 1))}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-500 text-slate-950 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-emerald-400 transition-colors flex items-center gap-1.5"
          >
            <span>Next Step</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
