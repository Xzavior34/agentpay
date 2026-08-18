# Solution

AgentPay makes a single API request payable, and makes the payment verifiable by the party that
matters — the one holding the resource.

## The lifecycle

```
AGENT ──GET──► GATEWAY
                 │  402 Payment Required
                 │  { amount, currency, mint, network, recipient,
                 │    reference, expiresAt, requirementToken }
                 ▼
AGENT builds a Solana transfer: exact amount → named recipient,
      with the per-request reference key attached
                 │
                 ▼
        SOLANA DEVNET ──► confirmed signature
                 │
AGENT ──GET──► GATEWAY   X-Payment-Proof: <signature>
                 │       X-Payment-Proof-Details: {"requirementToken": "..."}
                 │
                 │  VERIFIER (server-side, independent):
                 │   · genesis hash == devnet?      cross-cluster substitution
                 │   · confirmed or finalized?      unconfirmed payments
                 │   · recipient credited?          wrong destination
                 │   · correct mint?                wrong asset
                 │   · amount >= required?          underpayment, to the base unit
                 │   · reference present?           unrelated payment replayed
                 │   · not expired?                 stale pricing
                 │   · signature unspent?           replay
                 ▼
              200 OK + protected resource
```

## The two ideas that make it work

**1. The server owns the terms, cryptographically.**

The 402 and the verification are separate HTTP requests, so the requirement has to survive a round
trip through an untrusted client. AgentPay returns an HMAC-signed copy of the requirement it issued.
The client echoes it back; the server re-derives the canonical expected payment from it. The client
can read the token but cannot change one byte — so it cannot choose the price it is verified
against. A client that can negotiate its own terms has not been charged.

**2. The payment is bound to the request.**

Every 402 issues a fresh reference public key, which the agent must attach to the transfer
instruction as a read-only account. The verifier requires it to appear in the transaction. Without
this, any payment of the right size to the right address — including someone else's, or an old one
of your own — could be presented against any request. This is the difference between "a payment
happened" and "this request was paid for".

## What a reviewer can check in two minutes

- `curl` the endpoint: real 402, real headers, no payload.
- Run the demo: real transaction, clickable on Solana Explorer.
- Re-send the same proof: rejected, `SIGNATURE_REPLAYED`.
- Edit the price inside the token and re-send: rejected, `403`.
- Check the dashboard before paying: all zeros, nothing seeded.
