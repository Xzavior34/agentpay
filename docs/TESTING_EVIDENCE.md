# Testing

All results below are the real output of the commands shown, run on **2026-08-18** against
Node.js v22.22.2 with Vitest 3.2.7. Nothing in this file is aspirational: if a check has not been
run, it says so. Stage: **pre-grant** — no live-chain evidence exists yet.

---

## Commands

| Command | What it runs |
| --- | --- |
| `npm run test:all` | typecheck + lint + unit + integration (the gate before any claim of completeness) |
| `npm run test:unit` | requirement generation, token signing, verifier, balance |
| `npm run test:integration` | the real route handler over HTTP semantics |
| `npm run test:live` | opt-in live Devnet test — spends real Devnet SOL |
| `npm run typecheck` | `tsc --noEmit`, strict mode |
| `npm run lint` | ESLint (Next core-web-vitals + TypeScript) |
| `npm run build` | Next.js production build |

The live Devnet test is excluded from `npm test` and `npm run test:all` on purpose: it depends on
the public Devnet faucet, which is rate limited, and CI must not fail because a faucet was busy.

## Test strategy

Three layers, each answering a different question:

1. **Unit** — is each rule correct in isolation? Amount maths, token signing, expiry boundaries,
   and every individual verifier rejection path, against a stubbed RPC so they are deterministic
   and offline.
2. **Integration** — does the real route handler enforce those rules over real HTTP semantics?
   These call the actual exported `GET` with real `NextRequest` objects and assert on status codes,
   headers and bodies. Only the RPC boundary is stubbed.
3. **Live Devnet** — does it work against the real chain? Opt-in, spends real Devnet SOL.

The stub replaces `Connection` only. Requirement generation, HMAC signing and verification, token
decoding, resource binding, amount comparison, reference correlation and the replay registry are all
the production code paths.

## Results — unit

```
$ npm run test:unit
```

### `tests/requirements.test.ts` — requirement generation and amount maths

- ✓ payment requirement generation > produces a complete, machine-readable SOL requirement
- ✓ payment requirement generation > uses the Devnet USDC mint and 6 decimals for USDC
- ✓ payment requirement generation > issues a reference that is a usable Solana public key, unique per request
- ✓ payment requirement generation > rejects an invalid recipient and a non-positive amount
- ✓ payment requirement generation > honours a custom TTL
- ✓ HTTP 402 response shape > carries the requirement, a signed token and client instructions
- ✓ HTTP 402 response shape > exposes every X-Payment-* header to browser clients
- ✓ base unit conversion > converts without floating point drift
- ✓ base unit conversion > round-trips
- ✓ base unit conversion > rejects malformed amounts

### `tests/requirement-token.test.ts` — tamper resistance

- ✓ signed requirement tokens > round-trips an issued requirement exactly
- ✓ signed requirement tokens > rejects a token whose payload was tampered with
- ✓ signed requirement tokens > rejects a forged signature, a bad version and structural garbage

### `tests/verifier.test.ts` — every verification rule

- ✓ happy path > accepts a confirmed transfer of the exact amount carrying the reference
- ✓ happy path > accepts an overpayment
- ✓ happy path > accepts an SPL USDC transfer of the exact raw amount
- ✓ rejection paths > rejects an expired requirement before touching the network
- ✓ rejection paths > treats the expiry boundary deterministically
- ✓ rejection paths > rejects a transaction from a different cluster
- ✓ rejection paths > rejects a signature that is not on chain
- ✓ rejection paths > rejects a transaction that failed on chain
- ✓ rejection paths > rejects a transaction that is only processed
- ✓ rejection paths > rejects payment to the wrong recipient
- ✓ rejection paths > rejects an underpayment by a single lamport
- ✓ rejection paths > rejects a transfer of the wrong mint
- ✓ rejection paths > rejects a payment that does not carry the reference
- ✓ rejection paths > rejects a payment carrying a different requirement reference
- ✓ rejection paths > rejects a transaction with no signer
- ✓ replay protection > accepts a signature once and rejects every later use
- ✓ replay protection > rejects a different signature reusing an already fulfilled reference
- ✓ replay protection > does not burn the signature when verification fails

### `tests/balance.test.ts` — balance lookup regression guard

- ✓ balance lookups query the address they are given > getSolBalance queries the supplied public key and nothing else
- ✓ balance lookups query the address they are given > getSolBalance converts lamports to SOL exactly
- ✓ balance lookups query the address they are given > getTokenBalance derives the ATA of the supplied owner
- ✓ balance lookups query the address they are given > getTokenBalance reports zero rather than throwing when no token account exists

## Results — integration

```
$ npm run test:integration
```

- ✓ unpaid request > returns HTTP 402 with machine-readable requirements and headers
- ✓ unpaid request > never leaks the protected payload in the 402 body
- ✓ paid request > returns HTTP 200 and the resource after a verified payment
- ✓ paid request > rejects a replayed proof on the second request
- ✓ malformed and hostile proofs > rejects a proof with no details header
- ✓ malformed and hostile proofs > rejects non-JSON details
- ✓ malformed and hostile proofs > rejects a signature that is not base58 of the right length
- ✓ malformed and hostile proofs > rejects a requirement token that was not signed by this server
- ✓ malformed and hostile proofs > rejects a client-inflated discount: a token whose price was rewritten
- ✓ malformed and hostile proofs > rejects a validly signed token issued for a different resource
- ✓ malformed and hostile proofs > rejects a validly signed but expired token
- ✓ malformed and hostile proofs > rejects an underpayment and keeps the resource locked
- ✓ malformed and hostile proofs > rejects a payment sent to a different recipient
- ✓ malformed and hostile proofs > rejects an unrelated payment that omits this request reference
- ✓ malformed and hostile proofs > rejects a transaction from the wrong cluster

## Summary

```
$ npx vitest run
Test Files  5 passed | 1 skipped (6)
     Tests  50 passed | 2 skipped (52)
```

The 2 skipped are the live Devnet tests. They are reported as **skipped**, never as passed.

```
$ npx tsc --noEmit
(no output, exit 0)

$ npx eslint
(no output, exit 0)

$ npm run build
✓ Compiled successfully
✓ Generating static pages (12/12)
```

## Live Devnet test — NOT YET EXECUTED (post-grant)

`tests/live-devnet.test.ts` covers:

1. faucet → verify balance on-chain,
2. build, sign and submit a real transfer with the reference attached,
3. confirm it,
4. verify it through the production verifier,
5. assert a second use is rejected as `SIGNATURE_REPLAYED`,
6. and, when `AGENTPAY_BASE_URL` is set, the same thing over real HTTP against a running server.

**It has not been executed.** This is deliberate at the pre-grant stage: the live validation is the
first funded milestone (Milestone 2 in `../IMPLEMENTATION_PLAN.md`).

Separately, the environment this repository was hardened in has no network egress to any Solana RPC
host, so it could not have been run here in any case:

```
Error: 403 Forbidden: Host not in allowlist: api.devnet.solana.com.
```

This is an environment restriction, not a code failure. To run it on a machine with normal internet
access:

```bash
# verifier against the real chain
RUN_LIVE_DEVNET_TESTS=true npx vitest run tests/live-devnet.test.ts

# full HTTP lifecycle against a running server
npm run build && npm start &
RUN_LIVE_DEVNET_TESTS=true AGENTPAY_BASE_URL=http://localhost:3000 \
  npx vitest run tests/live-devnet.test.ts
```

The test prints a JSON block containing the network, agent address, recipient, amount, reference,
signature, slot, block time, verification result and explorer URL — ready to paste into
`docs/grant-evidence.md`.

Until that has been run, every live-Devnet row in the evidence ledger is marked
**NOT YET EXECUTED — POST-GRANT**, never PASS. A skipped test is not a passing test.

## Not covered by automated tests

Stated so a reviewer does not have to infer it:

- **Browser wallet adapter** (Phantom / Solflare). Wired and type-checked; not exercised against a
  real extension. Scheduled post-grant.
- **Devnet USDC settlement end-to-end.** The SPL verification path is unit tested with realistic
  `pre/postTokenBalances` fixtures, but no live USDC transfer has been performed, because Devnet
  USDC cannot be obtained from the SOL faucet. Scheduled post-grant.
- **UI rendering.** No component or visual-regression tests. Mobile layout was addressed by
  construction (wrapping, `break-all`, no fixed-width tables) but not verified on real devices.
- **Concurrency across instances.** Single-instance replay races are covered by the check-and-set;
  multi-instance behaviour is a known architectural limitation, not a tested one.
- **Load and rate limiting.** No performance testing has been done, and no benchmark numbers are
  claimed anywhere in this repository.
