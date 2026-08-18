import React from 'react';
import Link from 'next/link';
import { store } from '@/lib/gateway/store';
import { Plus, Server, ArrowLeft } from 'lucide-react';

export const metadata = {
  title: 'Paid APIs | AgentPay',
  description: 'Registered paid API endpoints in AgentPay gateway.',
};

export const dynamic = 'force-dynamic';

export default function APIsListPage() {
  const apis = store.getAllAPIs();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      
      <div className="flex items-center justify-between">
        <Link href="/dashboard" className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-white transition-colors">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Dashboard Overview</span>
        </Link>
        <Link
          href="/dashboard/apis/new"
          className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs hover:bg-emerald-400 transition-all flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          <span>Create Paid API</span>
        </Link>
      </div>

      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold text-white tracking-tight">Paid API Endpoints</h1>
        <p className="text-sm text-slate-400">Manage pricing, view request metrics, and copy integration specs.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {apis.map((api) => (
          <div key={api.id} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-4 backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Server className="h-5 w-5 text-emerald-400" />
                <h3 className="text-base font-bold text-white">{api.name}</h3>
              </div>
              <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-bold text-emerald-400 border border-emerald-500/30">
                {api.priceAmount} {api.currency}/req
              </span>
            </div>

            <p className="text-xs text-slate-300">{api.description}</p>

            <div className="rounded-lg bg-slate-950 p-3 font-mono text-xs text-slate-400 border border-slate-800">
              GET /api/demo/{api.slug}
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-xs">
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
  );
}
