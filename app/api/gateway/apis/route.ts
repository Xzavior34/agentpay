import { NextRequest, NextResponse } from 'next/server';
import { CreatePaidAPISchema, PaidAPIEndpoint } from '@/lib/gateway/types';
import { store } from '@/lib/gateway/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const apis = store.getAllAPIs();
  return NextResponse.json({ status: 200, count: apis.length, apis });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parseResult = CreatePaidAPISchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { status: 400, error: 'Validation Error', details: parseResult.error.format() },
        { status: 400 }
      );
    }

    const data = parseResult.data;
    const existing = store.getAPIBySlug(data.slug);

    if (existing) {
      return NextResponse.json(
        { status: 409, error: 'Conflict', message: `API with slug '${data.slug}' already exists.` },
        { status: 409 }
      );
    }

    const newAPI: PaidAPIEndpoint = {
      id: `api_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      slug: data.slug,
      name: data.name,
      description: data.description,
      priceAmount: data.priceAmount,
      currency: data.currency,
      recipientWallet: data.recipientWallet,
      network: data.network,
      createdAt: new Date().toISOString(),
      requestCount: 0,
      revenueTotal: 0,
      active: true,
    };

    store.addAPI(newAPI);

    return NextResponse.json({ status: 201, api: newAPI }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { status: 500, error: 'Internal Error', message },
      { status: 500 }
    );
  }
}
