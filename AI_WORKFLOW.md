# AI-assisted engineering workflow

This document describes how AgentPay was actually built. It is written for the Superteam Agentic
Engineering Grant, whose whole premise is *Ideas → Prompt → Prod*, so the interesting content is not
"AI wrote code" — it is **what the AI got wrong, how that was caught, and what the human had to
decide.**

Nothing here is reconstructed or embellished. Where a claim from an earlier session could not be
confirmed, it is marked as such rather than restated.

---

## 1. Human-defined product objective

The human owner defined the product thesis and refused to let it drift:

> An API developer protects a resource with a machine-readable HTTP 402. An agent pays on Solana.
> The server independently verifies that payment before returning the resource.

Scope decisions that were the human's, not the AI's:

- **Devnet only.** No mainnet, no custody, no real value.
- **One lifecycle done properly** beats a broader product done partially. Explicitly no trading, no
  DeFi, no tokenomics, no DAO.
- **Never fake a transaction.** A simulated signature presented as settlement would invalidate the
  entire premise, so simulation was banned from the demo path outright rather than hidden behind a
  flag.
- **Recipient wallet, pricing and asset choice.**

## 2. Repository and context inspection

The second phase was deliberately read-only. Before any edit, the AI was directed to inventory the
existing codebase and classify each part as working / partial / simulated / undocumented / broken /
risky, and to report that inventory *before* changing anything.

This mattered: the repository already contained a substantial, largely sound implementation. The
instruction "do not rewrite working code unnecessarily" prevented the common failure mode where an
agent regenerates a working module and quietly loses behaviour.

What the inspection found:

| Area | State on inspection |
| --- | --- |
| 402 generation, headers, gateway routing | Working |
| Transaction construction (SOL + SPL, reference, memo) | Working |
| Verifier (recipient, mint, amount, reference, replay, expiry) | Working in outline, weak in detail |
| Agent runner | Working; the simulated-transaction fallback had already been removed |
| Test suite | 8 tests, 1 failing — asserted a price the store no longer used |
| Documentation | Present, but claimed more than the code did |

## 3. AI-assisted architecture

Two architectural problems were found by reasoning about the deployment target rather than by
running anything, and both were fixed by design changes rather than patches:

**Requirement correlation could not survive serverless.** Pending requirements were held in an
in-memory map, so the 402 request and the verification request had to land on the same instance. On
Vercel they frequently would not. The fix was to make requirements **stateless and tamper-proof**:
the server returns an HMAC-signed copy of the requirement it issued, and re-derives the canonical
expected payment from that token at verification time. The client can read it; it cannot alter one
byte of it.

**Float maths was being used on money.** `parseFloat(amount) * 10 ** decimals` is not reliably exact.
Replaced with string→`bigint` conversion in `lib/solana/amount.ts`, used by both the transaction
builder and the verifier, so the two can never disagree about what "0.001 SOL" means.

## 4. AI implementation

Work the AI carried out, in order, each phase verified before the next began:

1. Configuration hardening — validated merchant wallet, genesis hashes, explorer helpers.
2. HMAC-signed requirement tokens.
3. Verifier rewrite: cluster identity via genesis hash, confirmation-status check, signer check,
   balance-delta credit computation in exact base units, typed failure codes.
4. Check-and-set replay burn.
5. Route handler: resource/price/recipient/network binding, correct status codes.
6. Agent simulator rewritten to render only real state.
7. Test suite rewritten from 8 tests to 50.
8. Documentation.

## 5. Human review — what the AI got wrong

The honest part. These are real defects found in AI-produced or AI-inherited code during this work:

| Defect | How it would have failed | How it was caught |
| --- | --- | --- |
| Merchant wallet defaulted to `AgentPay1111111111111111111111111111111111` — not valid base58 | Every real payment would throw at `new PublicKey(recipient)`. The demo could never have worked. | Reading the config with "would this actually construct?" in mind. No test covered it. |
| `Router()` instead of `useRouter()` in the create-API page, plus a shadowing local `useRouter` | Runtime crash on that page | `tsc --noEmit` |
| Test asserted `market-intelligence` costs `0.01 USDC`; the store seeded `0.001 SOL` | A failing test that had been left failing | Running the suite before changing anything |
| Simulator's HTTP-headers and Solana-Tx panels hardcoded `0.01 USDC` and the USDC mint regardless of the actual requirement | The UI would have shown a reviewer values that did not match the transaction on Explorer — indistinguishable from fabrication | Manual read against the runtime data |
| `Buffer.from(...)` in browser-bundled transaction code | Possible runtime failure in the browser, where `Buffer` is not global | Reading the memo instruction with the client bundle in mind |
| Genesis-hash cache keyed by URL leaked between test cases | A wrong-cluster test passed for the wrong reason | The test failed, and the *reason* it failed was inspected rather than the assertion being loosened |
| Demo payload contained an invented DOI and fabricated market statistics presented as data | A reviewer could reasonably read it as fabricated evidence | Hostile self-review of every string a reviewer would see |
| `https://github.com` and `agentpay.dev` used as placeholder links | Broken links in a grant submission | Repository-wide placeholder sweep |

The pattern worth naming: **the AI's failures were overwhelmingly in the seams** — configuration
values, presentation layers, and the gap between what the UI said and what the code did. The core
algorithms it wrote were largely correct. It was consistently *over-confident in presentation*,
which is exactly the failure mode that matters most for a grant submission, because it manufactures
claims rather than bugs.

## 6. Automated testing

The suite went from 8 tests (1 failing) to **50 tests, all passing**. The design principle: stub
only the RPC boundary, so every rule above it is exercised as production code.

Tests were written to be adversarial rather than confirmatory — the integration suite is mostly a
list of attacks (rewrite the price, present a foreign token, underpay by one lamport, omit the
reference, replay, cross-cluster) with an assertion that each is refused. See `docs/TESTING_EVIDENCE.md`.

## 7. Live Solana validation

**Status: NOT YET EXECUTED — this is the first post-grant milestone.** The sandbox this hardening was performed in has no network
egress to any Solana RPC host (`403 Forbidden: Host not in allowlist: api.devnet.solana.com`).

Rather than fabricate a signature — which would have been trivial and fatal — the live path was made
reproducible and left explicitly unexecuted:

- `tests/live-devnet.test.ts`, opt-in via `RUN_LIVE_DEVNET_TESTS=true`, performing a genuine faucet →
  transfer → confirm → verify → replay-rejection cycle, and printing an evidence block.
- Every live-chain row in `docs/grant-evidence.md` marked **NOT YET EXECUTED — POST-GRANT** until that command is run, with empty evidence slots rather than plausible-looking values.

An earlier session's documentation claimed live Devnet verification had been performed. That claim
could not be confirmed, produced no recorded signature, and has been **removed** rather than
inherited.

## 8. Security review

A dedicated adversarial pass, asking only "how would a client get the resource without paying
correctly?" It produced the genesis-hash check, the signer check, the exact-integer amount
comparison, the check-and-set burn, and the resource-binding check. Written up in `SECURITY.md`,
including the attacks explicitly **not** defended against.

## 9. Documentation

Written last, from what the code does, with every claim traced to a command that was actually run.
The rule applied throughout: a documentation sentence that cannot be checked by a reviewer in under
a minute is either made checkable or deleted.

## 10. Final human verification

The human owner is responsible for, and has not delegated:

- the product thesis and scope,
- the choice of network, asset, pricing and recipient wallet,
- the decision that no simulated transaction may appear in the demo,
- running the live Devnet validation and deploying,
- the accuracy of everything submitted to the grant.

## What AI actually did, stated plainly

AI was the implementation multiplier: it wrote most of the code and most of the prose, and it found
several real design problems by reasoning about the deployment target. It also introduced or
inherited defects that would have broken the demo outright, and it consistently wanted to describe
the system as more finished than it was.

**AI did not build this independently.** Every scope decision, every "this claim is not supported by
evidence" call, and every acceptance gate was human. The most valuable instruction in the entire
process was not a feature request — it was a constraint: *do not claim anything is verified unless
you actually verified it.* Enforcing that constraint is what turned a plausible-looking demo into
one a reviewer can check.

## Tooling

- Claude (Anthropic) as the primary coding agent for this hardening pass.
- Earlier implementation sessions used other agentic coding tools; specific attribution for those
  sessions is not reliably recorded, so none is claimed.
- The grant funds are intended to cover AI coding tool subscriptions used for this work.
