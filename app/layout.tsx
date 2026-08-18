import type { Metadata } from 'next';
// Self-hosted Inter: avoids a build-time fetch to Google Fonts, so the
// production build does not depend on external network availability.
import '@fontsource-variable/inter';
import './globals.css';
import { SolanaWalletProvider } from '@/components/wallet-provider';
import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';

export const metadata: Metadata = {
  title: 'AgentPay - APIs that AI agents can pay for',
  description: 'A Solana Devnet gateway that answers HTTP 402 with machine-readable payment requirements and verifies settlement on-chain before releasing a resource.',
  keywords: ['Solana', 'AI agents', 'HTTP 402', 'machine payments', 'pay-per-request'],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`font-sans bg-slate-950 text-slate-100 antialiased selection:bg-emerald-500 selection:text-slate-950 min-h-screen flex flex-col`}>
        <SolanaWalletProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </SolanaWalletProvider>
      </body>
    </html>
  );
}
