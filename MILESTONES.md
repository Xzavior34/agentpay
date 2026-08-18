# Milestones — grant lifecycle

How the grant tranches map onto delivery. The engineering detail behind each milestone (objective,
validation, definition of done) is in [`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md).

**Current position: pre-grant.** The application has not been submitted-and-approved, KYC has not
been completed, and no funds have been received.

---

## The lifecycle

```
1. Submit application                        ← we are here
2. Superteam review
3. KYC
4. First tranche ($100)
5. Purchase AI coding subscription
6. Milestone 2 — real Devnet payment
7. Milestone 3 — full HTTP lifecycle
8. Milestone 4 — security validation + shared replay store
9. Milestone 5 — live deployment
10. Milestone 6 — evidence collection
11. Second-tranche application
12. Second tranche ($100)
```

---

## Before funding — delivered at own cost

**Milestone 1 — grant-ready foundation.** Complete.

The entire payment lifecycle is implemented and tested: HTTP 402 with machine-readable
requirements, signed requirement tokens, SOL and SPL transaction construction, and an independent
verifier covering cluster identity, confirmation, recipient, asset, exact amount, reference
correlation, expiry and replay. 50 automated tests pass; typecheck, lint and the production build
are clean.

This matters for the application: the grant is not being asked to fund an idea. It is being asked to
fund the live validation and deployment of something that already exists and already has tests.

---

## Tranche 1 → Tranche 2

| # | Milestone | Evidence it produces | Grant listing requirement it satisfies |
| --- | --- | --- | --- |
| 2 | Real Devnet payment | Transaction signature + explorer URL, independently confirmed | "working Solana product" |
| 3 | Full HTTP lifecycle | `402 → pay → 200` observed over the wire; replay rejected | "working MVP" |
| 4 | Security validation + shared replay store | Live rejection-path results; multi-instance concurrency result | robustness of the MVP |
| 5 | Live deployment | Public URL; verification checklist run against it | "live, working product at second tranche" |
| 6 | Evidence collection | Completed ledger, §G and §H filled with real values | reviewable evidence |
| 7 | Second-tranche submission | Repository, live URL, $200 receipts | the listing's stated bar |

Milestones 2, 3 and 5 are the grant's own criteria. Milestones 4 and 6 are what make the claim
survive a hostile reading.

---

## Use of funds

The full $200 goes to the AI coding tool subscription that produces the work. Receipts totalling
$200 will be attached to the second-tranche application, as the listing requires.

Nothing in this plan requires spending on infrastructure: hosting is a free tier, the RPC is a free
Devnet tier, and Devnet SOL is free from the faucet.

---

## Sequencing rationale

The order is chosen so each milestone de-risks the next.

Milestone 2 comes first because it is the only one that can invalidate the design: if the reference
account does not appear where the verifier expects it, or the credit computation disagrees with the
chain, everything downstream is built on sand. Better to find that with one test than after
deploying.

Milestone 4's replay-store fix comes *before* deployment on purpose. Deploying a horizontally
scaled app whose replay protection is per-instance would mean publishing a URL with a known
weakness — and then having to describe it as live and working.

Milestone 6 comes after deployment because the strongest evidence is a payment made against the
public URL a reviewer can also use, not against localhost.

---

## What is not promised

No mainnet. No custody. No production SLA. No security audit. No users, revenue or partnerships.

A $200 tooling grant funds a working Devnet MVP with honest evidence. That is what is being
promised, and nothing beyond it.
