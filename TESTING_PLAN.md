# Testing plan

The strategy and what each category currently covers. Actual per-test results are in
[`docs/TESTING_EVIDENCE.md`](docs/TESTING_EVIDENCE.md) — this document is the plan; that one is the
record.

---

## Principle

Stub only the Solana RPC boundary. Everything above it — requirement generation, HMAC signing and
verification, token decoding, resource binding, amount comparison, reference correlation, the replay
registry, the route handler — runs as production code in tests.

And the tests are adversarial rather than confirmatory. For payment code the interesting question is
not "does the happy path work" but "what does it refuse". Most of the suite is a list of attacks
with an assertion that each is rejected with the right code.

---

## 1. Unit tests — CURRENT

`tests/requirements.test.ts` · `tests/requirement-token.test.ts` · `tests/verifier.test.ts` ·
`tests/balance.test.ts`

| Covered | Status |
| --- | --- |
| Requirement field completeness, mint/decimals selection, TTL | Passing |
| Reference uniqueness and validity as a `PublicKey` | Passing |
| Invalid recipient and non-positive amount rejected at issue time | Passing |
| 402 payload shape; every `X-Payment-*` header CORS-exposed | Passing |
| `toBaseUnits` / `fromBaseUnits` exactness and malformed-input rejection | Passing |
| Requirement token round-trip; tampered payload, forged signature, bad version, garbage | Passing |
| Every verifier rejection path (13 distinct codes) | Passing |
| Balance lookups query the supplied address, never a generated one | Passing |

**Not covered.** Concurrency beyond a single process. UI components.

## 2. Integration tests — CURRENT

`tests/gateway-integration.test.ts` — calls the real exported `GET` with real `NextRequest` objects
and asserts on status codes, headers and bodies.

| Covered | Status |
| --- | --- |
| Unpaid request → `402` with correct headers and signed token | Passing |
| Protected payload absent from the 402 body | Passing |
| Verified payment → `200` with the resource | Passing |
| Replayed proof → `402` `SIGNATURE_REPLAYED` | Passing |
| Missing / non-JSON proof details → `400` | Passing |
| Malformed signature → `400` | Passing |
| Forged, rewritten or foreign requirement token → `403` | Passing |
| Expired token → `402` `REQUIREMENT_EXPIRED` | Passing |
| Underpayment, wrong recipient, missing reference, wrong cluster → correct codes | Passing |

**Not covered.** The standalone `/api/gateway/verify` route and `/api/faucet` are exercised manually
via `curl`, not by automated tests. Worth adding.

## 3. Security tests — CURRENT

Not a separate directory; the security assertions are the integration and verifier suites above.
Every control in [`SECURITY.md`](SECURITY.md) maps to at least one named test, and that mapping is
tabulated in `docs/grant-evidence.md` §D.

**Rule for contributors:** every new rejection path needs a test in the integration suite.

## 4. Live Devnet tests — NOT YET EXECUTED

`tests/live-devnet.test.ts`, gated on `RUN_LIVE_DEVNET_TESTS=true`.

| Scenario | Status |
| --- | --- |
| Faucet → on-chain balance confirmed | **Skipped — post-grant** |
| Real transfer built, signed, submitted, confirmed | **Skipped — post-grant** |
| Production verifier accepts it | **Skipped — post-grant** |
| Second use rejected as `SIGNATURE_REPLAYED` | **Skipped — post-grant** |
| Full HTTP lifecycle against a running server (`AGENTPAY_BASE_URL`) | **Skipped — post-grant** |

Reported honestly by the runner as `1 skipped`, never as passed. Excluded from `npm test` and
`npm run test:all` so CI cannot fail because a public faucet was busy — and so a skip can never be
mistaken for a pass.

**Requires:** network egress to a Solana RPC host, and Devnet SOL. Scheduled as Milestone 2.

## 5. End-to-end tests — PARTIAL

The full lifecycle is covered at the HTTP layer with a stubbed RPC (category 2) and, once run,
against the real chain (category 4). What is **not** covered is the browser: no Playwright or
Cypress suite drives the actual `/demo` UI.

| Scenario | Status |
| --- | --- |
| Lifecycle over HTTP, stubbed chain | Passing |
| Lifecycle over HTTP, real chain | **Skipped — post-grant** |
| Browser-driven `/demo` run | **Not implemented** |
| Browser wallet (Phantom / Solflare) | **Not implemented, not validated** |

## 6. Deployment tests — NOT YET EXECUTED

A manual checklist rather than an automated suite, in [`DEPLOYMENT.md`](DEPLOYMENT.md), to be run
against the deployed URL.

| Check | Status |
| --- | --- |
| Pages load; API returns `402` | **Not yet — post-grant** |
| Production env vars correct; no secret in the client bundle | **Not yet — post-grant** |
| Deployed server genuinely queries Solana (`TX_NOT_FOUND`, not `RPC_ERROR`) | **Not yet — post-grant** |
| Real payment against the deployed app unlocks the resource | **Not yet — post-grant** |
| Invalid / replayed / expired payments rejected in production | **Not yet — post-grant** |

The decisive one is the third: a hosting provider reporting "deployed" proves nothing about whether
the application can reach an RPC.

---

## Commands

| Command | Scope |
| --- | --- |
| `npm run test:all` | typecheck + lint + unit + integration — the gate before any completeness claim |
| `npm run test:unit` | categories 1 |
| `npm run test:integration` | category 2 |
| `npm run test:live` | category 4, opt-in (bash syntax; on Windows set the env var separately) |
| `npm run typecheck` | `tsc --noEmit`, strict |
| `npm run lint` | ESLint |
| `npm run build` | production build |

## Gaps, acknowledged

Ordered by how much they would improve confidence:

1. Multi-instance replay concurrency — currently untestable, because the store is per-process.
   Becomes testable at Milestone 4.
2. Browser-driven E2E over the real `/demo`.
3. Automated coverage of `/api/gateway/verify` and `/api/faucet`.
4. Mobile rendering verification on real viewports — addressed by construction, not by test.

No coverage percentage is quoted anywhere, because a percentage would say less than the list above.
