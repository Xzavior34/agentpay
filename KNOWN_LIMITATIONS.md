# Known limitations

Written to be read by someone looking for the weak points. Everything here is a real limitation of
the code as it stands, not a hypothetical.

Stage: **pre-grant**. Items marked *post-grant* are scheduled against a milestone in
[`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md); items with no such marker are limitations that
will persist in the MVP.

---

## 1. Devnet only

All demo endpoints are configured for `solana-devnet`. Devnet SOL and Devnet USDC have no monetary
value. Mainnet is a supported value in the type system, but nothing about this codebase has been
built or reviewed for handling real money, and the limitations below would each be disqualifying.

## 2. The replay registry is in-memory and per-instance

**This is the most serious limitation.** Spent signatures and references live in a JavaScript `Set`
inside the process.

- It resets on restart or cold start.
- On a horizontally scaled deployment, each instance has its own copy — so the same transaction
  signature could unlock the resource once per instance.
- The check-and-set in `store.recordVerifiedPayment` closes the concurrent-request race *within* one
  instance, and nothing beyond that.

A production system needs a shared atomic store (Redis `SET NX`, or a unique constraint on a
signature column). Calling the current implementation production-grade would be false.

*Scheduled: Milestone 4. This is the only architectural change planned, and it is deliberately
narrow — a store swap behind the existing `store.recordVerifiedPayment` interface.*

## 3. Verified payment history and dashboard counters are ephemeral

Same storage, same consequences. The dashboard reports only what this instance verified since it
started, which is the honest thing for it to do, but it means the numbers are not a durable ledger.
They are also not seeded — a fresh deployment reads zero everywhere.

## 4. Faucet dependency

The one-click airdrop calls the public Solana Devnet faucet, which is aggressively rate limited.
Failures are common, are surfaced explicitly (`Funding failed` with the real reason), and are never
reported as success. The fallback is to fund the displayed agent address manually.

The faucet endpoint itself has no rate limiting or abuse protection.

## 5. Confirmation commitment is `confirmed`, not `finalized`

The verifier accepts `confirmed`, which is what makes the inline pay-then-retry flow fast enough to
be usable. A transaction at `confirmed` can in principle be rolled back before finalisation. For a
Devnet demo this trade-off is fine; for real value it is not.

## 6. Browser wallet mode is untested against a real wallet *(post-grant)*

Phantom and Solflare are wired through the standard wallet adapter and share the transaction-building
and verification path with agent mode, but the flow has **not** been verified end-to-end against a
real browser extension. Agent-keypair mode is the demonstrated path.

## 7. Devnet USDC settlement is untested end-to-end *(post-grant)*

The SPL verification path is unit tested against realistic `pre/postTokenBalances` fixtures, and the
Devnet USDC endpoint exists, but no live USDC transfer has been performed — Devnet USDC cannot be
obtained from the SOL faucet, so funding it requires a separate source. Native SOL is the primary
demonstrated asset.

## 8. No live Devnet transaction has been executed *(post-grant)*

**No Solana Devnet transaction exists for this project, and no signature appears anywhere in this
repository.** At the pre-grant stage this is intentional: live validation is Milestone 2, the first
work the funding enables.

Separately, the environment this repository was hardened in has no network egress to any Solana RPC
host, so it could not have been run there in any case. The test exists, is opt-in, and is documented
in `docs/TESTING_EVIDENCE.md` with the exact command. Until it runs, every live-chain claim in
`docs/grant-evidence.md` is marked NOT YET EXECUTED — never PASS.

## 8b. Nothing is deployed *(post-grant)*

No live URL is claimed. The production build passes locally and the deployment procedure is
documented in `DEPLOYMENT.md`, but a build that compiles is not a deployment that works. Milestone 5.

## 9. Ephemeral agent keys

The agent keypair is generated in the browser on page load and exists only for that tab. It is never
persisted, never transmitted and never displayed. That also means it is unrecoverable: refreshing
the page abandons any Devnet SOL left in it. Acceptable for a Devnet demo, and not a wallet.

## 10. No rate limiting anywhere

Neither the gateway nor the faucet endpoint limits request rates. An unauthenticated caller can
force unbounded RPC lookups.

## 11. No custody, no refunds, no settlement guarantees

AgentPay never holds funds — payments go directly from payer to recipient on chain. There is no
refund path if a payment succeeds but the resource fails to deliver afterwards (for example, the
process crashes between burning the signature and writing the response). A production design would
need idempotent delivery or a receipt the agent can redeem.

## 12. The protected payloads are synthetic

The demo endpoints return static fixtures, explicitly labelled `_dataSource:
"SYNTHETIC_DEMO_FIXTURE"` in the response body. AgentPay is the payment and verification layer; it
is not a market-data product. The payment that unlocks the fixture is real; the fixture is not.

## 13. `x402-solana-v1` is this project's own scheme name

It is *inspired by* the idea of machine-readable HTTP 402 payments. It is **not** an implementation
of, and makes no claim of conformance with, any external x402 specification. The scheme string is
just a version marker for this gateway's own wire format.

## 14. Not audited

No third-party security review, no formal verification, no penetration test. `SECURITY.md` describes
the model as implemented and its gaps; it is not an audit report.

## 15. Single-tenant by construction

The dashboard's "create a paid API" flow writes to the same in-memory store and has no
authentication, so anyone with access to the deployment can add an endpoint. It is a demonstration
of the developer experience, not a multi-tenant control plane.
