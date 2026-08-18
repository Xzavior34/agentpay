# AgentPay

**APIs that AI agents can pay for.**

AgentPay is a Solana Devnet gateway that protects an API resource with a machine-readable
`HTTP 402 Payment Required` response, and releases that resource only after it has independently
verified a real on-chain payment against the requirement it issued.

> **Status: Devnet MVP / developer-infrastructure prototype — pre-grant.**
> The payment lifecycle is implemented and tested. **No Solana Devnet transaction has been executed
> yet, and nothing is deployed** — those are the first funded milestones, not oversights. Not
> production payment infrastructure; not security audited. See
> [`SECURITY.md`](SECURITY.md), [`KNOWN_LIMITATIONS.md`](KNOWN_LIMITATIONS.md) and
> [`docs/grant-evidence.md`](docs/grant-evidence.md).

## Documentation index

| Question | Document |
| --- | --- |
| What is this, in 60 seconds? | [`docs/PROJECT_SUMMARY.md`](docs/PROJECT_SUMMARY.md) |
| Reviewer one-pager | [`docs/GRANT_READINESS.md`](docs/GRANT_READINESS.md) |
| How is it built? | [`ARCHITECTURE.md`](ARCHITECTURE.md) |
| What does the Solana integration actually do? | [`SOLANA_INTEGRATION_PLAN.md`](SOLANA_INTEGRATION_PLAN.md) |
| What does it defend against — and not? | [`SECURITY.md`](SECURITY.md) |
| What is tested? | [`TESTING_PLAN.md`](TESTING_PLAN.md) · [`docs/TESTING_EVIDENCE.md`](docs/TESTING_EVIDENCE.md) |
| What ships next, and how is it validated? | [`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md) · [`MILESTONES.md`](MILESTONES.md) |
| How was AI actually used? | [`AI_WORKFLOW.md`](AI_WORKFLOW.md) · [`docs/ai/SESSION_INDEX.md`](docs/ai/SESSION_INDEX.md) |
| What is claimed vs proven? | [`docs/grant-evidence.md`](docs/grant-evidence.md) |
| What is broken or missing? | [`KNOWN_LIMITATIONS.md`](KNOWN_LIMITATIONS.md) |
| How do I run the demo? | [`docs/DEMO.md`](docs/DEMO.md) |
| How do I deploy it? | [`DEPLOYMENT.md`](DEPLOYMENT.md) |

---

## 1. Problem

API access today is built around humans: sign up, create an account, get an API key, attach a card,
receive a monthly invoice. Every one of those steps assumes a person with an identity and a billing
relationship.

An autonomous agent has none of that. It cannot complete a signup form, it should not be handed a
long-lived bearer credential it might leak, and a monthly subscription is the wrong shape for a
workload that might call an endpoint four times and never again. The unit of value is a single
request, and there is no widely-deployed way to charge for one.

## 2. Solution

AgentPay makes a single API request payable, using an HTTP status code that has existed since
HTTP/1.1 and was reserved for exactly this: **402 Payment Required**.

```
AGENT
  │  GET /api/demo/market-intelligence
  ▼
AGENTPAY GATEWAY ──► 402 Payment Required
  │                   + machine-readable payment requirement
  │                   + server-signed requirement token
  ▼
AGENT builds, signs and submits a real Solana transaction
  │                   (amount, recipient, and a per-request reference key)
  ▼
SOLANA DEVNET ──► confirmed transaction signature
  │
  ▼
AGENT retries with X-Payment-Proof: <signature>
  │
  ▼
AGENTPAY VERIFIER  fetches the transaction itself from Solana RPC and checks
  │                cluster · confirmation · recipient · asset · amount ·
  │                reference correlation · expiry · replay
  ▼
HTTP 200 + protected resource
```

No account. No API key. No subscription. One request, one payment, one verification.

## 3. Why Solana

The economics only work if the payment is small enough to price a single API call and fast enough
that the agent is not left blocking.

- **Fee floor.** A payment of 0.001 SOL is a sensible price for one API call. On a chain with
  dollar-scale fees, the fee would exceed the payment.
- **Confirmation latency.** The agent has to wait for confirmation inside a request/response cycle.
  Solana's sub-second confirmations make an inline pay-then-retry flow tolerable; multi-minute
  finality would not.
- **Reference accounts.** Solana lets you attach arbitrary read-only accounts to an instruction.
  AgentPay issues a fresh reference public key per 402 and requires it to appear in the transaction.
  That is what proves *this* payment settles *this* request — and it is the same technique Solana
  Pay uses. Without it, any payment of the right size to the right address could be replayed against
  any request.
- **SPL tokens.** The same flow settles in a stablecoin (Devnet USDC) with no change to the
  protocol shape, so pricing does not have to be denominated in a volatile asset.

## 4. How it works

| Step | Actor | What happens |
| --- | --- | --- |
| 1 | Agent | `GET` a protected endpoint with no credentials. |
| 2 | Gateway | Responds `402` with a JSON payment requirement, `X-Payment-*` headers, and an HMAC-signed `requirementToken`. |
| 3 | Agent | Parses the requirement and builds a transfer for the exact amount to the named recipient, attaching the per-request reference key and a memo. |
| 4 | Agent | Signs (ephemeral Devnet keypair or browser wallet) and submits to Solana. Waits for `confirmed`. |
| 5 | Agent | Retries the request with `X-Payment-Proof: <signature>` and `X-Payment-Proof-Details: {"requirementToken": "..."}`. |
| 6 | Gateway | Re-derives the expected payment from *its own* signed token, then verifies the transaction against Solana RPC. |
| 7 | Gateway | Burns the signature and reference, then returns `200` with the resource. |

The critical property is in step 6: **the server never trusts anything the client says about the
payment.** Amount, recipient, mint, network, reference and expiry all come from the server's own
signed token; the transaction itself is read from the chain.

### The requirement token

The 402 response and the verification request are two separate HTTP requests, which on a serverless
platform may land on two different instances. Rather than keep pending requirements in memory (which
would break across instances), the server hands the client an HMAC-signed copy of the requirement it
issued. The client can read it but cannot alter a single field without invalidating the signature.

```
v1.<base64url(requirement JSON)>.<HMAC-SHA256>
```

## 5. Architecture

```
app/api/demo/*          protected demo endpoints (thin wrappers)
lib/gateway/
  demo-route.ts         the 402 / verify / unlock request handler
  requirements.ts       payment requirement generation + 402 payload & headers
  requirement-token.ts  HMAC signing and verification of requirements
  validate-payment.ts   expiry rules
  store.ts              API registry + spent-signature/reference registry
  types.ts              protocol types and zod schemas
lib/solana/
  config.ts             networks, RPC, mints, genesis hashes, merchant wallet
  transaction.ts        builds SOL and SPL payment transactions
  verifier.ts           independent on-chain verification
  reference.ts          reference-in-transaction check
  balance.ts            balance lookups
  amount.ts             exact integer base-unit maths
lib/agent/runner.ts     the agent lifecycle (no simulated path)
components/             UI, including the agent simulator
```

Full detail in [`ARCHITECTURE.md`](ARCHITECTURE.md).

## 6. Demo

Run the app locally and open **`/demo`**. Press *Run Real Devnet Payment*. Every state shown
corresponds to real application state — there is no simulated transaction path anywhere in the demo.

**There is no hosted demo yet.** Deployment is a post-grant milestone; no live URL is claimed.

Step-by-step reviewer instructions: [`docs/DEMO.md`](docs/DEMO.md).

## 6b. What is working, and what is not

**Working and tested today**

- HTTP 402 with machine-readable requirements and CORS-exposed headers
- Signed, tamper-proof requirement tokens
- SOL and SPL transaction construction with per-request reference and memo
- Independent verification logic: cluster, confirmation, signer, recipient, asset, exact amount,
  reference correlation, expiry, replay
- Agent runner with two real signing modes and no simulated fallback
- 50 automated tests; clean typecheck, lint and production build

**Implemented but not yet validated against the live chain — post-grant**

- Execution of a real Devnet transaction (Milestone 2)
- The full lifecycle over HTTP against the real chain (Milestone 3)
- Browser wallet signing with Phantom / Solflare
- Devnet USDC settlement end to end

**Not implemented**

- Replay protection shared across instances — the registry is in-process (Milestone 4)
- Rate limiting; browser-driven E2E tests; any mainnet support

## 7. Features

- `HTTP 402` with machine-readable JSON body **and** `X-Payment-*` headers (CORS-exposed).
- Tamper-proof, stateless payment requirements (HMAC-signed tokens).
- Native SOL and SPL token (Devnet USDC) settlement.
- Independent server-side verification via Solana RPC:
  - cluster identity checked by **genesis hash** (blocks cross-cluster substitution),
  - confirmation status must be `confirmed` or `finalized`,
  - recipient credit computed from balance deltas, in exact integer base units,
  - per-request **reference correlation**,
  - server-enforced **expiry**,
  - **replay protection** via a check-and-set spent registry.
- Ephemeral in-browser agent keypair, or Phantom/Solflare via wallet adapter.
- Devnet airdrop helper that verifies the resulting balance on-chain before reporting success.
- Dashboard that reports only payments this server actually verified (zero until one settles).

## 8. Tech stack

Next.js 15 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS 4 ·
`@solana/web3.js` · `@solana/spl-token` · Solana wallet adapter · Zod · Vitest.

## 9. Local setup

```bash
git clone <your repository url>
cd agentpay
npm install
cp .env.example .env.local     # then edit .env.local
npm run dev                    # http://localhost:3000
```

## 10. Environment variables

See [`.env.example`](.env.example) for the annotated list. Summary:

| Variable | Required | Purpose |
| --- | --- | --- |
| `PAYMENT_REQUIREMENT_SECRET` | **in production** | HMAC key for signing requirement tokens. Generate with `openssl rand -base64 48`. |
| `NEXT_PUBLIC_SOLANA_NETWORK` | no | Cluster. Defaults to `solana-devnet`. |
| `NEXT_PUBLIC_SOLANA_DEVNET_RPC` | recommended | Devnet RPC URL. The public endpoint is heavily rate limited. |
| `NEXT_PUBLIC_MERCHANT_WALLET` | no | Recipient address. Must be valid base58 or the app throws with a clear message. |
| `PAYMENT_REQUIREMENT_TTL_SECONDS` | no | Requirement validity window. Default 900. |
| `NEXT_PUBLIC_GITHUB_URL` | no | Repository link. Hidden in the UI when unset. |

**No private key, seed phrase or wallet secret is ever read from the environment.** AgentPay does
not custody keys: the payer signs in the browser, and the server only reads public chain data.

## 11. Devnet setup

1. Set `NEXT_PUBLIC_SOLANA_NETWORK=solana-devnet` (the default).
2. Point `NEXT_PUBLIC_SOLANA_DEVNET_RPC` at a Devnet RPC. A dedicated provider is strongly
   recommended for a public demo; `https://api.devnet.solana.com` is rate limited.
3. Set `NEXT_PUBLIC_MERCHANT_WALLET` to a Devnet address you control.
4. Open `/demo` and use the *Devnet airdrop* button, or fund the displayed agent address from
   <https://faucet.solana.com>.

Devnet SOL has no monetary value.

## 12. Running the application

```bash
npm run dev        # development
npm run build      # production build
npm start          # serve the production build
```

Try the protocol by hand:

```bash
# 1. Unpaid request → 402
curl -i http://localhost:3000/api/demo/market-intelligence

# 2. Pay on Devnet, then retry with the proof
curl -i http://localhost:3000/api/demo/market-intelligence \
  -H "X-Payment-Proof: <transaction signature>" \
  -H 'X-Payment-Proof-Details: {"requirementToken":"<requirementToken from step 1>"}'
```

## 13. Testing

```bash
npm run test:all        # typecheck + lint + unit + integration
npm run test:unit
npm run test:integration
npm run test:live       # opt-in, spends real Devnet SOL — NOT YET EXECUTED
```

Latest observed result:

```
$ npx vitest run
Test Files  5 passed | 1 skipped (6)
     Tests  50 passed | 2 skipped (52)
```

The 2 skipped are the live Devnet tests. They are reported as skipped, never as passed.

Strategy: [`TESTING_PLAN.md`](TESTING_PLAN.md). Per-test results:
[`docs/TESTING_EVIDENCE.md`](docs/TESTING_EVIDENCE.md).

On Windows the `test:live` script uses bash syntax; use
`$env:RUN_LIVE_DEVNET_TESTS="true"; npx vitest run tests/live-devnet.test.ts` in PowerShell.

## 14. Security

Threat model, trust boundaries and what is deliberately out of scope:
[`SECURITY.md`](SECURITY.md). No third-party security audit has been performed.

## 15. Known limitations

Devnet only, in-memory replay registry, public faucet dependency, and more —
stated plainly in [`KNOWN_LIMITATIONS.md`](KNOWN_LIMITATIONS.md).

## 16. Roadmap

Immediate, funded by this grant — see [`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md):

1. Execute and verify a real Solana Devnet payment.
2. Drive the full lifecycle over HTTP against the real chain.
3. Replace the in-memory replay registry with a shared atomic store.
4. Deploy publicly and verify against the live URL.

Beyond the grant:

5. Middleware package so any Next.js or Express route can be made payable with one wrapper.
6. Settlement receipts an agent can present to a third party.
7. Mainnet-beta support behind an explicit, audited configuration.

## 17. AI-assisted development, and why it matters here

This project was built with AI coding agents as the primary implementation tool, with a human owning
requirements, architecture decisions, verification and final acceptance.

The part worth reading is [`AI_WORKFLOW.md`](AI_WORKFLOW.md) §5: eight specific defects AI introduced
or inherited, and how each was caught. Among them, the default merchant wallet was
`AgentPay1111111111111111111111111111111111` — not valid base58. Every real payment would have
thrown at `new PublicKey()`. No test covered it; reading the config did.

The pattern across all eight is that AI's failures clustered in the seams — configuration values and
presentation layers — not in the algorithms. It was consistently over-confident in presentation,
which for a grant submission is the dangerous failure mode: it manufactures claims rather than bugs.

## 18. License

MIT. See [`LICENSE`](LICENSE).
