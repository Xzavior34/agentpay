import { NextRequest } from 'next/server';
import { handlePaidDemoGet } from '@/lib/gateway/demo-route';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  return handlePaidDemoGet(req, {
    slug: 'ai-research',
    memoPrefix: 'AgentPay:ai-research',
    resourceKey: 'ai-research',
    buildResourceData: () => ({
      _dataSource: 'SYNTHETIC_DEMO_FIXTURE',
      _notice:
        'This payload is a static synthetic fixture used to show that a higher-priced resource unlocks only after a larger verified payment.',
      datasetSnapshot: {
        vectorCount: 154800,
        dimensions: 1536,
        topics: ['Machine Payments', 'Solana RPC Performance', 'HTTP 402 Payment Flows', 'Autonomous Agent Tooling'],
      },
    }),
  });
}
