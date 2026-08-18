# Submission checklist

`[x]` means verified, not intended. Two phases: what is needed to submit the **application**, and
what is needed after approval to claim the **second tranche**.

---

## Phase 1 — Application (pre-grant)

### Content

- [x] **Application description** — [`PROJECT_SUMMARY.md`](PROJECT_SUMMARY.md)
- [x] **Project scope** — [`MVP_SCOPE.md`](MVP_SCOPE.md), including what is deliberately excluded
- [x] **Problem statement** — [`PROBLEM.md`](PROBLEM.md)
- [x] **Solution** — [`SOLUTION.md`](SOLUTION.md)
- [x] **Why Solana** — [`WHY_SOLANA.md`](WHY_SOLANA.md), with the one property that could not be swapped out
- [x] **MVP definition** — [`MVP_SCOPE.md`](MVP_SCOPE.md)
- [x] **Architecture** — [`../ARCHITECTURE.md`](../ARCHITECTURE.md), with diagram and per-component rationale
- [x] **Implementation plan** — [`../IMPLEMENTATION_PLAN.md`](../IMPLEMENTATION_PLAN.md), 7 milestones with definitions of done
- [x] **Security model** — [`../SECURITY.md`](../SECURITY.md), including what is *not* defended
- [x] **Testing plan** — [`../TESTING_PLAN.md`](../TESTING_PLAN.md) and [`TESTING_EVIDENCE.md`](TESTING_EVIDENCE.md)
- [x] **AI workflow** — [`../AI_WORKFLOW.md`](../AI_WORKFLOW.md), including defects AI introduced
- [x] **Milestones** — [`../MILESTONES.md`](../MILESTONES.md), mapped to tranches
- [x] **Evidence ledger** — [`grant-evidence.md`](grant-evidence.md), sections A–I
- [x] **Reviewer one-pager** — [`GRANT_READINESS.md`](GRANT_READINESS.md)

### Engineering gates

- [x] Production build passes — `✓ Compiled successfully`, 9/9 pages, 15 routes
- [x] Typecheck passes in strict mode — `tsc --noEmit`, exit 0
- [x] Lint passes — `eslint`, exit 0
- [x] Test suite — 50 passed, 2 skipped (52)
- [x] Skipped live tests are reported as skipped, never as passed
- [x] No simulated transaction path anywhere in the demo
- [x] Merchant recipient is valid base58, validated at runtime with a descriptive error
- [x] Server never trusts client-supplied payment terms
- [x] Replay protection is a check-and-set, with its limitation documented rather than hidden
- [x] No secrets committed; `.env*` ignored except the documented `.env.example`

### Honesty gates

- [x] No fabricated transaction signature, explorer URL, balance or confirmation anywhere
- [x] No fabricated deployment URL, user count, usage metric or performance number
- [x] No claim of grant approval or of receipts not yet obtained
- [x] Every claim traces to source code, a test, command output, documentation, or an explicit
      post-grant milestone
- [x] Live Devnet transaction marked **NOT YET EXECUTED — POST-GRANT**, with empty evidence slots
- [x] Deployment marked **NOT YET DEPLOYED — POST-GRANT**
- [x] Browser wallet and live USDC settlement marked not yet validated
- [x] No claim of conformance with an external x402 specification
- [x] No claim of a security audit
- [x] Described as a Devnet MVP / developer-infrastructure prototype throughout
- [x] An inherited, unsupported claim of prior live Devnet verification was removed, not repeated

### Submission mechanics

- [x] Documentation package assembled for upload
- [ ] **Repository URL added** to `grant-evidence.md` §A and `NEXT_PUBLIC_GITHUB_URL`
- [ ] **Reviewer access granted** to `abhwshek@gmail.com` if the repository is private
- [ ] **Superteam Earn application submitted**

---

## Phase 2 — Post-approval

### Funding

- [ ] KYC completed on Superteam Earn
- [ ] First tranche ($100) received
- [ ] AI coding subscription purchased
- [ ] Receipt retained

### Milestone 2 — real Devnet payment

- [ ] Devnet wallet funded; balance confirmed **on-chain**, not from the faucet's response
- [ ] `RUN_LIVE_DEVNET_TESTS=true npx vitest run tests/live-devnet.test.ts` executed
- [ ] Real transaction completed and confirmed
- [ ] Transaction independently opened on Solana Explorer — exists on **Devnet**, succeeded,
      credited the configured recipient with the stated amount
- [ ] Recipient, amount, asset, reference, cluster and confirmation status each verified
- [ ] AgentPay's verifier accepted it
- [ ] Replay of the same signature rejected with `SIGNATURE_REPLAYED`

### Milestone 3 — full lifecycle over HTTP

- [ ] `402 → pay → verify → 200` observed end to end against a running server
- [ ] Protected payload returned only after verification
- [ ] Second signature captured

### Milestone 4 — security validation and replay store

- [ ] Underpayment, wrong recipient, missing reference, expired requirement and replay each
      exercised against the real chain
- [ ] In-memory replay registry replaced with a shared atomic store
- [ ] Two instances sharing one store admit a signature exactly once

### Milestone 5 — deployment

- [ ] Production deployment completed
- [ ] Live URL recorded
- [ ] Production environment variables configured
- [ ] No secret present in the client bundle
- [ ] Deployed server proven to reach Solana (`TX_NOT_FOUND`, not `RPC_ERROR`)
- [ ] Real payment made against the deployed application unlocks the resource
- [ ] Invalid, replayed and expired payments rejected in production
- [ ] Explorer link from the live demo is valid

### Milestone 6 — evidence

- [ ] 2–3 signatures recorded in `grant-evidence.md` §G with explorer URLs
- [ ] §H completed with the live URL and checklist results
- [ ] `README.md`, `GRANT_READINESS.md` and `TESTING_EVIDENCE.md` updated to match
- [ ] Hostile consistency audit re-run; no status upgraded without an observation
- [ ] Every `[TO BE ADDED]` placeholder either filled with a real value or still honestly empty

### Milestone 7 — second tranche

- [ ] $200 subscription receipt(s) collected
- [ ] GitHub repository URL recorded
- [ ] Live product URL recorded
- [ ] Second-tranche application submitted

---

## The rule that governs this file

No box is ticked because the work is planned, in progress, or nearly done. A box is ticked when the
result has been observed. If a run fails, the box stays empty and the failure is recorded — a
skipped test is not a passing test, and a hosting provider reporting "deployed" is not a verified
deployment.
