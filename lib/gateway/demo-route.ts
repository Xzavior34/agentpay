import { NextRequest, NextResponse } from 'next/server';
import { createPaymentRequirement, createHTTP402Response, build402Headers } from '@/lib/gateway/requirements';
import { decodeRequirementToken } from '@/lib/gateway/requirement-token';
import { verifySolanaPayment } from '@/lib/solana/verifier';
import { store } from '@/lib/gateway/store';
import { PaymentProofSchema } from '@/lib/gateway/types';

export interface DemoRouteConfig {
  slug: string;
  memoPrefix: string;
  resourceKey: string;
  buildResourceData: () => Record<string, unknown>;
}

function badRequest(error: string, message: string, status = 400) {
  return NextResponse.json({ status, error, message }, { status });
}

export async function handlePaidDemoGet(req: NextRequest, config: DemoRouteConfig) {
  const apiConfig = store.getAPIBySlug(config.slug);
  if (!apiConfig) {
    return NextResponse.json({ status: 404, error: 'API not found' }, { status: 404 });
  }

  const { priceAmount, currency, recipientWallet: recipient, network } = apiConfig;
  const signature = req.headers.get('x-payment-proof');
  const detailsHeader = req.headers.get('x-payment-proof-details');

  // ── No proof presented: issue a machine-readable HTTP 402 ────────────────
  if (!signature) {
    const requirement = createPaymentRequirement({
      amount: priceAmount,
      currency,
      recipient,
      network,
      memoPrefix: config.memoPrefix,
      resource: config.slug,
    });

    const payload = createHTTP402Response(requirement);
    const headers = build402Headers(requirement, payload.requirementToken);

    return NextResponse.json(payload, {
      status: 402,
      headers: { 'Content-Type': 'application/json', ...headers },
    });
  }

  // ── Proof presented: verify it ───────────────────────────────────────────
  if (!detailsHeader) {
    return badRequest(
      'Missing Payment Proof Details',
      'X-Payment-Proof-Details header is required and must contain the requirementToken from the HTTP 402 response.'
    );
  }

  let parsedDetails: { requirementToken?: string };
  try {
    parsedDetails = JSON.parse(detailsHeader);
  } catch {
    return badRequest('Invalid Payment Proof Details', 'X-Payment-Proof-Details must be valid JSON.');
  }

  const proofResult = PaymentProofSchema.safeParse({
    signature,
    requirementToken: parsedDetails.requirementToken,
  });

  if (!proofResult.success) {
    return badRequest(
      'Invalid Payment Proof',
      proofResult.error.issues.map((i) => `${i.path.join('.') || 'proof'}: ${i.message}`).join('; ')
    );
  }

  // The requirement is re-derived from the server's own HMAC-signed token.
  // Nothing the client sends about amount/recipient/mint/network is trusted.
  const decoded = decodeRequirementToken(proofResult.data.requirementToken);
  if (!decoded.ok) {
    return badRequest('Invalid Payment Requirement', decoded.error, 403);
  }

  const requirement = decoded.requirement;

  // The token must have been issued for *this* resource at the *current* price.
  if (
    requirement.resource !== config.slug ||
    requirement.recipient !== recipient ||
    requirement.price.amount !== priceAmount ||
    requirement.price.currency !== currency ||
    requirement.network !== network
  ) {
    return badRequest(
      'Requirement Mismatch',
      'The supplied payment requirement was not issued for this resource or its current pricing. Request the resource again to receive a fresh HTTP 402.',
      403
    );
  }

  const verification = await verifySolanaPayment(signature, requirement);

  if (!verification.valid) {
    return NextResponse.json(
      {
        status: 402,
        error: 'Payment Verification Failed',
        code: verification.code,
        message: verification.error || 'Transaction could not be verified against the payment requirement.',
        signature,
        paymentRequirement: requirement,
      },
      { status: 402, headers: { 'X-Payment-Verified': 'false' } }
    );
  }

  store.incrementAPIStats(config.slug, parseFloat(priceAmount));

  return NextResponse.json(
    {
      status: 200,
      resource: config.resourceKey,
      timestamp: new Date().toISOString(),
      verifiedPayment: verification.payment,
      data: config.buildResourceData(),
    },
    {
      status: 200,
      headers: {
        'X-Payment-Verified': 'true',
        'X-Payment-Signature': signature,
        'Access-Control-Expose-Headers': 'X-Payment-Verified, X-Payment-Signature',
      },
    }
  );
}
