import { NextRequest } from 'next/server';
import { handlePaidDemoGet } from '@/lib/gateway/demo-route';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  return handlePaidDemoGet(req, {
    slug: 'market-intelligence',
    memoPrefix: 'AgentPay:market-intelligence',
    resourceKey: 'market-intelligence',
    buildResourceData: () => ({
      _dataSource: 'SYNTHETIC_DEMO_FIXTURE',
      _notice:
        'This payload is a static synthetic fixture. AgentPay demonstrates the payment and verification layer, not a real market data feed. The Solana payment that unlocked it is real.',
      marketSentiment: {
        solana: { score: 94.2, signal: 'BULLISH' },
        aiAgents: { score: 98.6, signal: 'EXPANDING' },
        macroLiquidity: { index: 88.4, trend: 'HIGH_VELOCITY' },
      },
      topTrendingPairs: [
        { pair: 'SOL/USDC', price: '184.50', change24h: '+8.4%' },
        { pair: 'RENDER/USDC', price: '6.85', change24h: '+12.1%' },
        { pair: 'FET/USDC', price: '1.42', change24h: '+5.3%' },
      ],
    }),
  });
}
