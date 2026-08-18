# Security model

Full threat model, trust boundaries and hardening requirements:
[`../../SECURITY.md`](../../SECURITY.md).

## Assumption

The API client is the attacker. It controls every byte of every request and can submit any
transaction it likes. It does not control the server or the chain.

## Defended, with a test for each

| Attack | Defence |
| --- | --- |
| Claim a payment that never happened | Server fetches the transaction from RPC itself |
| Underpay | Exact integer base-unit comparison of the recipient's balance delta |
| Rewrite price / recipient / mint / network / expiry | HMAC-signed requirement token |
| Pay a different address | Credit computed only for the expected recipient |
| Wrong asset | SPL balances matched on mint **and** owner |
| Cross-cluster transaction substitution | RPC genesis hash checked against the requirement's network |
| Replay one payment across many requests | Check-and-set burn of signature and reference |
| Replay an unrelated payment of the right size | Per-request reference key required in the transaction |
| Stale requirement, stale price | Server-side expiry, before any network call |
| Token issued for a cheaper resource | Resource / price / recipient / network binding check |
| Unconfirmed or failed transaction | `confirmationStatus` and `meta.err` checks |
| Malformed proof | Zod validation before any RPC call |

## Not defended — stated plainly

- Server or secret compromise. Whoever holds `PAYMENT_REQUIREMENT_SECRET` can mint requirements.
- Denial of service. No rate limiting on the gateway or the faucet endpoint.
- A dishonest RPC provider. The genesis-hash check proves which cluster is served, not that the
  provider tells the truth about a given transaction.
- Reorganisation before finality. Verification accepts `confirmed`, not `finalized`.
- **Multi-instance replay.** The registry is an in-process `Set`. On a horizontally scaled
  deployment each instance has its own, so one signature could unlock once per instance. This is the
  largest gap between this MVP and anything deployable for real value, and it is not disguised.

## Key handling

The server holds **no wallet keys** and writes nothing to the chain. Signing happens in the browser:
either an ephemeral Devnet keypair generated in the page — never persisted, never transmitted, never
displayed — or a wallet adapter. There is no environment variable for a private key and no code that
would read one.

## Audit status

**None.** No third-party security review, no formal verification, no penetration test. `SECURITY.md`
is a description of the model as implemented, not an audit report.
