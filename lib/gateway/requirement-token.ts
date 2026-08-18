import { createHmac, timingSafeEqual, randomBytes } from 'node:crypto';
import { PaymentRequirement } from './types';

/**
 * Payment requirements are issued as a signed, self-contained token.
 *
 * Why: the HTTP 402 response and the follow-up verification request are two
 * separate HTTP requests. On a serverless platform they may be handled by two
 * different instances, so an in-memory map of pending requirements is NOT a
 * reliable correlation mechanism. Instead the server hands the client an
 * HMAC-signed copy of the requirement it issued and re-derives the canonical
 * expected payment from that token at verification time.
 *
 * The client can read the token (it is not encrypted) but cannot alter the
 * amount, recipient, mint, network, reference or expiry without invalidating
 * the signature.
 */

const TOKEN_VERSION = 'v1';

function getSigningKey(): Buffer {
  const secret = process.env.PAYMENT_REQUIREMENT_SECRET;
  if (secret && secret.length >= 16) {
    return Buffer.from(secret, 'utf8');
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'PAYMENT_REQUIREMENT_SECRET must be set (>=16 chars) in production. ' +
        'Requirement tokens cannot be signed without it.'
    );
  }
  // Development only: a per-process ephemeral key. Restarting the dev server
  // invalidates outstanding requirements, which is acceptable locally.
  const globalForKey = globalThis as unknown as { __agentpayDevSigningKey?: Buffer };
  if (!globalForKey.__agentpayDevSigningKey) {
    globalForKey.__agentpayDevSigningKey = randomBytes(32);
  }
  return globalForKey.__agentpayDevSigningKey;
}

function b64url(input: Buffer | string): string {
  return Buffer.from(input as never).toString('base64url');
}

function sign(payload: string): string {
  return createHmac('sha256', getSigningKey()).update(payload).digest('base64url');
}

/** Serialises a requirement into `v1.<payload>.<hmac>`. */
export function encodeRequirementToken(requirement: PaymentRequirement): string {
  const payload = b64url(JSON.stringify(requirement));
  return `${TOKEN_VERSION}.${payload}.${sign(payload)}`;
}

export type DecodeResult =
  | { ok: true; requirement: PaymentRequirement }
  | { ok: false; error: string };

/** Verifies the HMAC and returns the requirement exactly as the server issued it. */
export function decodeRequirementToken(token: string): DecodeResult {
  if (typeof token !== 'string' || token.length === 0) {
    return { ok: false, error: 'Missing payment requirement token.' };
  }

  const parts = token.split('.');
  if (parts.length !== 3) {
    return { ok: false, error: 'Malformed payment requirement token.' };
  }

  const [version, payload, signature] = parts;
  if (version !== TOKEN_VERSION) {
    return { ok: false, error: `Unsupported requirement token version "${version}".` };
  }

  const expected = Buffer.from(sign(payload), 'utf8');
  const provided = Buffer.from(signature, 'utf8');
  if (expected.length !== provided.length || !timingSafeEqual(expected, provided)) {
    return { ok: false, error: 'Payment requirement token signature is invalid — the token was altered or was issued by a different server.' };
  }

  try {
    const requirement = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as PaymentRequirement;
    if (!requirement?.id || !requirement?.recipient || !requirement?.price || !requirement?.reference) {
      return { ok: false, error: 'Payment requirement token payload is incomplete.' };
    }
    return { ok: true, requirement };
  } catch {
    return { ok: false, error: 'Payment requirement token payload could not be parsed.' };
  }
}
