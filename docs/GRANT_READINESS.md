# Grant readiness

A single page for a reviewer with limited time. Everything here is traceable to a file, a test or a
command in this repository.

---

**Project:** AgentPay

**One line:** A gateway that answers HTTP 402 with machine-readable payment requirements and
independently verifies Solana settlement on-chain before releasing a protected resource.

**Stage:** Pre-grant application. No tranche received, no funded work started.

---

## Problem

API commerce assumes a human: signup, API key, subscription, invoice. An autonomous agent has no
identity to register, should not hold a long-lived bearer credential, and may call an endpoint four
times and never again. The unit of value is one request, and there is no widely-deployed way to
charge for one. HTTP has reserved `402 Payment Required` for exactly this since HTTP/1.1 and it has
gone unused for thirty years, because no settlement layer was cheap and fast enough.

Full statement: [`PROBLEM.md`](PROBLEM.md).

## Solution

The server refuses with `402` and states its terms in a form a program can act on. The agent pays on
Solana. The server fetches that transaction itself and checks it against the requirement it issued,
then releases the resource.

Two ideas carry the design:

1. **The server owns the terms cryptographically.** The requirement is returned as an HMAC-signed
   token the client echoes back. Readable, not forgeable. A client that can choose the price it is
   verified against has not been charged.
2. **The payment is bound to the request.** Each 402 issues a fresh reference public key that must
   appear in the transaction. Without it, any payment of the right size to the right address could
   be replayed against any request.

Full statement: [`SOLUTION.md`](SOLUTION.md).

## Why Solana

Fee floor low enough to price one API call · confirmation fast enough to sit inside a
request/response cycle · **reference accounts**, which give request/payment correlation on-chain
without memo parsing or a per-merchant contract · SPL tokens, so the same flow settles in a
stablecoin.

The third is the one that could not be swapped out. Detail: [`WHY_SOLANA.md`](WHY_SOLANA.md).

## Current status

Complete and tested, built before any funding: the full 402 → pay → verify → unlock lifecycle, an
independent verifier, and a demo with no simulated path.

Not done: any live-chain execution, and any deployment.

## Verified today

| Item | Evidence |
| --- | --- |
| Test suite | `npx vitest run` → 50 passed, 2 skipped (52) |
| Typecheck | `npx tsc --noEmit` → exit 0 |
| Lint | `npx eslint` → exit 0 |
| Production build | `npm run build` → ✓ compiled, 9/9 pages, 15 routes |
| HTTP 402 over the wire | `curl -i /api/demo/market-intelligence` against the production build → `402` with all `X-Payment-*` headers |
| Dashboard shows no fabricated activity | `GET /api/gateway/verify` → `{"totalVerified":0,"payments":[]}` |
| 18 security controls | One named test each — see [`grant-evidence.md`](grant-evidence.md) §D |

## Post-grant objectives

| # | Objective |
| --- | --- |
| 2 | Execute a real Solana Devnet payment and verify it independently |
| 3 | Drive the full 402 → pay → verify → 200 lifecycle over HTTP against the real chain |
| 4 | Validate rejection paths live; replace the in-memory replay store with a shared atomic one |
| 5 | Deploy publicly and verify against the deployed URL |
| 6 | Collect evidence: 2–3 signatures, independently confirmed on Solana Explorer |
| 7 | Submit the second tranche with repository, live URL and $200 receipts |

Detail: [`../IMPLEMENTATION_PLAN.md`](../IMPLEMENTATION_PLAN.md) and
[`../MILESTONES.md`](../MILESTONES.md).

## AI engineering workflow

- Read-only repository forensics before any edit; inventory reported first.
- Phased implementation, each phase gated on typecheck + lint + tests + build passing.
- Adversarial security pass as its own phase.
- Documentation written last, from what was actually run.
- Eight specific AI-introduced or inherited defects found and fixed, each recorded — including an
  invalid base58 merchant wallet that would have made every payment throw, and UI panels showing
  `0.01 USDC` while the transaction was `0.001 SOL`.

Detail: [`../AI_WORKFLOW.md`](../AI_WORKFLOW.md), [`ai/SESSION_INDEX.md`](ai/SESSION_INDEX.md).

## Security

Client treated as hostile. Defended, each with a test: forged and tampered requirements, amount
manipulation, recipient substitution, asset substitution, cross-cluster transaction substitution,
expired requirements, replay, unconfirmed and failed transactions, malformed proofs.

Not defended, stated openly: server compromise, denial of service, a dishonest RPC provider,
reorganisation before finality, and **replay across multiple instances** — the registry is
in-process. No security audit has been performed.

Detail: [`../SECURITY.md`](../SECURITY.md).

## Testing

50 passing tests across unit and integration layers, weighted towards attacks that must be refused.
Only the RPC boundary is stubbed. The live Devnet tests exist and are reported as **skipped**, never
as passed.

Detail: [`../TESTING_PLAN.md`](../TESTING_PLAN.md), [`TESTING_EVIDENCE.md`](TESTING_EVIDENCE.md).

## Known limitations

Devnet only · in-memory per-instance replay registry (the top limitation) · no live-chain execution
yet · nothing deployed · browser wallet and live USDC settlement unvalidated · `confirmed` rather
than `finalized` · no rate limiting · demo payloads are labelled synthetic fixtures · `x402-solana-v1`
is this project's own scheme name, with no external conformance claimed · not audited.

Full list of 15: [`../KNOWN_LIMITATIONS.md`](../KNOWN_LIMITATIONS.md).

## How to inspect this project

Fastest path for a sceptical reviewer, in order:

| Want to check | Open |
| --- | --- |
| Is the verification real, or decorative? | `lib/solana/verifier.ts` — the ordered check list |
| Can the client choose its own price? | `lib/gateway/requirement-token.ts` |
| Is there a hidden simulated path? | `lib/agent/runner.ts` — two signing modes, no third |
| Does money maths use floats? | `lib/solana/amount.ts` |
| What does it actually refuse? | `tests/gateway-integration.test.ts` |
| Every verification rule | `tests/verifier.test.ts` |
| What is claimed vs what is proven | `docs/grant-evidence.md` |
| What is deliberately not defended | `SECURITY.md` |
| What AI got wrong | `AI_WORKFLOW.md` §5 |

Run it: `npm install && npm run test:all && npm run build`.
