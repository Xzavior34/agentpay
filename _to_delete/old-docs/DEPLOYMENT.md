# Deployment

AgentPay is a standard Next.js 15 App Router application with no database and no persistent
storage, so it deploys anywhere Next.js runs. Vercel is the path of least resistance.

> **Deployment status at the time of writing: NOT DEPLOYED.** No live URL is claimed anywhere in
> this repository. Once deployed, record the URL in `docs/grant-evidence.md` and set
> `NEXT_PUBLIC_GITHUB_URL` so the UI shows the repository link.

---

## Prerequisites

- A Devnet address you control, to receive demo payments.
- A Solana Devnet RPC URL. The public `https://api.devnet.solana.com` works but is aggressively rate
  limited; a free tier from Helius, QuickNode or Triton is strongly recommended for anything a
  reviewer will click.
- A secret for signing requirement tokens.

## Environment variables

Set these in the hosting provider's dashboard, for the Production environment:

| Variable | Value | Notes |
| --- | --- | --- |
| `PAYMENT_REQUIREMENT_SECRET` | `openssl rand -base64 48` | **Required.** The app throws rather than sign tokens with a weak key in production. |
| `NEXT_PUBLIC_SOLANA_NETWORK` | `solana-devnet` | |
| `NEXT_PUBLIC_SOLANA_DEVNET_RPC` | your Devnet RPC URL | Public endpoint will rate limit a demo. |
| `NEXT_PUBLIC_MERCHANT_WALLET` | your Devnet address | Must be valid base58. |
| `PAYMENT_REQUIREMENT_TTL_SECONDS` | `900` | Optional. |
| `NEXT_PUBLIC_GITHUB_URL` | your repository URL | Optional; the link is hidden when unset. |

`NEXT_PUBLIC_*` variables are inlined into the client bundle. Never put a secret behind that prefix.
`PAYMENT_REQUIREMENT_SECRET` deliberately has no `NEXT_PUBLIC_` prefix and is only ever read on the
server.

**Never set a private key or seed phrase as an environment variable.** AgentPay has no variable for
one and no code that would read it. If a deployment guide ever tells you otherwise, it is not this
one.

## Deploying to Vercel

```bash
npm i -g vercel
vercel login
vercel link

vercel env add PAYMENT_REQUIREMENT_SECRET production
vercel env add NEXT_PUBLIC_SOLANA_NETWORK production
vercel env add NEXT_PUBLIC_SOLANA_DEVNET_RPC production
vercel env add NEXT_PUBLIC_MERCHANT_WALLET production

vercel --prod
```

Or connect the Git repository in the Vercel dashboard, add the variables under
*Settings → Environment Variables*, and push.

No `vercel.json` is required: the framework preset detects Next.js, and all runtime configuration
already lives in the route files.

### Runtime notes

- Every API route declares `export const runtime = 'nodejs'`. This is required — requirement tokens
  are signed with `node:crypto`, which is not available on the Edge runtime.
- Every API route declares `export const dynamic = 'force-dynamic'`, and the dashboard pages do too,
  so they read live state rather than a build-time snapshot.
- The build has no external network dependency. Inter is self-hosted via
  `@fontsource-variable/inter` rather than fetched from Google Fonts at build time, so a network
  blip cannot fail a deploy.

## Deployment verification checklist

Run these against the deployed URL, not against localhost. A local pass does not imply a production
pass — the two differ in environment variables, runtime and RPC egress.

```bash
BASE=https://<your-deployment>

# 1. The gateway refuses, with machine-readable terms
curl -i "$BASE/api/demo/market-intelligence" | head -20
#    expect: HTTP/1.1 402, X-Payment-Required: true, X-Payment-Requirement-Token present

# 2. The recipient is the one you configured
curl -sI "$BASE/api/demo/market-intelligence" | grep -i x-payment-recipient

# 3. Verification really reaches Solana (not a stub, not a cached answer)
TOKEN=$(curl -s "$BASE/api/demo/market-intelligence" | jq -r .requirementToken)
curl -s "$BASE/api/demo/market-intelligence" \
  -H "X-Payment-Proof: $(python3 -c 'print("4"*64)')" \
  -H "X-Payment-Proof-Details: {\"requirementToken\":\"$TOKEN\"}" | jq .code
#    expect: "TX_NOT_FOUND"  ← proves the server queried the chain and got a real answer.
#    "RPC_ERROR" means your RPC URL is wrong or unreachable from the deployment.

# 4. Nothing is fabricated in the dashboard
curl -s "$BASE/api/gateway/verify" | jq '.totalVerified'
#    expect: 0 before any payment settles
```

Then open `/demo` in a browser and run a real payment end to end. Confirm the resulting signature on
Solana Explorer.

## Operational limitations

- **State is per-instance and in-memory.** The replay registry, the verified-payment history and the
  dashboard counters live in the process. On a serverless platform each instance has its own, and
  they reset on every cold start. Requirement correlation is unaffected (it is stateless, via the
  signed token), but replay protection is weakened across instances. This is documented in
  `SECURITY.md` and `docs/KNOWN_LIMITATIONS.md` and must be fixed before any real-value use.
- **RPC is the hard dependency.** If the RPC endpoint is down or rate limited, verification returns
  `RPC_ERROR` and the resource stays locked. That is the correct failure direction — it fails
  closed — but it makes RPC quality a user-visible property of the demo.
- **No rate limiting.** The gateway and the faucet endpoint are both unprotected. Consider your
  provider's DDoS protections, or add rate limiting before publicising the URL widely.

## Rollback

Vercel keeps previous deployments; promote an earlier one from the dashboard. There is no database
to migrate and no on-chain state owned by the application, so rollback is unconditional.
