# Solana integration

What is implemented today, and exactly what will be executed against the live chain once the first
tranche is received. The two are kept strictly separate.

---

## Part 1 — Current implementation

Everything in this section exists in the repository and is covered by tests. None of it has been
executed against the live chain — see Part 2.

### Cluster and RPC

| Setting | Value |
| --- | --- |
| Cluster | `solana-devnet` (`NEXT_PUBLIC_SOLANA_NETWORK`) |
| RPC | `NEXT_PUBLIC_SOLANA_DEVNET_RPC`, default `https://api.devnet.solana.com` |
| Commitment | `confirmed` throughout |
| Cluster identity | Verified by genesis hash, not by trusting the URL |

`lib/solana/config.ts` carries the known genesis hash for each cluster:

```
solana-devnet        EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG
solana-testnet       4uhcVJyU9pJkvQyS88uRDiswHXSCkY3zQawwpjk2NsNY
solana-mainnet-beta  5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d
```

Before inspecting any transaction the verifier calls `getGenesisHash()` and compares. An RPC that is
not serving the cluster the requirement names is refused with `WRONG_NETWORK`. This is what stops a
mainnet or private-validator transaction being presented as Devnet settlement.

### Wallet roles

| Role | Who holds the key | Notes |
| --- | --- | --- |
| **Payer / agent** | The browser | Either an ephemeral keypair generated in the page, or a wallet adapter (Phantom / Solflare). Never persisted, never transmitted, never displayed. |
| **Merchant / recipient** | Nobody, in this application | Only the public key is configured. AgentPay never spends from it. |
| **Server** | No keys at all | The server's only chain interaction is read-only RPC. |

There is no environment variable for a private key and no code that would read one. The recipient is
validated as real base58 at startup — `getMerchantWallet()` throws a descriptive error otherwise,
which is what turned a previously invalid placeholder into a loud failure instead of a silent one.

### Assets

| Asset | Mint | Decimals | Endpoint |
| --- | --- | --- | --- |
| SOL (native) | — (`11111111111111111111111111111111` sentinel) | 9 | `/api/demo/market-intelligence` (0.001), `/api/demo/ai-research` (0.005) |
| Devnet USDC | `4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDNCDU` | 6 | `/api/demo/market-intelligence-usdc` (0.01) |

Native SOL is the primary demonstration asset because it can be obtained reliably from the Devnet
faucet. Devnet USDC is supported to show the same protocol settles an SPL token, but funding it
requires a source other than the SOL faucet, so it is secondary.

### Transaction construction — `lib/solana/transaction.ts`

**Native SOL**

1. `SystemProgram.transfer(payer → recipient, lamports)`.
2. The requirement's reference public key is appended to that instruction's account list as
   **read-only, non-signer**. The System program ignores it; the ledger records it. This is the
   same technique Solana Pay uses.
3. An SPL Memo instruction carries `AgentPay:<resource>:<requirementId>`.
4. Recent blockhash fetched at `confirmed`; fee payer set to the payer.

**SPL token**

1. Derive payer and recipient associated token accounts.
2. If the recipient ATA does not exist, prepend `createAssociatedTokenAccountInstruction`.
3. `createTransferCheckedInstruction(payerATA, mint, recipientATA, payer, amount, decimals)` —
   `transferChecked` rather than `transfer` so the mint and decimals are validated on-chain.
4. Reference appended and memo added, as above.

**Amounts.** Converted by `toBaseUnits` (`lib/solana/amount.ts`): string → `bigint`, no floating
point. `0.001 SOL` becomes exactly `1000000` lamports. The verifier uses the same function, so
builder and verifier cannot disagree about what an amount means.

### Signing and submission — `lib/agent/runner.ts`

Two modes, and only two:

- **Ephemeral agent keypair** — `transaction.sign(keypair)` in the browser.
- **Browser wallet** — `signTransaction` via the wallet adapter.

Then `sendRawTransaction` with `skipPreflight: false`, followed by `confirmTransaction` against a
fresh blockhash and `lastValidBlockHeight`. If confirmation returns an error, the run fails.

If neither signer is available, the runner emits `PAYMENT_FAILED` and returns. **There is no third
path.** No code in this repository constructs a signature locally or reports a confirmation that did
not occur.

### Server-side verification — `lib/solana/verifier.ts`

Ordered, short-circuiting, and mutating no state on any failure path:

| # | Check | Failure code |
| --- | --- | --- |
| 1 | Requirement not expired (no network call) | `REQUIREMENT_EXPIRED` |
| 2 | Signature and reference not already spent | `SIGNATURE_REPLAYED` / `REFERENCE_REPLAYED` |
| 3 | RPC genesis hash matches the requirement's cluster | `WRONG_NETWORK` |
| 4 | `getSignatureStatuses` — exists, no error, `confirmed` or `finalized` | `TX_NOT_FOUND` / `TX_FAILED` / `TX_NOT_CONFIRMED` |
| 5 | `getParsedTransaction` retrieved, `meta.err` null | `TX_NOT_FOUND` / `TX_FAILED` |
| 6 | A signer exists; recorded as the sender | `SENDER_NOT_SIGNER` |
| 7 | Net credit to the expected recipient ≥ required base units | `RECIPIENT_MISMATCH` / `MINT_MISMATCH` / `AMOUNT_INSUFFICIENT` |
| 8 | Requirement's reference present in the transaction's account keys | `REFERENCE_MISMATCH` |
| 9 | Check-and-set burn of signature and reference | `SIGNATURE_REPLAYED` |

**Credit is computed from balance deltas**, not by pattern-matching instructions: `preBalances` /
`postBalances` for SOL, and `pre`/`postTokenBalances` matched on both mint and owner for SPL. What
matters is that the recipient's balance actually increased by enough — which is robust to inner
instructions, CPI and unusual-but-valid transaction shapes.

### Explorer evidence

`getExplorerTxUrl` and `getExplorerAddressUrl` build cluster-correct URLs
(`?cluster=devnet`). The UI links every signature and the agent address. **No example, sample or
placeholder signature exists anywhere in this repository** — the UI shows "not submitted" until a
real one exists.

---

## Part 2 — Post-grant live validation

**Status: NOT YET EXECUTED.** This is Milestone 2 in
[`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md), the first work the funding enables.

The procedure is already written as an opt-in automated test, so it is one command rather than a
manual ritual:

```bash
RUN_LIVE_DEVNET_TESTS=true npx vitest run tests/live-devnet.test.ts
```

### Steps, in order

1. **Fund the Devnet wallet.** Request an airdrop for a freshly generated ephemeral agent, then
   re-read the balance on-chain and assert it increased. A faucet call that returns success is not
   treated as funding — the balance is.
2. **Generate a payment requirement.** Server-side, for `market-intelligence`, 0.001 SOL, with a
   fresh reference public key and a 15-minute expiry.
3. **Receive HTTP 402.** (Second test, over the wire.) Assert status, headers and body.
4. **Construct the payment transaction.** Native SOL transfer, reference attached, memo added,
   recent blockhash, fee payer set.
5. **Sign** with the ephemeral agent keypair.
6. **Submit** to Solana Devnet via `sendRawTransaction`.
7. **Wait for confirmation** at `confirmed` against a fresh blockhash.
8. **Capture the transaction signature.**
9. **Verify independently through RPC** using the production verifier.
10. **Verify the recipient** — credit landed on the configured merchant wallet.
11. **Verify the amount** — exactly `1000000` base units or more.
12. **Verify the asset** — native SOL.
13. **Verify the reference** — present in the transaction's account keys.
14. **Verify the cluster** — genesis hash matches Devnet.
15. **Verify the confirmation status** — `confirmed` or `finalized`.
16. **Confirm AgentPay unlocks the resource** — retry over HTTP with the proof, expect `200` and the
    payload; then replay the same proof and expect `402` with `SIGNATURE_REPLAYED`.
17. **Record the evidence** in [`docs/grant-evidence.md`](docs/grant-evidence.md) §G — only after
    independently opening the signature on Solana Explorer and confirming it exists on Devnet,
    succeeded, and credited the stated amount.

### Also scheduled post-grant

- **Browser wallet flow** against a real Phantom and Solflare extension on Devnet. If it does not
  work, the mode will be fixed or removed — not left claimed.
- **Devnet USDC settlement**, once a Devnet USDC source is arranged. If it cannot be funded
  reliably, the endpoint will be marked explicitly unsupported rather than left ambiguous.
- **Live rejection paths** — underpayment, wrong recipient, missing reference, expired requirement,
  replay — exercised against the real chain, not only the stub.

### Known risk

The public Devnet faucet is aggressively rate limited and airdrops fail routinely. Mitigations: a
dedicated Devnet RPC endpoint, and manual funding from `faucet.solana.com` before the run. A failed
airdrop is reported as a failure by both the test and the UI — never as success.

### Acceptance rule

A signature enters the evidence ledger only when it has been independently confirmed on Solana
Explorer. The verifier accepting it is necessary but not sufficient: the verifier is the thing under
test.
