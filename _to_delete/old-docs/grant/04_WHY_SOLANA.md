# Why Solana

Not "because it is fast". Four specific properties, each load-bearing.

## 1. The fee floor determines whether the product exists

The price of one API call is fractions of a cent. If the network fee is comparable to or larger than
the payment, per-request payment is economically impossible and you are forced back into
subscriptions and prepaid balances — which is the problem AgentPay exists to avoid.

Solana's fees are low enough that a 0.001 SOL payment is dominated by the payment, not the fee.

## 2. Confirmation happens inside a request/response cycle

The agent must wait for settlement before it can retry. That wait sits inside an HTTP request. A
chain with multi-second block times and multi-minute practical finality forces an asynchronous,
webhook-driven design with far more moving parts. Solana's sub-second confirmations make the simple
synchronous shape viable, which is why the demo can be a single button.

## 3. Reference accounts solve request correlation natively

This is the one that genuinely could not be swapped out.

Solana lets you attach arbitrary read-only, non-signer accounts to an instruction. The runtime
ignores them; the ledger records them. AgentPay issues a fresh reference public key per 402 and
requires it in the transaction's account keys.

That gives request/payment correlation **on-chain, without a memo-parsing convention and without
trusting the client to tell the truth about which request it paid for**. On chains without this,
correlation means either parsing free-text memos (fragile, and the memo is client-controlled) or
deploying a contract per merchant (heavy for an MVP).

It is also exactly how Solana Pay does it, so this is idiomatic rather than a workaround.

## 4. SPL tokens make the same flow work in a stablecoin

Pricing an API in a volatile asset is awkward. The identical protocol shape settles in Devnet USDC
via `transferChecked`, with the verifier matching on mint **and** owner. The gateway does not care
which; only the requirement changes.

## What Solana does not solve here

Stated for balance: Solana does not solve the replay problem (that is application state), does not
make the RPC provider trustworthy, and `confirmed` is not finality. Those are AgentPay's problems,
and they are documented in `09_SECURITY_MODEL.md` and `13_KNOWN_LIMITATIONS.md`.
