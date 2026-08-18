import React from 'react';
import { XCircle, CheckCircle2, CreditCard, Zap, ShieldCheck } from 'lucide-react';

export function APIKeyComparison() {
  return (
    <div className="my-12 grid grid-cols-1 md:grid-cols-2 gap-6">
      
      {/* Traditional API Card */}
      <div className="rounded-2xl border border-rose-900/40 bg-slate-900/40 p-6 sm:p-8 backdrop-blur-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <CreditCard className="h-32 w-32 text-rose-500" />
        </div>
        <div className="flex items-center gap-2 text-rose-400 font-semibold text-xs uppercase tracking-wider mb-2">
          <XCircle className="h-4 w-4 text-rose-500" />
          <span>Traditional SaaS API Model</span>
        </div>
        <h3 className="text-xl font-bold text-white mb-4">Human Friction & Locked Silos</h3>
        
        <ul className="space-y-3.5 text-xs sm:text-sm text-slate-300">
          <li className="flex items-start gap-2.5">
            <span className="text-rose-500 font-bold">•</span>
            <span>Requires human developer to register account & verify email</span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="text-rose-500 font-bold">•</span>
            <span>Manual credit card entry with $20-$100/mo minimum tiers</span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="text-rose-500 font-bold">•</span>
            <span>Manual API key generation & environment secret management</span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="text-rose-500 font-bold">•</span>
            <span>AI Agents cannot register or pay autonomously without human intervention</span>
          </li>
        </ul>

        <div className="mt-6 pt-4 border-t border-slate-800 text-xs text-rose-400/80 font-medium">
          Result: High onboarding latency, zero machine autonomy.
        </div>
      </div>

      {/* AgentPay Card */}
      <div className="rounded-2xl border border-emerald-500/40 bg-gradient-to-b from-emerald-950/20 via-slate-900/60 to-purple-950/20 p-6 sm:p-8 backdrop-blur-xl relative overflow-hidden ring-1 ring-emerald-500/20 shadow-2xl">
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <Zap className="h-32 w-32 text-emerald-400" />
        </div>
        <div className="flex items-center gap-2 text-emerald-400 font-semibold text-xs uppercase tracking-wider mb-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>AgentPay Machine Payment</span>
        </div>
        <h3 className="text-xl font-bold text-white mb-4">Let Software Pay For Software</h3>
        
        <ul className="space-y-3.5 text-xs sm:text-sm text-slate-300">
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
            <span><strong>Zero API Keys Needed</strong>: HTTP request triggers instant machine 402</span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
            <span><strong>Micro-Pricing ($0.01 USDC)</strong>: Pay only for exact data requested</span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
            <span><strong>Sub-Second Solana Settlement</strong>: Real USDC transfer confirmed on-chain</span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
            <span><strong>Fully Autonomous Agent Ready</strong>: Machine reads requirements & signs</span>
          </li>
        </ul>

        <div className="mt-6 pt-4 border-t border-slate-800 text-xs text-emerald-400 font-semibold flex items-center justify-between">
          <span>Result: Instant machine commerce</span>
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
        </div>
      </div>

    </div>
  );
}
