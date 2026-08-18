import React from 'react';
import Link from 'next/link';
import { AgentSimulator } from '@/components/agent-simulator';
import { APIKeyComparison } from '@/components/api-key-comparison';
import { ArchitectureFlow } from '@/components/architecture-flow';
import { Zap, Play, ArrowRight, ShieldCheck, Code2 } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="relative overflow-hidden">
      
      {/* Background Subtle Solana Accents */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[600px] pointer-events-none -z-10">
        <div className="absolute top-10 left-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl"></div>
        <div className="absolute top-40 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl"></div>
      </div>

      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 pt-16 pb-12 sm:px-6 lg:px-8 text-center">
        
        {/* Superteam Badge */}
        <div className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-1.5 text-xs font-semibold text-emerald-400 ring-1 ring-emerald-500/30 mb-8 shadow-inner">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <span>Built for Superteam Agentic Engineering Grant</span>
        </div>

        {/* Hero Title */}
        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold text-white tracking-tight leading-[1.1] mb-6">
          APIs that AI agents <br className="hidden sm:block" />
          <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-purple-400 bg-clip-text text-transparent">
            can pay for.
          </span>
        </h1>

        {/* Hero Subheadline */}
        <p className="mx-auto max-w-2xl text-base sm:text-lg text-slate-300 leading-relaxed mb-10">
          Turn any API into a machine-payable resource. When an agent hits a paid endpoint it receives
          HTTP 402 with machine-readable payment requirements, settles on Solana, and the server verifies
          that transaction on-chain before releasing the resource.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
          <Link
            href="/demo"
            className="w-full sm:w-auto px-8 py-4 rounded-xl bg-emerald-500 text-slate-950 font-bold text-base hover:bg-emerald-400 transition-all shadow-xl shadow-emerald-500/20 flex items-center justify-center gap-3 group"
          >
            <Play className="h-5 w-5 fill-current text-slate-950 group-hover:scale-110 transition-transform" />
            <span>Run the Live Devnet Demo</span>
            <ArrowRight className="h-4 w-4 text-slate-950" />
          </Link>

          <Link
            href="/docs"
            className="w-full sm:w-auto px-8 py-4 rounded-xl bg-slate-900 text-slate-200 font-semibold text-base border border-slate-800 hover:bg-slate-800 hover:text-white transition-all flex items-center justify-center gap-2"
          >
            <Code2 className="h-5 w-5 text-slate-400" />
            <span>Read Documentation</span>
          </Link>
        </div>

        {/* Live Interactive Agent Payment Demo */}
        <div className="text-left mb-20">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <Zap className="h-4 w-4 text-emerald-400" />
              <span>Live Interactive Demonstration</span>
            </h2>
            <span className="text-xs text-slate-500">Real Solana Devnet Settlement</span>
          </div>
          <AgentSimulator initialEndpoint="/api/demo/market-intelligence" />
        </div>

      </section>

      {/* Feature Section 1: "No API Key" Comparison */}
      <section className="border-t border-slate-800/80 bg-slate-950/60 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mb-3">
              Why Machine-to-Machine Payments Matter
            </h2>
            <p className="text-sm text-slate-400">
              Autonomous AI agents cannot fill out registration forms or enter credit card details. AgentPay introduces native HTTP 402 micro-pricing.
            </p>
          </div>
          <APIKeyComparison />
        </div>
      </section>

      {/* Feature Section 2: Interactive Protocol Flow */}
      <section className="border-t border-slate-800/80 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ArchitectureFlow />
        </div>
      </section>

      {/* Final Call to Action */}
      <section className="border-t border-slate-800/80 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 py-16 text-center">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-6">
          <h2 className="text-3xl font-bold text-white tracking-tight">
            Ready for Technical Grant Review
          </h2>
          <p className="text-slate-300 text-sm max-w-xl mx-auto">
            Experience the 120-second reviewer demonstration flow or inspect the complete open-source codebase and unit tests.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              href="/demo"
              className="px-6 py-3 rounded-lg bg-emerald-500 text-slate-950 font-bold text-sm hover:bg-emerald-400 transition-colors"
            >
              Start Grant Demo
            </Link>
            <Link
              href="/dashboard"
              className="px-6 py-3 rounded-lg bg-slate-800 text-white font-medium text-sm hover:bg-slate-700 transition-colors"
            >
              Open Developer Dashboard
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
