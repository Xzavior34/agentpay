# Testing evidence

Full per-test listing with results: [`../TESTING.md`](../TESTING.md).

## Headline

```
$ npx vitest run --exclude tests/live-devnet.test.ts
Test Files  5 passed (5)
     Tests  50 passed (50)

$ npx tsc --noEmit     → exit 0, no output
$ npx eslint           → exit 0, no output
$ npm run build        → ✓ Compiled successfully, 12/12 pages
```

Run 2026-08-18, Node.js v22.22.2, Vitest 3.2.7.

**Baseline before this work:** 8 tests, 1 failing.

## What the tests actually test

Only the Solana RPC boundary is stubbed. Requirement generation, HMAC signing and verification,
token decoding, resource binding, amount comparison, reference correlation and the replay registry
are all production code paths.

The suite is deliberately adversarial. A representative sample of what must be *refused*:

- a token whose price was rewritten by the client → `403`
- a token signed by a different server → `403`
- a validly signed token issued for a different resource → `403`
- an expired token → `REQUIREMENT_EXPIRED`
- an underpayment by one lamport → `AMOUNT_INSUFFICIENT`
- payment to a different recipient → `RECIPIENT_MISMATCH`
- payment in the wrong mint → `MINT_MISMATCH`
- a payment omitting this request's reference → `REFERENCE_MISMATCH`
- a payment carrying *another* request's reference → `REFERENCE_MISMATCH`
- a transaction from mainnet presented against a Devnet requirement → `WRONG_NETWORK`
- a transaction only at `processed` → `TX_NOT_CONFIRMED`
- a failed transaction → `TX_FAILED`
- the same proof twice → `SIGNATURE_REPLAYED`
- a different signature reusing a fulfilled reference → `REFERENCE_REPLAYED`

Plus a regression guard: balance lookups must query the address they are given, never a freshly
generated throwaway keypair.

## Not tested — stated so nobody has to infer it

| Area | Status |
| --- | --- |
| Live Devnet transaction | **UNTESTED** — no RPC egress in the authoring environment. Opt-in test exists; command in `../TESTING.md`. |
| Live Devnet USDC settlement | **UNTESTED** — SPL path unit tested against fixtures only. |
| Browser wallet (Phantom / Solflare) | **UNTESTED** — wired and type-checked, not exercised against a real extension. |
| UI / visual regression | Not written. |
| Load, performance, rate limiting | Not tested. No benchmark numbers are claimed anywhere. |
| Multi-instance replay behaviour | Known architectural limitation, not a tested one. |
