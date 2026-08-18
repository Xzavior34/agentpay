import React from 'react';
import Link from 'next/link';
import { AgentSimulator } from '@/components/agent-simulator';
import { ArchitectureFlow } from '@/components/architecture-flow';
import { ShieldCheck, Github, FileText, Zap, ArrowRight, ExternalLink } from 'lucide-react';

export const metadata = {
  title: 'Live Devnet Demo | AgentPay',
  description: 'Watch an AI agent hit an HTTP 402, pay on Solana Devnet, and unlock the resource after server-side verification.',
};

const GITHUB_URL = process.env.NEXT_PUBLIC_GITHUB_URL;

export default function GrantDemoPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <div className="rounded-2xl border border-emerald-500/40 bg-gradient-to-r from-emerald-950/40 via-slate-900 to-purple-950/40 p-6 sm:p-8 backdrop-blur-xl ring-1 ring-emerald-500/20">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 min-w-0">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400 ring-1 ring-emerald-500/30">
              <ShieldCheck className="h-4 w-4" />
              <span>LIVE DEVNET DEMO</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">AgentPay</h1>
            <p className="text-sm text-slate-300">APIs that AI agents can pay for.</p>
            <p className="text-xs sm:text-sm text-slate-400 max-w-2xl leading-relaxed">
              An agent requests a protected API. The server answers <code className="text-emerald-400">402 Payment Required</code> with
              machine-readable payment requirements. The agent pays on Solana Devnet, the server independently verifies the
              transaction against those requirements, and only then returns the resource. Every transaction here is real
              — there is no simulated fallback.
            </p>
          </div>

          <div className="rounded-xl bg-slate-950/80 p-4 border border-slate-800 text-xs space-y-1 font-mono text-slate-300 shrink-0">
            <div className="text-emerald-400 font-bold">Real Solana Devnet transaction</div>
            <div>Machine-readable 402 requirements</div>
            <div>Independent server-side RPC verification</div>
            <div>Reference correlation + replay protection</div>
          </div>
        </div>
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <Zap className="h-5 w-5 text-emerald-400" />
          <span>Machine payment lifecycle</span>
        </h2>
        <AgentSimulator initialEndpoint="/api/demo/market-intelligence" />
        <p className="text-xs text-slate-500">
          Devnet SOL has no monetary value. If the airdrop is rate limited, fund the displayed agent address from any
          public Devnet faucet and press run again.
        </p>
      </section>

      <section className="space-y-4 pt-4">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <FileText className="h-5 w-5 text-purple-400" />
          <span>Under the hood</span>
        </h2>
        <ArchitectureFlow />
      </section>

      <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-300">
        <span>Solana Devnet MVP · developer infrastructure prototype · not production payment infrastructure.</span>
        <div className="flex items-center gap-4">
          <Link href="/docs" className="hover:text-emerald-400 transition-colors flex items-center gap-1">
            <span>Read the docs</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          {GITHUB_URL && (
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              className="hover:text-emerald-400 transition-colors flex items-center gap-1 font-semibold text-white"
            >
              <Github className="h-4 w-4" />
              <span>Repository</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      </section>
    </div>
  );
}
