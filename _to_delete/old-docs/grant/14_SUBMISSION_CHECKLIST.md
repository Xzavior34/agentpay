# Submission checklist

Against the Superteam Agentic Engineering Grant listing requirements, plus the project's own
definition of done. `[x]` means verified, not intended.

## Grant listing requirements

- [x] **Clear and practical scope** — one lifecycle, done completely. `05_MVP_SCOPE.md` states what
      is deliberately excluded.
- [x] **Solana integration** — requirement generation, transaction construction, and independent
      on-chain verification against Solana RPC, with cluster identity, reference correlation and
      replay protection.
- [ ] **Live, working product at second-tranche application** — not deployed yet. Procedure and
      verification checklist in `../DEPLOYMENT.md`.
- [x] **GitHub repository prepared** — builds clean, tests pass, MIT licensed, documented.
- [ ] **Repository shared** — if kept private, grant reviewer access to `abhwshek@gmail.com` per the
      listing.
- [x] **Demonstrated use of AI coding tools** — `07_AI_ENGINEERING_WORKFLOW.md`, including the
      specific defects AI introduced and how each was caught.
- [ ] **Coding subscription receipts totalling $200** — attach to the tranche-2 form.
- [ ] **KYC completed on Superteam Earn** — applicant action.

## Engineering gates

- [x] Production build passes — `✓ Compiled successfully`, 12/12 pages
- [x] Typecheck passes in strict mode — `tsc --noEmit`, exit 0
- [x] Lint passes — `eslint`, exit 0
- [x] 50 / 50 automated tests pass
- [x] No simulated transaction path anywhere in the demo
- [x] No fake signatures, explorer URLs, metrics, users, testimonials or partnerships
- [x] No unresolved placeholder URLs
- [x] No secrets committed; `.env*` ignored except the documented `.env.example`
- [x] Merchant recipient is a valid base58 address, validated at runtime with a clear error
- [x] Server never trusts client-supplied payment terms
- [x] Replay protection is a check-and-set, and its limitation is documented rather than hidden
- [ ] **Live Devnet transaction produced and recorded** — blocked by environment egress
- [ ] **Deployed URL verified end-to-end** — not deployed

## Documentation

- [x] `README.md`, `SECURITY.md`, `CONTRIBUTING.md`, `AGENTS.md`, `LICENSE`, `.env.example`
- [x] `docs/ARCHITECTURE.md`, `DEMO.md`, `TESTING.md`, `DEPLOYMENT.md`, `KNOWN_LIMITATIONS.md`
- [x] `docs/AI_WORKFLOW.md`, `docs/grant-evidence.md`
- [x] `docs/grant/` reviewer package

## Honesty gates

- [x] Every claim carries a status; UNTESTED rows are left UNTESTED even where filling them in would
      read better
- [x] No claim of conformance with an external x402 specification
- [x] No claim of a security audit
- [x] Described as a Devnet MVP / developer-infrastructure prototype, never as production payment
      infrastructure
- [x] An inherited, unsupported claim of prior live Devnet verification was removed rather than
      repeated

## Remaining actions, in order

1. On a machine with normal internet access:
   `RUN_LIVE_DEVNET_TESTS=true npx vitest run tests/live-devnet.test.ts`
2. Paste the resulting signatures and explorer URLs into `docs/grant-evidence.md` §H, and confirm
   each one independently on Solana Explorer.
3. Deploy (see `../DEPLOYMENT.md`), then run the deployment verification checklist against the live
   URL — not localhost.
4. Run the full demo once against the deployed URL and record that signature too.
5. Set `NEXT_PUBLIC_GITHUB_URL`, push the repository, and grant reviewer access if private.
6. Update every UNTESTED row that is now genuinely verified. Leave the rest.
