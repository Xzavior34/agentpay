# Technical architecture

Full detail, with a diagram and per-component rationale, lives in
[`../ARCHITECTURE.md`](../ARCHITECTURE.md). This is the reviewer-length version.

## Stack

Next.js 15 (App Router) · React 19 · TypeScript strict · Tailwind 4 · `@solana/web3.js` ·
`@solana/spl-token` · Solana wallet adapter · Zod · Vitest. No database.

## Layers

```
app/api/demo/*            protected endpoints — thin wrappers, no protocol logic
lib/gateway/demo-route    the single 402 / verify / unlock decision
lib/gateway/requirements  requirement generation, 402 payload and headers
lib/gateway/requirement-token   HMAC sign / verify  ← makes correlation stateless
lib/gateway/store         API registry + spent signature & reference registry
lib/solana/transaction    SOL and SPL transaction construction
lib/solana/verifier       independent on-chain verification  ← credibility anchor
lib/solana/amount         string → bigint base units, no float money maths
lib/agent/runner          the client lifecycle, no simulated path
```

Every protected endpoint routes through one shared handler, so there is exactly one implementation
of the payment decision and a new endpoint cannot accidentally weaken it.

## Three decisions worth defending

**Requirements are signed tokens, not server session state.** The 402 and the verification are
separate requests that may hit different serverless instances. An in-memory map of pending
requirements would fail in production in a way that passes every local test. The signed token makes
correlation stateless and makes the terms unforgeable at the same time.

**Credit is computed from balance deltas, not parsed instructions.** The verifier compares
`preBalances`/`postBalances` (and `pre/postTokenBalances`) for the expected recipient. This is robust
to inner instructions, CPI and unusual-but-valid transaction shapes: what matters is that the
recipient's balance actually increased by enough — not that the transaction looks the way we expected.

**Money maths is integer-only.** `parseFloat('0.001') * 1e9` is not dependably `1000000`. Both the
transaction builder and the verifier call the same `toBaseUnits`, so they cannot disagree about what
an amount means.

## Failure direction

Every failure path leaves the resource locked. RPC unreachable, transaction unconfirmed, token
malformed, race lost on the replay burn — all return 4xx and no payload. The system fails closed.
