import { NextRequest, NextResponse } from 'next/server';
import { PaymentProofSchema } from '@/lib/gateway/types';
import { decodeRequirementToken } from '@/lib/gateway/requirement-token';
import { verifySolanaPayment } from '@/lib/solana/verifier';
import { store } from '@/lib/gateway/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Standalone verification endpoint. Same trust model as the gateway: the
 * expected payment is re-derived from the server-signed requirement token.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parseResult = PaymentProofSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        {
          status: 400,
          error: 'Invalid Payload',
          message: parseResult.error.issues.map((i) => `${i.path.join('.') || 'proof'}: ${i.message}`).join('; '),
        },
        { status: 400 }
      );
    }

    const decoded = decodeRequirementToken(parseResult.data.requirementToken);
    if (!decoded.ok) {
      return NextResponse.json({ status: 403, error: 'Invalid Requirement Token', message: decoded.error }, { status: 403 });
    }

    const verification = await verifySolanaPayment(parseResult.data.signature, decoded.requirement);

    if (!verification.valid) {
      return NextResponse.json(
        { status: 402, error: 'Payment Invalid', code: verification.code, message: verification.error },
        { status: 402 }
      );
    }

    return NextResponse.json({ status: 200, verified: true, payment: verification.payment });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ status: 500, error: 'Internal Error', message }, { status: 500 });
  }
}

/** Returns only payments this server has actually verified. Empty until one settles. */
export async function GET() {
  const payments = store.getAllVerifiedPayments();
  return NextResponse.json({ status: 200, totalVerified: payments.length, payments });
}
