# Security

AgentPay is a **Devnet MVP and developer-infrastructure prototype**. It has **not** been audited by
any third party, and no formal verification has been performed. Do not use it to move real value.

This document describes the actual security model as implemented, and is explicit about what it does
not cover.

---

## Threat model

The attacker is assumed to be the API client: an agent, or a person driving one, who wants the
protected resource without paying for it correctly. They control every byte of every HTTP request,
including all headers, and they can submit any transaction they like to Solana.

They are assumed **not** to control the server, its environment variables, or the Solana network.

### Attacks in scope

| Attack | Defence |
| --- | --- |
| Claim a payment that never happened | The server fetches the transaction from Solana RPC itself. Client-reported success is never read. |
| Pay less than the price | Required amount comes from the server-signed requirement; credit is computed from on-chain balance deltas in exact integer base units, so a one-lamport shortfall is rejected. |
| Rewrite the price/recipient/mint in the requirement | The requirement is HMAC-signed by the server. Any modification invalidates the token (`403`). |
| Pay a different address | The verifier computes the credit to the *expected* recipient only. |
| Pay in the wrong asset | For SPL payments, only balances matching the required mint **and** owned by the required recipient are counted. |
| Present a transaction from another cluster or a private validator | The RPC endpoint's genesis hash is checked against the known hash for the requirement's network before any transaction is inspected. |
| Reuse one payment for many requests | Signatures and requirement references are burned in a check-and-set registry *before* success is returned. A second use returns `SIGNATURE_REPLAYED`. |
| Reuse an unrelated payment of the right size | Every 402 issues a unique reference public key that must appear in the transaction's account keys. |
| Sit on an old requirement and pay later at a stale price | Expiry is enforced server-side against the signed `expiresAt`, before any network call. Frontend timers are not trusted. |
| Present a token issued for a cheaper resource | The decoded requirement's `resource`, `recipient`, `price` and `network` must match the endpoint's current configuration. |
| Present an unconfirmed transaction | `confirmationStatus` must be `confirmed` or `finalized`; `processed` is rejected. |
| Present a failed transaction | Rejected on both `getSignatureStatuses().err` and `meta.err`. |
| Malformed proof payloads | Signature shape and token presence are validated with zod before any RPC call, so garbage cannot reach the network layer. |

### Attacks out of scope

- **Compromise of the server or its environment.** An attacker with `PAYMENT_REQUIREMENT_SECRET`
  can mint valid requirements.
- **Denial of service.** There is no rate limiting on the gateway or the faucet endpoint. A caller
  can force unlimited RPC lookups. See Known Limitations.
- **RPC provider trust.** Verification is only as honest as the RPC endpoint. The genesis-hash check
  proves which cluster is being served, not that the provider is truthful about a given transaction.
- **Chain reorganisation.** Verification accepts `confirmed`; a payment could in principle be rolled
  back before finalisation. For a Devnet demo this is acceptable; a production system should either
  require `finalized` or settle the resource asynchronously.
- **Multi-instance replay.** See below.

---

## Trust boundaries

```
┌── UNTRUSTED ────────────────────────────────────────────────┐
│ The agent / browser client                                  │
│  · all HTTP headers and bodies                              │
│  · the transaction signature it presents                    │
│  · the requirement token it echoes back (integrity-checked) │
└─────────────────────────────────────────────────────────────┘
                    │  HTTP
┌── TRUSTED ────────▼─────────────────────────────────────────┐
│ The AgentPay server                                         │
│  · owns PAYMENT_REQUIREMENT_SECRET                          │
│  · owns pricing, recipient, network, expiry                 │
│  · owns the spent-signature registry                        │
└─────────────────────────────────────────────────────────────┘
                    │  RPC (read-only)
┌── EXTERNAL ───────▼─────────────────────────────────────────┐
│ Solana Devnet — the source of truth for settlement          │
└─────────────────────────────────────────────────────────────┘
```

The server writes nothing to the chain and holds no keys. Its only chain interaction is reading.

---

## Payment verification

Implemented in `lib/solana/verifier.ts`, in this order. The first failure short-circuits, and no
state is mutated on any failure path:

1. **Expiry** — reject if `now > expiresAt`. No network call is made.
2. **Replay pre-check** — reject if the signature or reference is already spent.
3. **Cluster identity** — `getGenesisHash()` must match the known hash for the requirement's network.
4. **Confirmation** — `getSignatureStatuses` must return no error and `confirmed`/`finalized`.
5. **Transaction fetch** — `getParsedTransaction`; reject on missing tx or `meta.err`.
6. **Signer** — the transaction must have a signer; that signer is recorded as the sender.
7. **Credit** — net balance delta to the expected recipient (lamports for SOL, raw SPL units for
   tokens, matched on both mint and owner). Must be positive and `>=` the required base units.
8. **Reference correlation** — the requirement's reference public key must appear in the
   transaction's account keys.
9. **Burn** — `recordVerifiedPayment` is a check-and-set; if it returns false (a concurrent request
   won the race) verification fails rather than double-unlocking.

Only after step 9 succeeds does the route return `200` and the resource.

## Replay protection

Two registries, both checked before verification and written atomically at the end:

- **Spent signatures** — one transaction unlocks one resource, ever.
- **Spent references** — one 402 requirement is fulfilled once, even by a different transaction.

The check-and-set in `store.recordVerifiedPayment` closes the read-then-write race between two
concurrent requests carrying the same proof **within a single instance**.

> **Limitation, stated plainly:** this registry is an in-process `Set`. It is not durable and it is
> not shared. It resets on restart, and on a horizontally-scaled deployment each instance has its own
> copy, so the same signature could unlock the resource once per instance. This is *not*
> production-grade. A production deployment needs a shared atomic store — a Redis `SET NX` or a
> unique constraint on a database column. This is the single largest gap between this MVP and
> something deployable for real value.

## Secret handling

- The only secret is `PAYMENT_REQUIREMENT_SECRET`, the HMAC key for requirement tokens. In
  production the app refuses to sign tokens if it is unset. In development it falls back to a
  per-process random key, so restarting invalidates outstanding requirements.
- Token comparison uses `timingSafeEqual`.
- **No wallet private key is ever read, stored, logged or transmitted by the server.** The payer
  signs in the browser — either with an ephemeral keypair generated in the page (never persisted,
  never sent anywhere, Devnet only) or through a wallet adapter.
- The agent's secret key is never rendered in the UI; only the public key is displayed.
- `.gitignore` excludes all `.env*` files except the documented `.env.example`.

## Reporting a vulnerability

Open an issue, or contact the maintainer through the repository. Because this is a Devnet
prototype holding no value, there is no bug bounty.

## Production hardening requirements

Before this design could carry real value, all of the following are required:

1. Replace the in-memory replay registry with a shared atomic store.
2. Require `finalized` commitment, or release resources only after finality.
3. Rate limit the gateway and remove or gate the faucet endpoint.
4. Use a dedicated, authenticated RPC provider; consider verifying against two independent providers.
5. Persist verified payments durably for audit and reconciliation.
6. Rotate `PAYMENT_REQUIREMENT_SECRET` on a schedule, supporting overlapping key IDs.
7. Add structured logging and alerting on verification-failure codes.
8. Obtain an independent security review. None has been performed.
