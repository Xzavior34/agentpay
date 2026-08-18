# Demo — reviewer instructions

Everything below happens on **Solana Devnet**. Devnet SOL has no monetary value, and no real funds
are involved at any point.

There is **no simulation mode**. If the payment cannot be made, the demo reports a failure and the
resource stays locked.

> **Pre-grant note.** There is no hosted deployment yet — deployment is Milestone 5. Run the demo
> locally with the instructions in *"Running it locally"* below. Where this document says "the
> deployed application", read "your local instance" until a live URL exists.

---

## The 90-second version

1. Open the application and go to **`/demo`** (locally, `http://localhost:3000/demo`).
2. Leave the mode selector on **Agent Keypair**. The page has generated an ephemeral Devnet keypair
   in your browser; its public key is shown in the status bar and links to Solana Explorer.
3. Click **Devnet airdrop**. Wait for `Funding successful — balance verified on-chain`. The balance
   shown is read back from the chain, not assumed from the airdrop call.
4. Click **Run Real Devnet Payment**.
5. Watch the event timeline:
   - `HTTP 402 Payment Required` — the server refuses and states its terms.
   - `Payment requirements parsed` — including the per-request reference key.
   - `Constructing Solana transaction` → `Submitting transaction` → `Transaction confirmed on-chain`.
   - `Server verified the payment` — the server fetched the transaction itself.
   - `HTTP 200 — resource unlocked`.
6. In the right-hand panel:
   - **Overview** shows `PAYMENT VERIFIED ✓ / HTTP 200 ✓ / RESOURCE UNLOCKED ✓` and the signature.
   - **402 Requirement** shows exactly what the server returned.
   - **Solana Tx** shows network, asset, mint, amount, recipient, signature, status.
   - **Payload** shows the protected JSON that was locked a moment ago.
7. Click **View on Solana Explorer** and confirm on Devnet that the transaction exists, succeeded,
   and credited the recipient address shown in the requirement.

## Things worth checking, if you have another minute

**The resource really was locked.** In a terminal:

```bash
curl -i https://<deployment>/api/demo/market-intelligence
```

You get `402`, the `X-Payment-*` headers, and no payload.

**Replay is rejected.** Run the demo, then re-send the same proof:

```bash
curl -i https://<deployment>/api/demo/market-intelligence \
  -H "X-Payment-Proof: <the signature from the demo>" \
  -H 'X-Payment-Proof-Details: {"requirementToken":"<the token from the 402>"}'
```

The first call returns `200`; the second returns `402` with `"code": "SIGNATURE_REPLAYED"`.

**The price cannot be negotiated by the client.** Decode the `requirementToken` (it is
base64url JSON), lower the price, re-encode, and present it. The server returns `403` — the HMAC no
longer matches.

**Verification is not a rubber stamp.** Present a well-formed but unrelated signature with a valid
token. The server returns `402` with `TX_NOT_FOUND`, `RECIPIENT_MISMATCH` or `REFERENCE_MISMATCH`
depending on what you present.

**The dashboard is not decorated.** Visit `/dashboard` before running the demo: every counter reads
zero. There is no seeded traffic.

## Browser-wallet mode

Switch the selector to **Browser Wallet** and connect Phantom or Solflare from the navigation bar,
with the wallet set to Devnet. The flow is identical except that step 4 opens a wallet approval
prompt instead of signing with the ephemeral key.

*Status: the wallet-adapter integration is wired through `signTransaction` and is exercised by the
same code path as agent mode, but it has not been verified end-to-end against a real Phantom or
Solflare extension. Treat agent-keypair mode as the demonstrated path.*

## Running it locally instead

```bash
npm install
cp .env.example .env.local
# set PAYMENT_REQUIREMENT_SECRET (openssl rand -base64 48)
npm run dev
open http://localhost:3000/demo
```

To drive the whole lifecycle headlessly, including a real transaction:

```bash
npm run build && npm start &
RUN_LIVE_DEVNET_TESTS=true AGENTPAY_BASE_URL=http://localhost:3000 \
  npx vitest run tests/live-devnet.test.ts
```

That test prints the network, agent address, signature, slot, verification result and explorer URL.

## Troubleshooting

| Symptom | Cause | What to do |
| --- | --- | --- |
| `Devnet airdrop failed` | The public faucet is rate limited. This is normal and frequent. | Wait a minute and retry, or fund the displayed agent address from <https://faucet.solana.com>, then press run. |
| `Solana transaction failed: … insufficient` | Agent wallet has no SOL, or not enough for the payment plus fees. | Fund it and retry. |
| `TX_NOT_CONFIRMED` | Confirmation was slower than the RPC round trip. | Retry — the payment is on chain, the demo simply needs a fresh requirement. |
| `RPC_ERROR` | RPC endpoint unreachable or rate limited. | Set `NEXT_PUBLIC_SOLANA_DEVNET_RPC` to a dedicated Devnet RPC. |
| Balance shows `unavailable` | RPC blocked by the network you are on. | Same as above. |
| `WRONG_NETWORK` | The configured RPC is not serving Devnet. | Check `NEXT_PUBLIC_SOLANA_DEVNET_RPC`. |

No screenshots are included in this repository, because a screenshot proves nothing a reviewer
cannot verify better by clicking through to Solana Explorer themselves.
