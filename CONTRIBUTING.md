# Contributing to AgentPay

## Setup

```bash
npm install
cp .env.example .env.local     # set PAYMENT_REQUIREMENT_SECRET
npm run dev
```

## Before opening a PR

```bash
npm run test:all    # typecheck + lint + unit + integration
npm run build
```

All four must pass. Do not disable a rule or loosen an assertion to make them pass — if a test
fails, understand *why* before changing anything.

## Project rules

These exist because this is payment code and the failure modes are dishonesty, not crashes.

1. **Never fabricate a transaction.** No simulated signature, no fake confirmation, no synthetic
   explorer URL — not in code, not in tests, not in documentation. If a payment cannot be made, the
   correct behaviour is to fail loudly and leave the resource locked.
2. **Never trust the client.** Amount, recipient, mint, network, expiry and reference all come from
   the server's own signed requirement. If you find yourself reading a payment term out of a request
   body, stop.
3. **No float maths on money.** Use `toBaseUnits` / `fromBaseUnits` from `lib/solana/amount.ts`.
4. **Never handle private keys server-side.** No environment variable, no request field, no log
   line. Signing happens in the browser.
5. **Verification order is deliberate.** Cheap local checks (expiry, replay) come before network
   calls; the replay burn happens last, via check-and-set. Preserve that ordering.
6. **Every new rejection path needs a test.** The integration suite is a list of attacks; add yours.
7. **Documentation states status, not intent.** If you have not run it, write UNTESTED. A claim
   without evidence is a bug in this repository.
8. **Mobile matters.** No horizontal overflow from 360px up. Long values (addresses, signatures)
   must wrap, not clip.

## Adding a paid endpoint

Create a route under `app/api/demo/<slug>/route.ts` that delegates to `handlePaidDemoGet`, and
register the endpoint in the store seed. Do not reimplement the payment decision — there is exactly
one implementation on purpose, so a new endpoint cannot accidentally weaken it.

## Commit style

Explain *why* in the body. "Fix verifier" is not useful; "compare credited base units as bigint —
float maths made a 0.001 SOL payment fail by one lamport" is.
