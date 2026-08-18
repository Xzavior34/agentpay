# AI session index

A record of AI-assisted engineering sessions on this repository. Only sessions that can be
described accurately are listed. Where a session's details are not reliably recorded, that is stated
rather than reconstructed.

The narrative account, including the defect table, is in [`../../AI_WORKFLOW.md`](../../AI_WORKFLOW.md).

---

## Session 2 — 2026-08-18 — hardening and grant preparation

**Agent:** Claude (Anthropic), running as an autonomous engineering agent with filesystem, shell and
network access to a Linux sandbox.

**Human brief:** take the existing repository from "mostly implemented" to a verified,
submission-ready Devnet MVP. Inspect before changing. Do not rewrite working code. Do not claim
anything is verified without verifying it. Never fabricate a transaction.

**Method:** read-only inventory first, then phased changes, each phase gated on `tsc --noEmit`,
`eslint`, the test suite and `next build` all passing before proceeding.

### What was done

| Phase | Outcome |
| --- | --- |
| Repository forensics | Full inventory of `lib/`, `app/`, `components/`, `tests/`, docs. Baseline captured: 8 tests, 1 failing. |
| Configuration | Invalid base58 merchant wallet replaced and validated at runtime; genesis hashes and explorer helpers added; `.env.example` written. |
| Requirement integrity | HMAC-signed requirement tokens introduced, replacing in-memory correlation that would have failed on serverless. |
| Verifier | Genesis-hash cluster check, confirmation-status check, signer check, balance-delta credit in exact integer base units, typed failure codes. |
| Replay | Check-and-set burn; test-only reset helper. |
| Money maths | `lib/solana/amount.ts` — string → `bigint`, shared by builder and verifier. |
| UI | Agent runner panels rewritten to render only real state; funding states made explicit; fabricated demo data labelled as synthetic fixtures; placeholder links removed. |
| Build | Fixed `Router()`/`useRouter()` crash; TS target raised to ES2020; ESLint flat config repaired; Inter self-hosted to remove a build-time network dependency. |
| Tests | 8 → 50, weighted towards attacks that must be refused; opt-in live Devnet test added. |
| Documentation | Full rewrite of README, SECURITY, AGENTS, CONTRIBUTING, AI_WORKFLOW, grant evidence; new ARCHITECTURE, DEMO, TESTING, DEPLOYMENT, KNOWN_LIMITATIONS. |
| Documentation restructure (same session, second pass) | Flattened the doc tree, removed the duplicated `docs/grant/` package, and reframed every unverified item from UNTESTED to an explicit **post-grant milestone** — the project is at the pre-grant application stage, so "not done yet" is the accurate framing, not "we tried and it did not work". Added `IMPLEMENTATION_PLAN.md`, `MILESTONES.md`, `SOLANA_INTEGRATION_PLAN.md`, `TESTING_PLAN.md`, `docs/GRANT_READINESS.md`, `docs/PROJECT_SUMMARY.md`, `docs/SUBMISSION_CHECKLIST.md`. |

### Verified in this session

```
npx tsc --noEmit                                   exit 0
npx eslint                                         exit 0
npm run build                                      ✓ Compiled successfully
npx vitest run --exclude tests/live-devnet.test.ts  50 passed (50)
curl against the production build                  correct 402 + correct rejection codes
```

### Explicitly not verified in this session

Live Solana Devnet execution. The sandbox has no network egress to any Solana RPC host
(`403 Forbidden: Host not in allowlist: api.devnet.solana.com`), confirmed by probing
`api.devnet.solana.com`, `devnet.helius-rpc.com`, `rpc.ankr.com`, `solana-devnet.g.alchemy.com` and
`api.testnet.solana.com` — all unreachable, while `registry.npmjs.org` responded normally.

No signature was fabricated to fill the gap. The live test was written, left opt-in, and every
dependent claim in `docs/grant-evidence.md` marked NOT YET EXECUTED — POST-GRANT, with empty
evidence slots rather than plausible-looking values.

Also not verified: deployment, browser wallet signing against a real extension, live Devnet USDC
settlement, and mobile rendering on real devices.

---

## Session 1 — earlier — initial implementation

The bulk of the application — routes, requirement generation, transaction construction, the first
verifier, the agent runner, dashboard and UI scaffolding — was produced in earlier AI-assisted
sessions before this record was kept.

**The specific tool used is not reliably recorded, so none is claimed.** An earlier version of
`docs/AI_WORKFLOW.md` attributed the work to a named agentic coding system and asserted live Devnet
verification had been performed; neither could be confirmed, no signature was recorded, and both
claims were removed rather than inherited.

What session 1 demonstrably produced is visible in the git history and in the forensics inventory
above.
