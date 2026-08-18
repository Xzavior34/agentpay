'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { Keypair, PublicKey } from '@solana/web3.js';
import { AgentRunner, AgentRunResult } from '@/lib/agent/runner';
import { AgentEvent, PaymentRequirement } from '@/lib/gateway/types';
import { getExplorerTxUrl, getExplorerAddressUrl } from '@/lib/solana/config';
import { getSolBalance } from '@/lib/solana/balance';
import {
  Bot,
  Play,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Terminal,
  ShieldCheck,
  Key,
  Wallet,
  Droplets,
} from 'lucide-react';

interface AgentSimulatorProps {
  initialEndpoint?: string;
}

const ENDPOINTS = [
  { value: '/api/demo/market-intelligence', label: 'GET /api/demo/market-intelligence — 0.001 SOL' },
  { value: '/api/demo/ai-research', label: 'GET /api/demo/ai-research — 0.005 SOL' },
  { value: '/api/demo/market-intelligence-usdc', label: 'GET /api/demo/market-intelligence-usdc — 0.01 USDC' },
];

type FundingState = 'idle' | 'funding' | 'success' | 'failed';

export function AgentSimulator({ initialEndpoint = '/api/demo/market-intelligence' }: AgentSimulatorProps) {
  const { publicKey, signTransaction, connected } = useWallet();

  const [endpoint, setEndpoint] = useState(initialEndpoint);
  const [walletMode, setWalletMode] = useState<'agent' | 'user'>('agent');
  const [agentKeypair, setAgentKeypair] = useState<Keypair | null>(null);
  const [agentBalance, setAgentBalance] = useState<number | null>(null);
  const [balanceCheckedAt, setBalanceCheckedAt] = useState<string | null>(null);
  const [fundingState, setFundingState] = useState<FundingState>('idle');
  const [fundingMessage, setFundingMessage] = useState<string | null>(null);

  const [running, setRunning] = useState(false);
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'requirement' | 'tx' | 'payload'>('overview');
  const [finalResult, setFinalResult] = useState<AgentRunResult | null>(null);

  const activePublicKey: PublicKey | null =
    walletMode === 'agent' ? (agentKeypair?.publicKey ?? null) : (publicKey ?? null);

  /**
   * Reads the on-chain balance of the address passed in. It deliberately takes
   * the address as an argument rather than deriving one internally, so it can
   * never end up querying a freshly generated throwaway key.
   */
  const checkBalance = useCallback(async (address: PublicKey) => {
    try {
      const bal = await getSolBalance(address, 'solana-devnet');
      setAgentBalance(bal);
      setBalanceCheckedAt(new Date().toLocaleTimeString());
    } catch {
      setAgentBalance(null);
      setBalanceCheckedAt(null);
    }
  }, []);

  // Ephemeral Devnet agent identity — generated in the browser, never persisted,
  // never transmitted. Only the public key is ever displayed or sent anywhere.
  useEffect(() => {
    const key = Keypair.generate();
    setAgentKeypair(key);
    checkBalance(key.publicKey);
  }, [checkBalance]);

  useEffect(() => {
    if (activePublicKey) checkBalance(activePublicKey);
  }, [activePublicKey, checkBalance]);

  const fundAgentWallet = async () => {
    if (!activePublicKey) return;
    setFundingState('funding');
    setFundingMessage('Requesting a Devnet airdrop and re-reading the balance on-chain…');
    try {
      const res = await fetch('/api/faucet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address: activePublicKey.toBase58() }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        await checkBalance(activePublicKey);
        setFundingState('success');
        setFundingMessage(
          `Airdrop confirmed. On-chain balance went from ${Number(data.balanceBefore).toFixed(4)} to ${Number(data.balanceAfter).toFixed(4)} SOL.`
        );
      } else {
        setFundingState('failed');
        setFundingMessage(
          data.message || data.error || 'Devnet airdrop failed. The public faucet is frequently rate limited — retry shortly, or fund the address manually from faucet.solana.com.'
        );
      }
    } catch (err) {
      setFundingState('failed');
      setFundingMessage(err instanceof Error ? err.message : 'Faucet request failed.');
    }
  };

  const runAgentFlow = async () => {
    setRunning(true);
    setEvents([]);
    setFinalResult(null);
    setActiveTab('overview');

    const runner = new AgentRunner((evt) => setEvents((prev) => [...prev, evt]));

    const result = await runner.execute({
      endpoint,
      ...(walletMode === 'agent' && agentKeypair
        ? { useAgentWallet: true, agentKeypair }
        : connected && publicKey && signTransaction
          ? { walletSigner: signTransaction, walletPublicKey: publicKey }
          : {}),
    });

    setFinalResult(result);
    setRunning(false);
    if (activePublicKey) checkBalance(activePublicKey);
  };

  const requirement: PaymentRequirement | undefined =
    finalResult?.requirement ??
    (events.find((e) => e.stage === 'PAYMENT_REQUIRED_402')?.data as unknown as PaymentRequirement | undefined);

  const req402 = events.find((e) => e.stage === 'PAYMENT_REQUIRED_402')?.data as Record<string, unknown> | undefined;

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/80 backdrop-blur-xl shadow-2xl overflow-hidden">
      {/* Control panel */}
      <div className="border-b border-slate-800 bg-slate-950 p-4 sm:p-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-3 rounded-xl bg-emerald-500/10 ring-1 ring-emerald-500/30 text-emerald-400 shrink-0">
            <Bot className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-bold text-white tracking-tight">Agent Runner</h3>
              <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300 ring-1 ring-emerald-500/40">
                LIVE DEVNET — REAL TRANSACTIONS
              </span>
            </div>
            <p className="text-xs text-slate-400">
              This simulates the agent, not the payment. Every transaction below is real and settles on Solana Devnet.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={endpoint}
            onChange={(e) => setEndpoint(e.target.value)}
            disabled={running}
            className="w-full sm:w-auto rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {ENDPOINTS.map((e) => (
              <option key={e.value} value={e.value}>
                {e.label}
              </option>
            ))}
          </select>

          <div className="flex items-center rounded-lg bg-slate-950 p-1 border border-slate-800 text-xs">
            <button
              onClick={() => setWalletMode('agent')}
              className={`px-3 py-1.5 rounded-md font-medium transition-all ${
                walletMode === 'agent' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              Agent Keypair
            </button>
            <button
              onClick={() => setWalletMode('user')}
              className={`px-3 py-1.5 rounded-md font-medium transition-all ${
                walletMode === 'user' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              Browser Wallet
            </button>
          </div>

          <button
            onClick={runAgentFlow}
            disabled={running || (walletMode === 'user' && !connected)}
            className="px-5 py-2 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs hover:bg-emerald-400 disabled:opacity-50 transition-all shadow-lg flex items-center gap-2"
          >
            {running ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                <span>Executing…</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" />
                <span>Run Real Devnet Payment</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Wallet / funding status */}
      <div className="border-b border-slate-800/60 bg-slate-950/50 px-4 py-3 space-y-2 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {walletMode === 'agent' ? (
            <div className="flex flex-wrap items-center gap-2 text-slate-300 min-w-0">
              <Key className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>Ephemeral Devnet agent:</span>
              {agentKeypair ? (
                <a
                  href={getExplorerAddressUrl(agentKeypair.publicKey.toBase58())}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-emerald-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800 break-all hover:underline"
                >
                  {agentKeypair.publicKey.toBase58()}
                </a>
              ) : (
                <span className="text-slate-500">generating…</span>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2 text-slate-300 min-w-0">
              <Wallet className="h-4 w-4 text-purple-400 shrink-0" />
              <span>Connected wallet:</span>
              {connected && publicKey ? (
                <code className="font-mono text-purple-300 bg-slate-900 px-2 py-0.5 rounded border border-slate-800 break-all">
                  {publicKey.toBase58()}
                </code>
              ) : (
                <span className="text-amber-400 font-medium">Connect a wallet in the top navigation.</span>
              )}
            </div>
          )}

          <div className="flex items-center gap-3 shrink-0">
            <span className="text-slate-400">
              {agentBalance === null ? (
                'Balance unavailable'
              ) : (
                <>
                  Balance <span className="font-mono text-slate-200">{agentBalance.toFixed(4)} SOL</span>
                  {balanceCheckedAt && <span className="text-slate-600"> · read at {balanceCheckedAt}</span>}
                </>
              )}
            </span>
            <button
              onClick={fundAgentWallet}
              disabled={fundingState === 'funding' || !activePublicKey}
              className="px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-emerald-300 text-[11px] font-medium border border-slate-700 transition-colors flex items-center gap-1"
            >
              {fundingState === 'funding' ? (
                <RefreshCw className="h-3 w-3 animate-spin" />
              ) : (
                <Droplets className="h-3 w-3" />
              )}
              <span>Devnet airdrop</span>
            </button>
          </div>
        </div>

        {fundingMessage && (
          <div
            className={`rounded-lg px-3 py-2 border ${
              fundingState === 'success'
                ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
                : fundingState === 'failed'
                  ? 'border-rose-500/40 bg-rose-950/30 text-rose-300'
                  : 'border-slate-700 bg-slate-900 text-slate-300'
            }`}
          >
            {fundingState === 'funding' && 'Funding wallet… '}
            {fundingState === 'success' && 'Funding successful — balance verified on-chain. '}
            {fundingState === 'failed' && 'Funding failed. '}
            {fundingMessage}
          </div>
        )}

        {walletMode === 'agent' && (
          <p className="text-[11px] text-slate-500">
            The agent&apos;s secret key is generated in your browser for this tab only. It is never persisted, never
            displayed and never sent to the server. Devnet only — it holds no real value.
          </p>
        )}
      </div>

      {/* Timeline + inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[420px]">
        <div className="lg:col-span-6 border-b lg:border-b-0 lg:border-r border-slate-800 p-4 sm:p-6 space-y-4 max-h-[560px] overflow-y-auto">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
            <span>Lifecycle events</span>
            <span className="text-emerald-400 font-mono">{events.length}</span>
          </div>

          {events.length === 0 ? (
            <div className="py-16 text-center text-slate-500 space-y-2">
              <Terminal className="h-10 w-10 mx-auto text-slate-700" />
              <p className="text-xs">
                Fund the agent, then run the flow to watch a real HTTP 402 → Solana payment → verification cycle.
              </p>
            </div>
          ) : (
            <div className="space-y-3 relative before:absolute before:inset-y-0 before:left-3.5 before:w-0.5 before:bg-slate-800">
              {events.map((evt) => (
                <div key={evt.id} className="relative pl-8">
                  <div
                    className={`absolute left-1.5 top-1.5 h-4 w-4 rounded-full border-2 ${
                      evt.stage === 'RESOURCE_UNLOCKED' || evt.stage === 'PAYMENT_VERIFIED'
                        ? 'border-emerald-400 bg-emerald-500'
                        : evt.stage === 'PAYMENT_FAILED'
                          ? 'border-rose-500 bg-rose-600'
                          : 'border-blue-400 bg-blue-500'
                    }`}
                  />
                  <div className="rounded-lg border border-slate-800/80 bg-slate-950/70 p-3 space-y-1">
                    <div className="flex items-start justify-between gap-2 text-xs">
                      <span className="font-bold text-white">{evt.title}</span>
                      <span className="font-mono text-[10px] text-slate-500 shrink-0">
                        {new Date(evt.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-normal break-words">{evt.details}</p>
                    {typeof evt.data?.signature === 'string' && (
                      <a
                        href={getExplorerTxUrl(String(evt.data.signature))}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-400 hover:underline pt-1 break-all"
                      >
                        <span>{String(evt.data.signature)}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 bg-slate-950/60 p-4 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3 mb-4">
              {(['overview', 'requirement', 'tx', 'payload'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${
                    activeTab === tab
                      ? 'bg-slate-800 text-emerald-400 border border-slate-700'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab === 'tx' ? 'Solana Tx' : tab === 'requirement' ? '402 Requirement' : tab}
                </button>
              ))}
            </div>

            {activeTab === 'overview' &&
              (finalResult ? (
                <div
                  className={`rounded-xl p-5 border ${
                    finalResult.success
                      ? 'border-emerald-500/60 bg-emerald-950/20'
                      : 'border-rose-500/60 bg-rose-950/20'
                  }`}
                >
                  <div className="flex items-start gap-3 mb-3">
                    {finalResult.success ? (
                      <CheckCircle2 className="h-6 w-6 text-emerald-400 shrink-0" />
                    ) : (
                      <AlertTriangle className="h-6 w-6 text-rose-400 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <h4 className="text-base font-bold text-white">
                        {finalResult.success ? 'Payment verified — resource unlocked' : 'Live Devnet payment failed'}
                      </h4>
                      <span className="font-mono text-xs text-slate-400">HTTP {finalResult.statusCode}</span>
                    </div>
                  </div>

                  {finalResult.success && (
                    <ul className="text-xs text-emerald-300 space-y-1 mb-3">
                      <li>PAYMENT VERIFIED ✓</li>
                      <li>HTTP 200 ✓</li>
                      <li>RESOURCE UNLOCKED ✓</li>
                    </ul>
                  )}

                  {!finalResult.success && finalResult.error && (
                    <p className="text-xs text-rose-200 break-words mb-3">{finalResult.error}</p>
                  )}

                  {finalResult.signature && (
                    <div className="pt-3 border-t border-slate-800/80 text-xs">
                      <span className="text-slate-400">Solana transaction signature</span>
                      <div className="mt-1 font-mono text-emerald-400 bg-slate-950 p-2 rounded border border-slate-800 break-all">
                        {finalResult.signature}
                      </div>
                      <a
                        href={finalResult.explorerUrl ?? getExplorerTxUrl(finalResult.signature)}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-flex items-center gap-1.5 text-emerald-400 hover:underline font-semibold"
                      >
                        <span>View on Solana Explorer</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-6 text-center space-y-2">
                  <ShieldCheck className="h-8 w-8 text-emerald-400/60 mx-auto" />
                  <p className="text-xs text-slate-400">
                    Run the flow to inspect the real 402 requirement, the on-chain transaction and the unlocked payload.
                  </p>
                </div>
              ))}

            {activeTab === 'requirement' && (
              <div className="rounded-xl bg-slate-900 p-4 border border-slate-800 font-mono text-xs text-slate-300 space-y-1 break-all">
                {req402 ? (
                  <>
                    <div className="text-emerald-400">{'// values returned by the server in HTTP 402'}</div>
                    {Object.entries(req402).map(([k, v]) => (
                      <div key={k}>
                        <span className="text-slate-500">{k}:</span> {String(v)}
                      </div>
                    ))}
                  </>
                ) : (
                  <span className="text-slate-500">No 402 response captured yet.</span>
                )}
              </div>
            )}

            {activeTab === 'tx' && (
              <div className="rounded-xl bg-slate-900 p-4 border border-slate-800 text-xs space-y-2 font-mono text-slate-300 break-all">
                {requirement || finalResult?.signature ? (
                  <>
                    <div>
                      <span className="text-slate-500">network:</span> {requirement?.network ?? '—'}
                    </div>
                    <div>
                      <span className="text-slate-500">asset:</span> {requirement?.price.currency ?? '—'}
                    </div>
                    <div>
                      <span className="text-slate-500">mint:</span> {requirement?.price.mint ?? '—'}
                    </div>
                    <div>
                      <span className="text-slate-500">amount:</span> {requirement?.price.amount ?? '—'}
                    </div>
                    <div>
                      <span className="text-slate-500">recipient:</span> {requirement?.recipient ?? '—'}
                    </div>
                    <div>
                      <span className="text-slate-500">signature:</span> {finalResult?.signature ?? 'not submitted'}
                    </div>
                    <div>
                      <span className="text-slate-500">status:</span>{' '}
                      {finalResult ? (finalResult.success ? 'verified' : 'failed') : 'pending'}
                    </div>
                  </>
                ) : (
                  <span className="text-slate-500">No transaction yet.</span>
                )}
              </div>
            )}

            {activeTab === 'payload' && (
              <div className="rounded-xl bg-slate-900 p-4 border border-slate-800 font-mono text-xs text-emerald-300 max-h-[320px] overflow-auto">
                <pre className="whitespace-pre-wrap break-all">
                  {JSON.stringify(finalResult?.data ?? { message: 'Resource locked. Complete a verified payment to unlock.' }, null, 2)}
                </pre>
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2">
            <span>Scheme: x402-solana-v1 (AgentPay&apos;s own scheme — see docs)</span>
            <span className="font-mono text-emerald-400">Verified server-side via Solana RPC</span>
          </div>
        </div>
      </div>
    </div>
  );
}
