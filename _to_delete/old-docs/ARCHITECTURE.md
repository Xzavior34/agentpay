# Architecture

## Overview

```mermaid
flowchart TD
    A[AI Agent / Client] -->|1. GET protected resource| B[API Gateway<br/>app/api/demo/*]
    B --> C[Requirement generator<br/>lib/gateway/requirements.ts]
    C -->|2. HTTP 402 + signed requirement token| A
    A --> D[Transaction builder<br/>lib/solana/transaction.ts]
    D -->|3. signed transfer + reference| E[(Solana Devnet)]
    E -->|4. confirmed signature| A
    A -->|5. retry with X-Payment-Proof| B
    B --> F[Token decoder<br/>lib/gateway/requirement-token.ts]
    F -->|canonical expected payment| G[Verifier<br/>lib/solana/verifier.ts]
    G -->|read-only RPC| E
    G --> H[Replay registry<br/>lib/gateway/store.ts]
    H -->|burn signature + reference| G
    G -->|6. verified| B
    B -->|7. HTTP 200 + resource| A
```

## Components

### API gateway — `app/api/demo/*` + `lib/gateway/demo-route.ts`

Each protected endpoint is a thin wrapper that supplies a slug, a memo prefix and a payload builder.
All protocol behaviour lives in the shared handler `handlePaidDemoGet`, so there is exactly one
implementation of the 402/verify/unlock decision, and adding a paid endpoint cannot accidentally
weaken it.

The handler has two branches:

- **No `X-Payment-Proof` header** → generate a requirement, return `402` with the JSON payload and
  the `X-Payment-*` headers.
- **Proof present** → validate its shape, decode the requirement token, confirm the token was issued
  for this resource at the current price, verify on chain, then unlock.

### Requirement generator — `lib/gateway/requirements.ts`

Builds a `PaymentRequirement`: id, scheme, network, resource slug, recipient, price (amount,
currency, mint, decimals), a fresh reference public key, a memo, `issuedAt` and `expiresAt`. It
validates the recipient is real base58 and the amount is positive, so a misconfiguration fails loudly
at issue time rather than silently producing unpayable requirements.

### Requirement token — `lib/gateway/requirement-token.ts`

The 402 and the verification are separate HTTP requests. Keeping pending requirements in server
memory would break on any multi-instance deployment, so instead the requirement is serialised and
HMAC-signed:

```
v1.<base64url(JSON)>.<HMAC-SHA256(payload, PAYMENT_REQUIREMENT_SECRET)>
```

The client stores and echoes it. It is readable but not forgeable. This makes the gateway
**stateless with respect to requirement correlation** — the one piece of state that genuinely cannot
be made stateless is the replay registry.

### Transaction builder — `lib/solana/transaction.ts`

For SOL, a `SystemProgram.transfer` with the reference key appended as a read-only, non-signer
account. For SPL tokens, `createTransferCheckedInstruction` (creating the recipient ATA if it does
not exist), again with the reference appended. A memo instruction carries the requirement id.

Appending extra read-only accounts to a transfer instruction is the same technique Solana Pay uses:
the programs ignore the extra key, but it is recorded in the transaction's account list where the
verifier can find it.

Amounts are converted with `lib/solana/amount.ts`, which does string→`bigint` conversion. Float
maths on money is avoided entirely — `parseFloat('0.001') * 1e9` is not reliably `1000000`.

### Verifier — `lib/solana/verifier.ts`

The credibility anchor. It receives a signature and the server's own requirement, and answers one
question: did this exact transaction settle this exact requirement? See `SECURITY.md` for the
ordered list of checks. Every failure returns a typed `VerificationFailureCode` so the UI, the tests
and the API response can all speak about failures precisely rather than with a free-text string.

Two design notes:

- **Balance deltas, not parsed instructions.** Credit to the recipient is computed from
  `preBalances`/`postBalances` (and `pre/postTokenBalances`), not by pattern-matching transfer
  instructions. This is robust to inner instructions, CPI, and unusual-but-valid transaction shapes:
  what matters is that the recipient's balance actually went up by enough.
- **Genesis hash caching.** The cluster identity of a given RPC URL never changes at runtime, so it
  is cached per URL after the first lookup. A test-only reset is exported.

### Replay registry — `lib/gateway/store.ts`

An in-process registry of spent signatures and spent references, plus the API endpoint catalogue and
verified-payment history that the dashboard reads. `recordVerifiedPayment` is a check-and-set that
returns `false` if the signature was already burned, which is what makes two concurrent requests
carrying the same proof safe within one instance.

Its limitations are documented in `docs/KNOWN_LIMITATIONS.md` rather than papered over.

### Agent runner — `lib/agent/runner.ts`

Drives the client half of the lifecycle and emits a typed event per stage, which is what the UI
renders. It supports two signing modes — an ephemeral in-browser keypair, or a wallet adapter — and
**no third mode**. If neither signer is available, or the transaction fails, it emits
`PAYMENT_FAILED` and returns. It never fabricates a signature and never reports a confirmation that
did not happen.

### UI — `components/agent-simulator.tsx`, `app/demo`

Each visual state maps to real application state. The requirement panel renders the values the
server actually returned; the transaction panel renders the real signature or "not submitted"; the
balance is read from the agent's real public key.

## Why verification is server-side

If the client could assert "I paid", the payment would be decorative. The whole value of the design
is that the resource holder independently confirms settlement against a source of truth neither
party controls. That is also why the expected values come from a server-signed token rather than
from the request: a client that can choose the price it is verified against has not been charged.

## Request lifecycle, in code

```
GET /api/demo/market-intelligence
  └─ handlePaidDemoGet
       ├─ store.getAPIBySlug(slug)                     → price, currency, recipient, network
       ├─ [no proof] createPaymentRequirement(...)      → PaymentRequirement
       │             createHTTP402Response(...)         → payload + requirementToken
       │             build402Headers(...)               → X-Payment-*
       │             → 402
       └─ [proof]   PaymentProofSchema.safeParse        → shape
                    decodeRequirementToken              → canonical requirement (HMAC checked)
                    resource/price/recipient/network match check
                    verifySolanaPayment                 → RPC checks + burn
                    store.incrementAPIStats
                    → 200 + resource
```
