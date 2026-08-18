import React from 'react';
import Link from 'next/link';
import { store } from '@/lib/gateway/store';
import { getExplorerTxUrl } from '@/lib/solana/config';
import { LayoutDashboard, Plus, ArrowUpRight, DollarSign, Activity, CheckCircle2, Server, ExternalLink } from 'lucide-react';

export const metadata = {
  title: 'Developer Dashboard | AgentPay',
  description: 'AgentPay developer dashboard for monitoring paid APIs, revenues, and Solana microtransactions.',
};

export const dynamic = 'force-dynamic';

export default function DashboardOverviewPage() {
  const apis = store.getAllAPIs();
  const verifiedPayments = store.getAllVerifiedPayments();

  const totalRequests = apis.reduce((acc, api) => acc + api.requestCount, 0);
  const totalRevenue = apis.reduce((acc, api) => acc + api.revenueTotal, 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-400 ring-1 ring-blue-500/30 mb-2">
            <LayoutDashboard className="h-3.5 w-3.5" />
            <span>Infrastructure Gateway</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Developer Dashboard</h1>
          <p className="text-sm text-slate-400">Monitor paid API endpoints, verified Solana settlements, and request volume.</p>
          <p className="mt-2 text-xs text-amber-400/90">These counters come only from payments this server instance has actually verified. They live in memory and reset when the server restarts — nothing here is seeded or simulated.</p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/apis/new"
            className="px-4 py-2.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs hover:bg-emerald-400 transition-all shadow-lg flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            <span>Create Paid API</span>
          </Link>
        </div>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1: Revenue */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 backdrop-blur-xl">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-3">
            <span>Settled Volume</span>
            <DollarSign className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-white font-mono">
            {totalRevenue.toFixed(4)} <span className="text-xs font-sans text-slate-400">SOL / USDC (mixed units)</span>
          </div>
          <div className="mt-2 text-xs text-emerald-400 flex items-center gap-1 font-medium">
            <ArrowUpRight className="h-3.5 w-3.5" />
            <span>Devnet settlements verified on-chain</span>
          </div>
        </div>

        {/* Card 2: Total Requests */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 backdrop-blur-xl">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-3">
            <span>API Requests</span>
            <Activity className="h-4 w-4 text-blue-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-white font-mono">
            {totalRequests}
          </div>
          <div className="mt-2 text-xs text-blue-400 font-medium">
            Paid requests served after verification
          </div>
        </div>

        {/* Card 3: Verified Transactions */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 backdrop-blur-xl">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-3">
            <span>Verified Transactions</span>
            <CheckCircle2 className="h-4 w-4 text-purple-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-white font-mono">
            {verifiedPayments.length}
          </div>
          <div className="mt-2 text-xs text-purple-400 font-medium">
            Replay-Protected Ledger
          </div>
        </div>

        {/* Card 4: Active Endpoints */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 backdrop-blur-xl">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-3">
            <span>Active Endpoints</span>
            <Server className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-white font-mono">
            {apis.length}
          </div>
          <div className="mt-2 text-xs text-slate-400 font-medium">
            Micro-priced APIs
          </div>
        </div>

      </div>

      {/* Active Endpoints Table / Cards */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <h3 className="text-base font-bold text-white">Active Paid API Endpoints</h3>
          <Link href="/dashboard/apis" className="text-xs text-emerald-400 hover:underline">
            View All APIs →
          </Link>
        </div>

        <div className="divide-y divide-slate-800/80">
          {apis.map((api) => (
            <div key={api.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold text-white">/api/demo/{api.slug}</span>
                  <span className="rounded bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-400 border border-emerald-500/30">
                    {api.priceAmount} {api.currency}/req
                  </span>
                </div>
                <p className="text-xs text-slate-400">{api.description}</p>
              </div>

              <div className="flex items-center gap-6 text-xs text-slate-300">
                <div>
                  <span className="text-slate-500 block text-[10px]">Requests</span>
                  <span className="font-mono font-bold text-white">{api.requestCount}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">Revenue</span>
                  <span className="font-mono font-bold text-emerald-400">${api.revenueTotal.toFixed(2)}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">Network</span>
                  <span className="font-mono text-purple-300">Solana Devnet</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent On-Chain Verified Transactions */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <h3 className="text-base font-bold text-white">Recent Solana Devnet Transactions</h3>
          <span className="text-xs text-slate-400 font-mono">Live On-Chain Verifications</span>
        </div>

        {verifiedPayments.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500">
            No on-chain transactions recorded yet in this session. Run the <Link href="/demo" className="text-emerald-400 underline">Grant Demo</Link> to generate real Devnet transactions!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-sans">
                  <th className="pb-3 font-semibold">Timestamp</th>
                  <th className="pb-3 font-semibold">Amount</th>
                  <th className="pb-3 font-semibold">Sender</th>
                  <th className="pb-3 font-semibold">Recipient</th>
                  <th className="pb-3 font-semibold text-right">Solana Explorer Signature</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {verifiedPayments.map((pmt) => (
                  <tr key={pmt.signature} className="hover:bg-slate-950/40">
                    <td className="py-3 text-slate-300">
                      {new Date(pmt.verifiedAt).toLocaleTimeString()}
                    </td>
                    <td className="py-3 font-bold text-emerald-400">
                      {pmt.amount} {pmt.currency}
                    </td>
                    <td className="py-3 text-slate-300">
                      {pmt.sender.substring(0, 8)}...
                    </td>
                    <td className="py-3 text-slate-300">
                      {pmt.recipient.substring(0, 8)}...
                    </td>
                    <td className="py-3 text-right">
                      <a
                        href={getExplorerTxUrl(pmt.signature)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
                      >
                        <span>{pmt.signature.substring(0, 14)}...</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
