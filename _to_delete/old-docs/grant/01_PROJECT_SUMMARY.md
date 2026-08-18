# Project summary

**AgentPay — APIs that AI agents can pay for.**

An API developer protects a resource with a machine-readable `HTTP 402 Payment Required` response.
An agent reads the payment requirements, settles on Solana Devnet, and retries with the transaction
signature. The server independently fetches that transaction from Solana RPC and checks it against
the requirement it issued — cluster, confirmation, recipient, asset, amount, per-request reference,
expiry and replay — before returning the resource.

**One sentence:** AgentPay demonstrates a concrete mechanism for an API to request payment from a
software agent and verify settlement on Solana before releasing a resource.

## What it is

A working Solana Devnet MVP and developer-infrastructure prototype:

- a Next.js 15 gateway that makes any route payable,
- an independent server-side Solana verifier,
- an agent runner that performs the full lifecycle with no simulated path,
- a reviewer demo at `/demo` where every displayed state is real application state,
- 50 automated tests, most of which are attacks that must be refused.

## What it is not

Not production payment infrastructure. Not audited. Not on mainnet. It does not custody funds. Its
replay registry is in-memory and per-instance, which is disqualifying for real value and is
documented as such rather than glossed over.

## Status

| | |
| --- | --- |
| Build | Passing |
| Typecheck / lint | Passing, strict |
| Tests | 50 / 50 passing |
| Live Devnet transaction | **Not yet produced** — see `12_GRANT_EVIDENCE.md` §H |
| Deployment | **Not yet deployed** — see `10_DEPLOYMENT.md` |

Applicant wallet: `RxxhvXieiXY2EJcAc73Decs6Dw4ZotacAWuuzEzXfDm`
