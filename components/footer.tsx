import React from 'react';
import Link from 'next/link';
import { Cpu, Github, ExternalLink, ShieldCheck, Zap } from 'lucide-react';

const GITHUB_URL = process.env.NEXT_PUBLIC_GITHUB_URL;

export function Footer() {
  return (
    <footer className="border-t border-slate-800/80 bg-slate-950 text-slate-400 text-sm">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          
          {/* Col 1: Brand */}
          <div className="space-y-4 md:col-span-1">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/20 ring-1 ring-emerald-500/40">
                <Cpu className="h-5 w-5 text-emerald-400" />
              </div>
              <span className="text-base font-bold text-white tracking-tight">AGENTPAY</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Solana-native pay-per-request API gateway enabling autonomous machine-to-machine commerce.
            </p>
            <div className="inline-flex items-center gap-1.5 rounded-md bg-emerald-950/40 px-2.5 py-1 text-xs text-emerald-400 ring-1 ring-emerald-500/30">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Superteam Grant Candidate</span>
            </div>
          </div>

          {/* Col 2: Navigation */}
          <div>
            <h4 className="text-xs font-semibold text-white uppercase tracking-wider mb-3">Product Demo</h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/demo" className="hover:text-emerald-400 transition-colors flex items-center gap-1">
                  <span>Grant Demo</span>
                  <Zap className="h-3 w-3 text-emerald-400 inline" />
                </Link>
              </li>
              <li>
                <Link href="/simulator" className="hover:text-emerald-400 transition-colors">
                  Agent Runner
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-emerald-400 transition-colors">
                  Developer Dashboard
                </Link>
              </li>
              <li>
                <Link href="/dashboard/apis/new" className="hover:text-emerald-400 transition-colors">
                  Create Paid API
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Protocol & Docs */}
          <div>
            <h4 className="text-xs font-semibold text-white uppercase tracking-wider mb-3">Architecture & Docs</h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/docs" className="hover:text-emerald-400 transition-colors">
                  Quick Start Guide
                </Link>
              </li>
              <li>
                <Link href="/docs#x402-protocol" className="hover:text-emerald-400 transition-colors">
                  HTTP 402 Specification
                </Link>
              </li>
              <li>
                <Link href="/docs#solana-settlement" className="hover:text-emerald-400 transition-colors">
                  Solana On-Chain Settlement
                </Link>
              </li>
              <li>
                <Link href="/docs#security" className="hover:text-emerald-400 transition-colors">
                  Replay Protection & Security
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Network & Grant Context */}
          <div>
            <h4 className="text-xs font-semibold text-white uppercase tracking-wider mb-3">Network & Open Source</h4>
            <div className="space-y-3 text-xs">
              <div className="rounded-lg bg-slate-900/80 p-3 border border-slate-800 space-y-1">
                <div className="flex items-center justify-between text-slate-300 font-medium">
                  <span>Solana Devnet</span>
                  <span className="h-2 w-2 rounded-full bg-emerald-400"></span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Devnet only — no mainnet deployment.
                </p>
              </div>
              {GITHUB_URL && (
                <a
                  href={GITHUB_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 text-xs font-medium text-slate-300 hover:text-white transition-colors"
                >
                  <Github className="h-4 w-4 text-slate-400" />
                  <span>GitHub Repository</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>

        </div>

        <div className="border-t border-slate-800/60 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© 2026 AgentPay. Built for Superteam Agentic Engineering Grant.</p>
          <p className="flex items-center gap-2">
            <span>Powered by Solana Devnet</span>
            <span>•</span>
            <span>TypeScript & Next.js</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
