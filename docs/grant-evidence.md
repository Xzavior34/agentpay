# AgentPay — living evidence ledger

**Stage: PRE-GRANT.** This ledger accompanies the *application* for the Superteam Agentic
Engineering Grant. The first tranche has not been received, no funded work has begun, and **no live
Solana Devnet transaction has been executed.**

Sections A–F record what exists and has been verified today. Sections G–I are the post-grant
evidence slots, left deliberately empty. They will be filled with real values after the first
tranche is received and the live validation is performed.

**Ledger date:** 2026-08-18
**Applicant wallet:** `RxxhvXieiXY2EJcAc73Decs6Dw4ZotacAWuuzEzXfDm`

### Status vocabulary

| Status | Meaning |
| --- | --- |
| **VERIFIED** | A command was run or an artefact inspected, and the stated result was observed. Reproducible from this repository. |
| **INFERRED** | Follows from code that was read but not directly executed. |
| **NOT YET EXECUTED — POST-GRANT** | Implemented in code, deliberately not run at this stage. Scheduled against a named milestone. |
| **NOT IMPLEMENTED** | Does not exist. Not claimed. |
| **NOT APPLICABLE** | Out of scope for this MVP. |

There are no "done" rows. Nothing is upgraded to VERIFIED without an observation behind it.

---

## A. Project identity

| Field | Value |
| --- | --- |
| Name | AgentPay |
| Tagline | APIs that AI agents can pay for. |
| One line | A gateway that answers HTTP 402 with machine-readable payment requirements and verifies Solana settlement on-chain before releasing a resource. |
| Category | Developer infrastructure prototype / Devnet MVP |
| Cluster | `solana-devnet` |
| Assets | Native SOL (primary), Devnet USDC via SPL `transferChecked` (secondary) |
| Recipient wallet | `RxxhvXieiXY2EJcAc73Decs6Dw4ZotacAWuuzEzXfDm` |
| Licence | MIT |
| Repository | [TO BE ADDED — see §I] |
| Deployment | [TO BE ADDED AFTER POST-GRANT DEPLOYMENT — see §H] |

**Not claimed:** production readiness, security audit, mainnet support, users, revenue, partnerships.

---

## B. Current implementation evidence

| Capability | Status | Evidence |
| --- | --- | --- |
| HTTP 402 with machine-readable JSON body | **VERIFIED** | `lib/gateway/requirements.ts` → `createHTTP402Response`. Asserted by `tests/gateway-integration.test.ts` *"returns HTTP 402 with machine-readable requirements and headers"*. Observed live against the production build: `curl -i /api/demo/market-intelligence` → `402`. |
| `X-Payment-*` response headers, CORS-exposed | **VERIFIED** | `build402Headers`. Observed headers: `x-payment-required`, `x-payment-scheme: x402-solana-v1`, `x-payment-amount: 0.001`, `x-payment-currency: SOL`, `x-payment-network: solana-devnet`, `x-payment-recipient`, `x-payment-reference`, `x-payment-mint`, `x-payment-requirement-id`, `x-payment-expires-at`, `x-payment-requirement-token`. Test asserts every one is listed in `Access-Control-Expose-Headers`. |
| Payment requirement generation | **VERIFIED** | `createPaymentRequirement`. 5 tests in `tests/requirements.test.ts` covering field completeness, USDC mint/decimals, reference uniqueness and validity as a `PublicKey`, invalid-recipient and non-positive-amount rejection, custom TTL. |
| Signed requirement tokens (tamper-proof, stateless) | **VERIFIED** | `lib/gateway/requirement-token.ts`. 3 tests in `tests/requirement-token.test.ts`: exact round-trip, rejection of a rewritten payload, rejection of forged signature / bad version / garbage. |
| Protected payload never leaked in the 402 | **VERIFIED** | Test *"never leaks the protected payload in the 402 body"*. |
| Server-side payment verification | **VERIFIED (against stubbed RPC)** | `lib/solana/verifier.ts`. 18 tests in `tests/verifier.test.ts`. The RPC boundary is stubbed; all verification logic is production code. Live-chain execution is §G. |
| Transaction construction (SOL + SPL, reference, memo) | **VERIFIED by inspection** | `lib/solana/transaction.ts`. Reference appended as a read-only non-signer account on the transfer instruction; SPL path uses `transferChecked` and creates the recipient ATA when absent. Not executed on-chain — see §G. |
| Exact integer base-unit arithmetic | **VERIFIED** | `lib/solana/amount.ts`. Tests: `toBaseUnits('0.001', 9) === 1000000n`, `('0.01', 6) === 10000n`, round-trip, and rejection of `abc` / `-1` / `1e9`. Shared by builder and verifier so they cannot disagree. |
| Three paid demo endpoints (2× SOL, 1× Devnet USDC) | **VERIFIED** | `lib/gateway/store.ts` seed; `GET /api/gateway/apis` returns all three. |
| Demo payloads labelled as synthetic | **VERIFIED** | Every payload includes `_dataSource: "SYNTHETIC_DEMO_FIXTURE"` and a `_notice`. No fabricated statistic is presented as data. |
| Dashboard reports only genuinely verified payments | **VERIFIED** | `GET /api/gateway/verify` returned `{"totalVerified":0,"payments":[]}` on a fresh instance. No seeded traffic exists in the codebase. |
| Agent runner with no simulated path | **VERIFIED** | `lib/agent/runner.ts`. Two signing modes only; when neither is available it emits `PAYMENT_FAILED` and returns. No code path constructs a signature locally. |
| Faucet reports success only after re-reading the balance on-chain | **VERIFIED by inspection** | `app/api/faucet/route.ts` compares `balanceBefore`/`balanceAfter` and returns `503` if the balance did not increase. Live execution is §G. |

---

## C. Automated testing evidence

Run 2026-08-18 · Node.js v22.22.2 · Vitest 3.2.7.

| Check | Status | Command and observed result |
| --- | --- | --- |
| Test suite | **VERIFIED** | `npx vitest run` → `Test Files 5 passed \| 1 skipped (6)` · `Tests 50 passed \| 2 skipped (52)`. The 2 skipped are the live Devnet tests (§G). |
| Typecheck (strict) | **VERIFIED** | `npx tsc --noEmit` → exit 0, no output. |
| Lint | **VERIFIED** | `npx eslint` → exit 0, no output. |
| Production build | **VERIFIED** | `npm run build` → `✓ Compiled successfully in 5.0s`, `✓ Generating static pages (9/9)`, 15 routes emitted, 6 API routes dynamic (ƒ). |
| Production server serves the gateway | **VERIFIED** | `npx next start` with `NODE_ENV=production`; correct 402 and correct rejection codes observed via `curl`. |
| Baseline before this work | **VERIFIED** | First run of the inherited suite: `Tests 1 failed \| 7 passed (8)` — `expected '0.001' to be '0.01'`. |
| Live Devnet test exists and is opt-in | **VERIFIED** | `tests/live-devnet.test.ts`, gated on `RUN_LIVE_DEVNET_TESTS=true`; excluded from `npm test` and `npm run test:all`. Reported as `skipped`, never as passed. |
| UI / visual regression tests | **NOT IMPLEMENTED** | None written. Stated in `docs/TESTING_EVIDENCE.md`. |
| Load / performance tests | **NOT IMPLEMENTED** | None written. No benchmark number is claimed anywhere in this repository. |

Full per-test listing: [`TESTING_EVIDENCE.md`](TESTING_EVIDENCE.md).

---

## D. Security evidence

Every row below has a test behind it. Threat model: [`../SECURITY.md`](../SECURITY.md).

| Control | Status | Test |
| --- | --- | --- |
| Client cannot rewrite the price | **VERIFIED** | *"rejects a client-inflated discount: a token whose price was rewritten"* → `403` |
| Client cannot substitute a foreign requirement | **VERIFIED** | *"rejects a requirement token that was not signed by this server"* → `403` |
| Requirement is bound to the resource and its current pricing | **VERIFIED** | *"rejects a validly signed token issued for a different resource"* → `403` |
| Expiration enforced server-side | **VERIFIED** | *"rejects an expired requirement before touching the network"*, *"rejects a validly signed but expired token"* → `REQUIREMENT_EXPIRED` |
| Expiry boundary is deterministic | **VERIFIED** | *"treats the expiry boundary deterministically"* |
| Amount validated to the base unit | **VERIFIED** | *"rejects an underpayment by a single lamport"* → `AMOUNT_INSUFFICIENT` |
| Recipient validated | **VERIFIED** | *"rejects payment to the wrong recipient"* → `RECIPIENT_MISMATCH` |
| Asset / mint validated | **VERIFIED** | *"rejects a transfer of the wrong mint"* → `MINT_MISMATCH` |
| Cluster validated by genesis hash | **VERIFIED** | *"rejects a transaction from a different cluster"* (unit + integration) → `WRONG_NETWORK` |
| Reference correlation enforced | **VERIFIED** | *"rejects a payment that does not carry the reference"*, *"rejects a payment carrying a different requirement reference"* → `REFERENCE_MISMATCH` |
| Confirmation status enforced | **VERIFIED** | *"rejects a transaction that is only processed"* → `TX_NOT_CONFIRMED` |
| Failed transactions rejected | **VERIFIED** | *"rejects a transaction that failed on chain"* → `TX_FAILED` |
| Signer required | **VERIFIED** | *"rejects a transaction with no signer"* → `SENDER_NOT_SIGNER` |
| Replay protection (single instance) | **VERIFIED** | *"accepts a signature once and rejects every later use"*, *"rejects a replayed proof on the second request"*, *"rejects a different signature reusing an already fulfilled reference"* |
| Failed verification does not burn the signature | **VERIFIED** | *"does not burn the signature when verification fails"* |
| Malformed proofs rejected before any RPC call | **VERIFIED** | *"rejects a proof with no details header"*, *"rejects non-JSON details"*, *"rejects a signature that is not base58 of the right length"* |
| No private key handled server-side | **VERIFIED** | Repository secret scan found no key material; `.env.example` defines no key variable; the agent keypair is generated in-browser and only its public key leaves the component. |
| `.gitignore` excludes `.env*`, keeps `.env.example` | **VERIFIED** | Inspected. |
| Replay protection across multiple instances | **NOT IMPLEMENTED** | In-memory, per-instance. Documented as the top limitation in `../SECURITY.md` and `../KNOWN_LIMITATIONS.md`. Scheduled as Milestone 4 work. |
| Rate limiting | **NOT IMPLEMENTED** | Stated in `../SECURITY.md` as out of scope. |
| Third-party security audit | **NOT APPLICABLE** | None performed. None claimed. |

---

## E. AI engineering evidence

| Claim | Status | Evidence |
| --- | --- | --- |
| AI coding agents were the primary implementation tool | **VERIFIED** | [`../AI_WORKFLOW.md`](../AI_WORKFLOW.md), written from the actual sessions; [`ai/SESSION_INDEX.md`](ai/SESSION_INDEX.md). |
| Human owned scope, architecture decisions and acceptance | **VERIFIED** | `../AI_WORKFLOW.md` §1 and §10. |
| Specific defects introduced or inherited by AI were found and fixed | **VERIFIED** | `../AI_WORKFLOW.md` §5 — 8 defects, each traceable to a code change: invalid base58 merchant wallet, `Router()`/`useRouter()` crash, stale failing test, UI values contradicting real state, `Buffer` in the browser bundle, genesis-cache leakage between tests, fabricated demo data, placeholder links. |
| An inherited unsupported claim was removed rather than repeated | **VERIFIED** | Earlier documentation asserted live Devnet verification with no recorded signature. Rewritten; the claim is now NOT YET EXECUTED. |
| Attribution of earlier sessions to a specific AI tool | **NOT CLAIMED** | Not reliably recorded, therefore not asserted. |

---

## F. Solana integration status

| Element | Status | Detail |
| --- | --- | --- |
| Cluster targeting and RPC configuration | **VERIFIED** | `lib/solana/config.ts`; `NEXT_PUBLIC_SOLANA_DEVNET_RPC`, default `https://api.devnet.solana.com`. |
| Genesis hashes for cluster identity | **VERIFIED** | Present for devnet/testnet/mainnet-beta; used by `assertNetwork`. |
| Devnet USDC mint `4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDNCDU` | **INFERRED** | Value present in config; not independently re-confirmed against Circle documentation in the authoring environment. |
| Merchant recipient is a valid, validated public key | **VERIFIED** | `getMerchantWallet()` throws a descriptive error on invalid base58. Test: *"rejects an invalid recipient"*. |
| Transaction construction | **VERIFIED by inspection** | See §B. |
| Verification logic | **VERIFIED against stubbed RPC** | See §B and §D. |
| **A real transaction submitted to Solana Devnet** | **NOT YET EXECUTED — POST-GRANT** | See §G. |
| **Live end-to-end 402 → pay → verify → 200 over HTTP** | **NOT YET EXECUTED — POST-GRANT** | See §G. |
| **Browser wallet (Phantom / Solflare) signing** | **NOT YET EXECUTED — POST-GRANT** | Wired via wallet adapter and type-checked; not exercised against a real extension. |
| **Live Devnet USDC settlement** | **NOT YET EXECUTED — POST-GRANT** | SPL path unit tested against fixtures only. |
| Mainnet | **NOT APPLICABLE** | Explicitly out of scope. |

---

## G. Post-grant Devnet validation — NOT YET EXECUTED

**No Solana Devnet transaction has been executed, and no signature exists anywhere in this
repository.** At the pre-grant stage this is intentional, not an oversight: the live validation is
the first funded milestone (Milestone 2 in [`../IMPLEMENTATION_PLAN.md`](../IMPLEMENTATION_PLAN.md)).

Separately, the environment in which this repository was hardened has no network egress to any
Solana RPC host, confirmed by probe:

```
Error: 403 Forbidden: Host not in allowlist: api.devnet.solana.com.
```

`api.devnet.solana.com`, `devnet.helius-rpc.com`, `rpc.ankr.com`, `solana-devnet.g.alchemy.com` and
`api.testnet.solana.com` were all unreachable; `registry.npmjs.org` responded normally.

### The procedure that will produce this evidence

```bash
# 1. Verifier against the real chain
RUN_LIVE_DEVNET_TESTS=true npx vitest run tests/live-devnet.test.ts

# 2. Full HTTP lifecycle against a running server
npm run build && npm start &
RUN_LIVE_DEVNET_TESTS=true AGENTPAY_BASE_URL=http://localhost:3000 \
  npx vitest run tests/live-devnet.test.ts
```

Each run prints network, agent address, recipient, amount, reference, signature, slot, block time,
verification result and explorer URL. Steps are enumerated in
[`../SOLANA_INTEGRATION_PLAN.md`](../SOLANA_INTEGRATION_PLAN.md) §"Post-grant live validation".

### Evidence slots — to be filled with real values only

**Transaction 1 — clean successful payment**

```
Network:              [TO BE ADDED AFTER POST-GRANT VALIDATION]
Transaction signature:[TO BE ADDED AFTER POST-GRANT VALIDATION]
Solana Explorer:      [TO BE ADDED AFTER POST-GRANT VALIDATION]
Devnet slot:          [TO BE ADDED]
Block time:           [TO BE ADDED]
Payer (agent):        [TO BE ADDED]
Recipient:            [TO BE ADDED]
Amount:               [TO BE ADDED]
Reference:            [TO BE ADDED]
Confirmation status:  [TO BE ADDED]
Verifier result:      [TO BE ADDED]
Resource unlocked:    [TO BE ADDED]
Date:                 [TO BE ADDED]
```

**Transaction 2 — second successful payment**

```
Transaction signature:[TO BE ADDED]
Solana Explorer:      [TO BE ADDED]
Verifier result:      [TO BE ADDED]
Date:                 [TO BE ADDED]
```

**Transaction 3 — replay of transaction 1, expected rejection**

```
Signature replayed:   [TO BE ADDED]
Expected result:      HTTP 402, code SIGNATURE_REPLAYED
Observed result:      [TO BE ADDED]
Date:                 [TO BE ADDED]
```

**Acceptance rule.** A signature is recorded here only after it has been independently opened on
Solana Explorer and confirmed to exist on **Devnet**, to have succeeded, and to have credited the
recipient with the stated amount. A verifier result of "accepted" is not sufficient on its own.

---

## H. Deployment evidence — NOT YET DEPLOYED

| Item | Status | Value |
| --- | --- | --- |
| Production build passes locally | **VERIFIED** | `✓ Compiled successfully`, 9/9 pages |
| Build has no external network dependency | **VERIFIED** | Inter self-hosted via `@fontsource-variable/inter`; build succeeds with no outbound access |
| API routes on the Node.js runtime | **VERIFIED** | `export const runtime = 'nodejs'` on all six routes (required for `node:crypto`) |
| Deployment procedure documented | **VERIFIED** | [`../DEPLOYMENT.md`](../DEPLOYMENT.md), including a verification checklist to run against the live URL |
| **Deployment URL** | **NOT YET DEPLOYED — POST-GRANT** | `[TO BE ADDED]` |
| **Live `/demo` verified against the deployed URL** | **NOT YET EXECUTED — POST-GRANT** | `[TO BE ADDED]` |
| **Production environment variables configured** | **NOT YET EXECUTED — POST-GRANT** | `[TO BE ADDED]` |
| **Live payment against the deployed application** | **NOT YET EXECUTED — POST-GRANT** | `[TO BE ADDED]` |

---

## I. Second-tranche evidence — NOT YET APPLICABLE

Required by the grant listing for the second tranche. None of it exists yet.

| Item | Status | Value |
| --- | --- | --- |
| KYC completed on Superteam Earn | **NOT YET** | — |
| First tranche received | **NOT YET** | — |
| AI coding subscription purchased | **NOT YET** | — |
| Subscription receipt(s) totalling $200 | **NOT YET** | `[TO BE ADDED]` |
| Live product URL | **NOT YET** | `[TO BE ADDED]` |
| GitHub repository URL | **NOT YET** | `[TO BE ADDED]` |
| Reviewer access granted (if private) | **NOT YET** | `abhwshek@gmail.com` per the listing |
| Devnet transaction signatures | **NOT YET** | `[TO BE ADDED — see §G]` |
| Second-tranche application submitted | **NOT YET** | — |

---

## Summary

| Section | VERIFIED | INFERRED | POST-GRANT | NOT IMPLEMENTED | N/A |
| --- | --- | --- | --- | --- | --- |
| B. Implementation | 13 | 0 | 0 | 0 | 0 |
| C. Testing | 7 | 0 | 0 | 2 | 0 |
| D. Security | 18 | 0 | 0 | 2 | 1 |
| E. AI engineering | 4 | 0 | 0 | 0 | 0 |
| F. Solana | 5 | 1 | 4 | 0 | 1 |
| H. Deployment | 4 | 0 | 4 | 0 | 0 |

**What this application claims:** a complete, tested, honestly documented HTTP 402 payment gateway
with independent on-chain verification logic, built through an AI-assisted engineering workflow.

**What it does not claim:** that a Solana transaction has been executed, that anything is deployed,
or that any part of this is production-ready. Those are the funded milestones, not the current state.
