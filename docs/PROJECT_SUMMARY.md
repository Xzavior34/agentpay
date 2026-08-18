# Project summary

**AgentPay — APIs that AI agents can pay for.**

An API developer protects a resource with a machine-readable `HTTP 402 Payment Required` response.
An agent reads the payment requirements, settles on Solana, and retries with the transaction
signature. The server independently fetches that transaction from Solana RPC and checks it against
the requirement it issued — cluster, confirmation, recipient, asset, amount, per-request reference,
expiry and replay — before returning the resource.

**One sentence:** AgentPay demonstrates a concrete mechanism for an API to request payment from a
software agent and verify settlement on Solana before releasing a resource.

---

## Stage

**Pre-grant application.** The first tranche has not been received and no funded work has begun.

## What exists today

A complete, tested implementation of the payment lifecycle, built before any funding:

- HTTP 402 with a machine-readable JSON body and CORS-exposed `X-Payment-*` headers.
- Tamper-proof, stateless payment requirements — HMAC-signed tokens the client can read but cannot
  alter.
- Native SOL and SPL (Devnet USDC) transaction construction, with a per-request reference account.
- An independent server-side verifier: genesis-hash cluster check, confirmation status, signer,
  recipient credit in exact integer base units, asset, reference correlation, expiry, replay.
- An agent runner with two real signing modes and **no simulated transaction path**.
- A reviewer demo at `/demo` where every displayed state is real application state.
- 50 automated tests passing; typecheck, lint and the production build clean.

## What has not happened

- **No Solana Devnet transaction has been executed.** No signature exists in this repository.
- **Nothing is deployed.** No live URL is claimed.
- Browser wallet signing and live Devnet USDC settlement are implemented but unvalidated.

These are the funded milestones, not gaps that were overlooked. See
[`../IMPLEMENTATION_PLAN.md`](../IMPLEMENTATION_PLAN.md).

## What the grant funds

The AI coding subscription that produces: a real Devnet payment (Milestone 2), the full HTTP
lifecycle over the wire (3), live security validation plus a shared replay store (4), a public
deployment (5), and the evidence collection that turns all of it into a ledger a reviewer can check
without trusting us (6).

## Why it is relevant to an agentic engineering grant

The grant premise is *Ideas → Prompt → Prod*. This repository is a record of that, including the
parts that usually go unrecorded: [`../AI_WORKFLOW.md`](../AI_WORKFLOW.md) documents eight specific
defects AI introduced or inherited — among them a merchant wallet that was not valid base58, which
would have made every payment throw at the first `new PublicKey()` — and how each was caught.

The most useful instruction in the whole process was not a feature request but a constraint: *do not
claim anything is verified unless you actually verified it.* Enforcing it is why this summary tells
you what has not happened before it tells you what has.

## Status at a glance

| | |
| --- | --- |
| Tests | 50 passed, 2 skipped (the live Devnet tests) |
| Typecheck / lint | Clean, strict mode |
| Production build | Passing, 15 routes |
| Live Devnet transaction | **Not yet executed — post-grant** |
| Deployment | **Not yet deployed — post-grant** |
| Security audit | None. Not claimed. |
| Network | Solana Devnet only |

Applicant wallet: `RxxhvXieiXY2EJcAc73Decs6Dw4ZotacAWuuzEzXfDm`
