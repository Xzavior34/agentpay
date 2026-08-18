import React from 'react';
import Link from 'next/link';
import { store } from '@/lib/gateway/store';
import { getExplorerTxUrl } from '@/lib/solana/config';
import { ArrowLeft, ExternalLink, ShieldCheck } from 'lucide-react';

export const metadata = {
  title: 'On-Chain Payments | AgentPay',
  description: 'Verified Solana Devnet transaction history in AgentPay.',
};

export const dynamic = 'force-dynamic';

export default function PaymentsHistoryPage() {
  const verifiedPayments = store.getAllVerifiedPayments();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      
      <div className="flex items-center justify-between">
        <Link href="/dashboard" className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-white transition-colors">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Dashboard Overview</span>
        </Link>
      </div>

      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold text-white tracking-tight">Solana Transaction History</h1>
        <p className="text-sm text-slate-400">On-chain verified payments with cryptographic replay protection.</p>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 space-y-4">
        {verifiedPayments.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500 space-y-2">
            <ShieldCheck className="h-8 w-8 text-slate-700 mx-auto" />
            <p>No verified transactions recorded in current server runtime.</p>
            <p>Run the <Link href="/demo" className="text-emerald-400 underline">Grant Demo</Link> to generate real Solana Devnet payments!</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-sans">
                  <th className="pb-3 font-semibold">Timestamp</th>
                  <th className="pb-3 font-semibold">Requirement ID</th>
                  <th className="pb-3 font-semibold">Amount</th>
                  <th className="pb-3 font-semibold">Sender</th>
                  <th className="pb-3 font-semibold">Recipient</th>
                  <th className="pb-3 font-semibold text-right">Solana Explorer Tx</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {verifiedPayments.map((pmt) => (
                  <tr key={pmt.signature} className="hover:bg-slate-950/40">
                    <td className="py-3 text-slate-300">
                      {new Date(pmt.verifiedAt).toLocaleTimeString()}
                    </td>
                    <td className="py-3 text-slate-400">
                      {pmt.requirementId}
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
