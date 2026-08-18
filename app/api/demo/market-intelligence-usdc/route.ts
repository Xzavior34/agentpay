import { NextRequest } from 'next/server';
import { handlePaidDemoGet } from '@/lib/gateway/demo-route';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  return handlePaidDemoGet(req, {
    slug: 'market-intelligence-usdc',
    memoPrefix: 'AgentPay:market-intelligence-usdc',
    resourceKey: 'market-intelligence-usdc',
    buildResourceData: () => ({
      _dataSource: 'SYNTHETIC_DEMO_FIXTURE',
      _notice:
        'Same fixture as the SOL-priced endpoint, settled in Devnet USDC (SPL transferChecked) instead of native SOL. Requires the payer to already hold Devnet USDC.',
      marketSentiment: {
        solana: { score: 94.2, signal: 'BULLISH' },
      },
    }),
  });
}
