# Milestones

The grant provides $200 USDG for an AI coding tool subscription, paid 50% upfront and 50% on
shipping. This is what that buys.

## Already complete (before any funds)

- Full 402 → pay → verify → unlock lifecycle implemented.
- Verifier hardened: cluster identity, confirmation, recipient, asset, exact amount, reference
  correlation, expiry, replay.
- Requirements made tamper-proof and serverless-safe (HMAC-signed tokens).
- Simulated-transaction paths removed from the demo entirely.
- 50 automated tests, typecheck and lint clean, production build passing.
- Complete documentation set with a status against every claim.

## Tranche 1 → Tranche 2: what ships

| # | Deliverable | Done when |
| --- | --- | --- |
| 1 | **Live Devnet validation** | `npm run test:live` executed; 2–3 real signatures confirmable on Solana Explorer, recorded in the evidence ledger. |
| 2 | **Public deployment** | `/demo` reachable at a stable URL; the deployment verification checklist passes against that URL, not localhost. |
| 3 | **Browser wallet verified** | Phantom and Solflare exercised end-to-end on Devnet; `UNTESTED` in the ledger replaced with a real result — or the mode removed if it does not work. |
| 4 | **Devnet USDC settled live** | One real SPL USDC payment verified end-to-end, or the endpoint marked explicitly unsupported. |
| 5 | **Shared replay store** | The top limitation closed: replace the in-memory `Set` with Redis `SET NX` or a unique DB constraint, so replay protection survives multiple instances. |
| 6 | **Evidence ledger completed** | Every UNTESTED row resolved to VERIFIED or removed. No row silently upgraded. |

Items 1–2 are the grant's stated bar for the second tranche. Items 3–6 are what makes the claim
"working Solana product" hold up under a hostile reading.

## Explicitly not promised

Mainnet. Custody. A production SLA. Formal audit. Revenue. Users. None of these are achievable or
honest for a $200 tooling grant, and none are claimed.

## How the funds are used

Entirely on the AI coding tool subscription that produced this work. Receipts totalling $200 will be
attached to the second-tranche application, per the listing requirements.
