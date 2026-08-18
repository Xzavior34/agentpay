import React from 'react';
import { AgentSimulator } from '@/components/agent-simulator';
import { Terminal } from 'lucide-react';

export const metadata = {
  title: 'Agent Runner | AgentPay',
  description: 'Run the full HTTP 402 to Solana settlement lifecycle against a live Devnet transaction.',
};

export default function SimulatorPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400 ring-1 ring-emerald-500/30 mb-2">
            <Terminal className="h-3.5 w-3.5" />
            <span>Autonomous machine payment runner</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Agent Runner</h1>
          <p className="text-sm text-slate-400">Test pay-per-request API execution with ephemeral keypairs or browser wallets.</p>
        </div>
      </div>

      <AgentSimulator initialEndpoint="/api/demo/market-intelligence" />
    </div>
  );
}
