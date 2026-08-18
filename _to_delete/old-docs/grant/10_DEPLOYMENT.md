# Deployment

Full procedure, environment variables and a verification checklist to run against the deployed URL:
[`../DEPLOYMENT.md`](../DEPLOYMENT.md).

## Status

**Not deployed at the time of writing.** No live URL is claimed anywhere in this repository.

## Verified locally

| Check | Result |
| --- | --- |
| `npm run build` | ✓ Compiled successfully in 13.9s, 12/12 pages |
| `npx next start` with `NODE_ENV=production` | Serves correctly |
| `curl -i /api/demo/market-intelligence` against the production build | `402` with correct headers and signed token |
| Rejection paths against the production build | Correct status codes and failure codes |
| Build without external network access | ✓ (Inter self-hosted; no Google Fonts fetch at build time) |

## Deployment shape

Standard Next.js 15 on Vercel. No `vercel.json`, no database, no build-time network dependency. Six
API routes, all `runtime = 'nodejs'` (required — requirement tokens are signed with `node:crypto`,
unavailable on Edge) and all `dynamic = 'force-dynamic'`.

Four environment variables matter: `PAYMENT_REQUIREMENT_SECRET` (required in production),
`NEXT_PUBLIC_SOLANA_DEVNET_RPC`, `NEXT_PUBLIC_MERCHANT_WALLET`, `NEXT_PUBLIC_SOLANA_NETWORK`.

## The one check that proves a deployment is real

```bash
TOKEN=$(curl -s "$BASE/api/demo/market-intelligence" | jq -r .requirementToken)
curl -s "$BASE/api/demo/market-intelligence" \
  -H "X-Payment-Proof: 4444444444444444444444444444444444444444444444444444444444444444" \
  -H "X-Payment-Proof-Details: {\"requirementToken\":\"$TOKEN\"}" | jq .code
```

`"TX_NOT_FOUND"` means the deployed server really queried Solana and got a real answer.
`"RPC_ERROR"` means the RPC URL is wrong or unreachable from the deployment.
