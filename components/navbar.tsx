'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Cpu, Terminal, LayoutDashboard, FileText, PlayCircle, Menu, X, ShieldCheck } from 'lucide-react';

const WalletMultiButtonDynamic = dynamic(
  async () => (await import('@solana/wallet-adapter-react-ui')).WalletMultiButton,
  { ssr: false }
);

export function Navbar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const navItems = [
    { name: 'Grant Demo', href: '/demo', icon: PlayCircle, highlight: true },
    { name: 'Agent Runner', href: '/simulator', icon: Terminal },
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Documentation', href: '/docs', icon: FileText },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-3 transition-opacity hover:opacity-90">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 via-slate-900 to-purple-500/20 p-2 ring-1 ring-emerald-500/40">
            <Cpu className="h-6 w-6 text-emerald-400" />
            <span className="absolute -bottom-0.5 -right-0.5 flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold tracking-tight text-white">AGENTPAY</span>
              <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-400 ring-1 ring-emerald-500/30">
                x402
              </span>
            </div>
            <p className="text-[10px] text-slate-400 font-medium hidden sm:block">APIs that AI agents can pay for</p>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-slate-800/90 text-emerald-400 shadow-sm ring-1 ring-slate-700'
                    : item.highlight
                    ? 'text-emerald-300 hover:text-emerald-200 hover:bg-emerald-950/30'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* Right Action Controls: Devnet Indicator & Wallet */}
        <div className="hidden lg:flex items-center gap-3">
          <div className="flex items-center gap-1.5 rounded-full bg-purple-950/40 px-3 py-1 text-xs font-medium text-purple-300 ring-1 ring-purple-500/30">
            <ShieldCheck className="h-3.5 w-3.5 text-purple-400" />
            <span>Solana Devnet</span>
          </div>
          {mounted && (
            <div className="agentpay-wallet-wrapper scale-90">
              <WalletMultiButtonDynamic />
            </div>
          )}
        </div>

        {/* Mobile Menu Toggle Button */}
        <div className="flex items-center gap-2 md:hidden">
          {mounted && (
            <div className="scale-75 origin-right">
              <WalletMultiButtonDynamic />
            </div>
          )}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
            aria-label="Toggle Navigation Menu"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-slate-800 bg-slate-950/95 px-4 pt-3 pb-6 space-y-2 backdrop-blur-xl animate-in slide-in-from-top-2">
          <div className="flex items-center justify-between px-3 py-1.5 mb-2 rounded-md bg-purple-950/30 ring-1 ring-purple-500/20 text-xs text-purple-300">
            <span>Network: Solana Devnet</span>
            <span className="h-2 w-2 rounded-full bg-purple-400"></span>
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-base font-medium transition-colors ${
                  isActive
                    ? 'bg-emerald-950/50 text-emerald-400 ring-1 ring-emerald-500/30'
                    : 'text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <Icon className="h-5 w-5 text-emerald-400" />
                {item.name}
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
}
