# Implementation plan

Engineering milestones, what validates each, and what evidence each produces. The grant-lifecycle
view (tranches, funding, dates) is in [`MILESTONES.md`](MILESTONES.md) — this document is about the
work itself.

Milestone 1 is complete and was done **before** any funding. Milestones 2–7 are what the grant
enables.

---

## Milestone 1 — Grant-ready foundation ✅ COMPLETE

**Objective.** A complete, tested implementation of the payment lifecycle, hardened against the
obvious attacks, with no simulated behaviour anywhere.

**Implementation.**
- HTTP 402 with machine-readable JSON body and `X-Payment-*` headers.
- HMAC-signed requirement tokens — tamper-proof and stateless across instances.
- SOL and SPL transaction construction with per-request reference and memo.
- Independent verifier: cluster identity, confirmation status, signer, recipient credit, asset,
  exact amount, reference correlation, expiry, replay.
- Exact integer base-unit arithmetic shared by builder and verifier.
- Agent runner with two real signing modes and no simulated fallback.

**Validation.**
```
npx tsc --noEmit    exit 0
npx eslint          exit 0
npm run build       ✓ Compiled successfully, 9/9 pages
npx vitest run      50 passed | 2 skipped (52)
```

**Evidence produced.** `docs/grant-evidence.md` §B–§E; `docs/TESTING_EVIDENCE.md`.

**Definition of done.** ✅ All four commands pass; every claim in the documentation traces to a
command, a test or a file; no fabricated value anywhere in the repository.

---

## Milestone 2 — Real Solana Devnet payment

**Objective.** Prove the transaction construction and the verifier work against the real chain, not
against a stub.

**Implementation.** Already written — `tests/live-devnet.test.ts`. No new code is expected. If code
changes are needed, that is itself a finding worth reporting.

**Validation.**
```bash
RUN_LIVE_DEVNET_TESTS=true npx vitest run tests/live-devnet.test.ts
```
Fund an ephemeral agent from the Devnet faucet, confirm the balance on-chain, build and sign a
0.001 SOL transfer carrying the reference, submit, confirm, then verify through the production
verifier and assert a second use is rejected.

**Evidence produced.** A real transaction signature, slot, block time and explorer URL, recorded in
`docs/grant-evidence.md` §G — after being independently opened on Solana Explorer.

**Definition of done.** The transaction exists on Devnet, succeeded, credited the configured
recipient with 0.001 SOL, carries the reference, the verifier accepted it, and the replay attempt
was rejected with `SIGNATURE_REPLAYED`.

**Risks.** The public Devnet faucet is aggressively rate limited. Mitigation: a dedicated Devnet RPC
and manual funding from `faucet.solana.com` as a fallback.

---

## Milestone 3 — Full HTTP 402 lifecycle over the wire

**Objective.** Prove the whole loop end to end through real HTTP, not just at the library level.

**Implementation.** Already written — the second test in `tests/live-devnet.test.ts`, gated on
`AGENTPAY_BASE_URL`.

**Validation.**
```bash
npm run build && npm start &
RUN_LIVE_DEVNET_TESTS=true AGENTPAY_BASE_URL=http://localhost:3000 \
  npx vitest run tests/live-devnet.test.ts
```
`402` → real payment → retry with proof → `200` with the payload → replay rejected.

**Evidence produced.** Second signature and explorer URL in §G; the observed `200` response body.

**Definition of done.** `200` with the protected payload, and the immediate replay returns `402`
with code `SIGNATURE_REPLAYED`.

---

## Milestone 4 — Security validation and the replay-store fix

**Objective.** Confirm the rejection paths behave against the real chain, and close the one
architectural weakness.

**Implementation.**
1. Exercise each rejection path against live Devnet: underpayment, wrong recipient, missing
   reference, expired requirement, replayed signature.
2. Replace the in-memory replay registry with a shared atomic store — Redis `SET NX` or a unique
   constraint on a signature column — so replay protection survives multiple instances. This is the
   single limitation that would otherwise disqualify the design beyond a demo.

**Validation.** Live rejection runs; a concurrency test issuing the same proof to two instances
simultaneously, expecting exactly one `200`.

**Evidence produced.** Rejection-path results in §G; the concurrency test result in
`docs/TESTING_EVIDENCE.md`.

**Definition of done.** Every rejection path observed against the real chain, and two instances
sharing one store admit a signature exactly once.

**Scope note.** This is the only architectural change planned. It is deliberately narrow — a store
swap behind the existing `store.recordVerifiedPayment` interface, not a rearchitecture.

---

## Milestone 5 — Live deployment

**Objective.** A public URL a reviewer can open and use.

**Implementation.** Deploy to Vercel per [`DEPLOYMENT.md`](DEPLOYMENT.md). Configure
`PAYMENT_REQUIREMENT_SECRET`, a dedicated Devnet RPC, the merchant wallet and the repository URL.

**Validation.** The verification checklist in `DEPLOYMENT.md`, run **against the deployed URL**, not
localhost. The decisive check: present a well-formed but non-existent signature with a valid token
and confirm the response is `TX_NOT_FOUND` — which proves the deployed server really queried Solana.
`RPC_ERROR` means the RPC configuration is wrong.

**Evidence produced.** Live URL and checklist results in §H.

**Definition of done.** Homepage, `/demo`, `/docs` and `/dashboard` load; the API returns a correct
`402`; a real payment made from a browser against the deployed app unlocks the resource; no secret
appears in the client bundle.

---

## Milestone 6 — Evidence collection

**Objective.** Turn the runs into a ledger a sceptical reviewer can check without trusting us.

**Implementation.** Capture 2–3 genuine signatures, independently confirm each on Solana Explorer,
fill §G and §H, and update every affected status. Update `README.md`, `docs/GRANT_READINESS.md` and
`docs/TESTING_EVIDENCE.md` to match.

**Validation.** A hostile consistency audit: every "VERIFIED" traces to a command, a test or an
explorer link; no `[TO BE ADDED]` placeholder remains that should have been filled; no status was
upgraded without an observation.

**Evidence produced.** The completed ledger.

**Definition of done.** A reviewer can verify every live claim by clicking an explorer link, and
every remaining limitation is still stated.

---

## Milestone 7 — Second-tranche submission

**Objective.** Submit what the grant listing asks for.

**Implementation.** Repository URL (reviewer access granted if private), live product URL, and AI
coding subscription receipts totalling $200 attached to the tranche form.

**Definition of done.** The listing's stated bar is met: a live, working product, a repository, and
receipts — with an evidence ledger behind every claim.

---

## Out of scope, deliberately

Mainnet · fund custody or escrow · multi-tenant authentication · a real data product · formal
security audit · conformance with any external x402 specification · performance optimisation.

Each is either unnecessary for the thesis or dishonest to promise for a $200 tooling grant. The
scope is narrow on purpose: one lifecycle, working completely, beats five working partially.
