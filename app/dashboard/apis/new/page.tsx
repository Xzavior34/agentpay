'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { SOLANA_CONFIG } from '@/lib/solana/config';
import { PaidAPIEndpoint } from '@/lib/gateway/types';
import { ArrowLeft, CheckCircle2, Code2, Copy, Check } from 'lucide-react';

export default function CreatePaidAPIPage() {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [priceAmount, setPriceAmount] = useState('0.01');
  const [currency, setCurrency] = useState<'USDC' | 'SOL'>('USDC');
  const [recipientWallet, setRecipientWallet] = useState(SOLANA_CONFIG.defaultMerchantWallet);
  const [network, setNetwork] = useState('solana-devnet');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [createdAPI, setCreatedAPI] = useState<PaidAPIEndpoint | null>(null);
  const [copiedTab, setCopiedTab] = useState<'curl' | 'js' | 'python' | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/gateway/apis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          slug,
          description,
          priceAmount,
          currency,
          recipientWallet,
          network,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || data.error || 'Failed to create API');
      }

      setCreatedAPI(data.api);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create paid API endpoint.');
    } finally {
      setLoading(false);
    }
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
  const curlSnippet = `curl -i -X GET ${origin}/api/demo/${slug || 'your-endpoint'}`;
  
  const jsSnippet = `// Node.js / Browser Fetch Integration
const response = await fetch('${origin}/api/demo/${slug || 'your-endpoint'}');

if (response.status === 402) {
  const paymentSpecs = await response.json();
  console.log('Payment Required:', paymentSpecs.paymentRequirement);
  // Construct Solana transaction -> Submit to RPC -> Retry with X-Payment-Proof header
}`;

  const pythonSnippet = `# Python Agent Integration
import requests

url = "${origin}/api/demo/${slug || 'your-endpoint'}"
res = requests.get(url)

if res.status_code == 402:
    specs = res.json()["paymentRequirement"]
    print(f"Price: {specs['price']['amount']} {specs['price']['currency']}")
    # Construct Solana transaction and retry with X-Payment-Proof`;

  const handleCopy = (text: string, tab: 'curl' | 'js' | 'python') => {
    navigator.clipboard.writeText(text);
    setCopiedTab(tab);
    setTimeout(() => setCopiedTab(null), 2000);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <Link href="/dashboard" className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-white transition-colors">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Dashboard</span>
        </Link>
      </div>

      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold text-white tracking-tight">Create Paid API Endpoint</h1>
        <p className="text-sm text-slate-400">Protect any API resource with an HTTP 402 Solana micro-payment requirement.</p>
      </div>

      {!createdAPI ? (
        <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8 space-y-6 backdrop-blur-xl">
          {error && (
            <div className="rounded-lg border border-rose-500/50 bg-rose-950/40 p-4 text-xs text-rose-300 font-medium">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            
            {/* Field 1: API Name */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-200">API Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Weather Radar API"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!slug) setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '-'));
                }}
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Field 2: Endpoint Slug */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-200">Endpoint Slug</label>
              <div className="flex items-center rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-400">
                <span className="text-slate-500 font-mono">/api/demo/</span>
                <input
                  type="text"
                  required
                  placeholder="weather-radar"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                  className="w-full bg-transparent font-mono text-white focus:outline-none ml-1"
                />
              </div>
            </div>

          </div>

          {/* Field 3: Description */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-200">Description</label>
            <textarea
              required
              rows={3}
              placeholder="Describe the data returned by this protected resource..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg bg-slate-950 border border-slate-800 p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            
            {/* Field 4: Price Amount */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-200">Price Per Request</label>
              <input
                type="number"
                step="0.001"
                min="0.0001"
                required
                value={priceAmount}
                onChange={(e) => setPriceAmount(e.target.value)}
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-4 py-2.5 text-xs text-white font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Field 5: Currency */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-200">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as 'USDC' | 'SOL')}
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-4 py-2.5 text-xs text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="USDC">USDC (SPL Token)</option>
                <option value="SOL">SOL (Native)</option>
              </select>
            </div>

            {/* Field 6: Network */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-200">Solana Network</label>
              <select
                value={network}
                onChange={(e) => setNetwork(e.target.value)}
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-4 py-2.5 text-xs text-purple-300 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="solana-devnet">Solana Devnet</option>
                <option value="solana-mainnet-beta">Solana Mainnet Beta</option>
              </select>
            </div>

          </div>

          {/* Field 7: Recipient Wallet */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-200">Merchant Recipient Wallet Address</label>
            <input
              type="text"
              required
              value={recipientWallet}
              onChange={(e) => setRecipientWallet(e.target.value)}
              className="w-full rounded-lg bg-slate-950 border border-slate-800 px-4 py-2.5 text-xs font-mono text-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Submit Button */}
          <div className="pt-4 border-t border-slate-800 flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs hover:bg-emerald-400 transition-colors flex items-center gap-2"
            >
              {loading ? 'Creating API...' : 'Register Paid API'}
            </button>
          </div>

        </form>
      ) : (
        /* Success Screen & Integration Code Generator */
        <div className="rounded-2xl border border-emerald-500/50 bg-slate-900/80 p-6 sm:p-8 space-y-6 backdrop-blur-xl animate-in fade-in">
          
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-8 w-8 text-emerald-400" />
            <div>
              <h3 className="text-xl font-bold text-white">Paid API Registered Successfully!</h3>
              <p className="text-xs text-slate-300">Endpoint is now live and protected by x402 Solana payment requirements.</p>
            </div>
          </div>

          {/* Details Card */}
          <div className="rounded-xl bg-slate-950 p-4 border border-slate-800 text-xs font-mono space-y-1 text-slate-300">
            <div>URL: {typeof window !== 'undefined' ? window.location.origin : ''}/api/demo/{createdAPI.slug}</div>
            <div>Price: {createdAPI.priceAmount} {createdAPI.currency}/request</div>
            <div>Recipient: {createdAPI.recipientWallet}</div>
            <div>Network: {createdAPI.network}</div>
          </div>

          {/* Integration Snippets */}
          <div className="space-y-4 pt-2">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Code2 className="h-4 w-4 text-emerald-400" />
              <span>Integration Code Snippets</span>
            </h4>

            {/* Snippet 1: cURL */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>1. Test via cURL</span>
                <button
                  onClick={() => handleCopy(curlSnippet, 'curl')}
                  className="hover:text-emerald-400 transition-colors flex items-center gap-1"
                >
                  {copiedTab === 'curl' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedTab === 'curl' ? 'Copied' : 'Copy cURL'}</span>
                </button>
              </div>
              <div className="rounded-lg bg-slate-950 p-3 font-mono text-xs text-emerald-300 border border-slate-800">
                {curlSnippet}
              </div>
            </div>

            {/* Snippet 2: JavaScript */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>2. Node.js / Fetch</span>
                <button
                  onClick={() => handleCopy(jsSnippet, 'js')}
                  className="hover:text-emerald-400 transition-colors flex items-center gap-1"
                >
                  {copiedTab === 'js' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedTab === 'js' ? 'Copied' : 'Copy JS'}</span>
                </button>
              </div>
              <div className="rounded-lg bg-slate-950 p-3 font-mono text-xs text-emerald-300 border border-slate-800">
                <pre>{jsSnippet}</pre>
              </div>
            </div>

            {/* Snippet 3: Python */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>3. Python Agent</span>
                <button
                  onClick={() => handleCopy(pythonSnippet, 'python')}
                  className="hover:text-emerald-400 transition-colors flex items-center gap-1"
                >
                  {copiedTab === 'python' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedTab === 'python' ? 'Copied' : 'Copy Python'}</span>
                </button>
              </div>
              <div className="rounded-lg bg-slate-950 p-3 font-mono text-xs text-emerald-300 border border-slate-800">
                <pre>{pythonSnippet}</pre>
              </div>
            </div>

          </div>

          <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
            <Link href="/dashboard" className="text-xs text-emerald-400 hover:underline">
              ← Return to Dashboard
            </Link>
            <button
              onClick={() => setCreatedAPI(null)}
              className="px-4 py-2 rounded bg-slate-800 text-xs font-medium text-white hover:bg-slate-700"
            >
              Create Another API
            </button>
          </div>

        </div>
      )}

    </div>
  );
}
