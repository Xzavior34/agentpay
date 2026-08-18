# AI engineering workflow

Full account, including the table of defects AI introduced or inherited:
[`../AI_WORKFLOW.md`](../AI_WORKFLOW.md).

## Shape of the process

```
HUMAN defines thesis, scope and constraints
  → AI inventories the existing repository (read-only, report before editing)
  → AI proposes architecture; HUMAN accepts or rejects
  → AI implements in phases
  → EVERY phase gated on typecheck + lint + tests actually passing
  → AI performs an adversarial security pass
  → AI writes documentation from what was run, not what was intended
  → HUMAN owns live validation, deployment and every submitted claim
```

## What AI was genuinely good at

- Finding design faults by reasoning about the deployment target: it identified that in-memory
  requirement correlation would break on serverless *before* anything was deployed, and replaced it
  with signed tokens.
- Breadth of adversarial test cases — the integration suite is essentially a list of attacks.
- Volume: the test suite went from 8 tests to 50, and the documentation set from 2 files to 20+.

## What AI was bad at, specifically

Its failures clustered in **the seams**, not the algorithms:

- The default merchant wallet was `AgentPay1111111111111111111111111111111111` — not valid base58.
  Every real payment would have thrown. No test caught it; reading the config did.
- The simulator's UI panels displayed hardcoded `0.01 USDC` regardless of the actual requirement,
  which was `0.001 SOL`. A reviewer comparing the UI to Solana Explorer would have seen a mismatch
  indistinguishable from fabrication.
- Demo payloads contained an invented DOI and fabricated market statistics presented as data.
- Placeholder links (`https://github.com`, `agentpay.dev`) shipped as if real.
- Inherited documentation asserted live Devnet verification with no recorded signature.

The pattern: **AI is over-confident in presentation.** It wrote mostly-correct algorithms and
consistently over-claimed about them. For a grant submission that is the dangerous failure mode,
because it manufactures claims rather than bugs — and claims are what a reviewer is evaluating.

## The instruction that mattered most

Not a feature request. A constraint:

> *Do not claim anything is verified unless you actually verified it.*

Enforcing it is why `12_GRANT_EVIDENCE.md` contains UNTESTED rows that would look better filled in,
and why no transaction signature appears anywhere in this repository until a real one exists.

## Human responsibility, not delegated

Product thesis and scope · network, asset, pricing and recipient · the ban on simulated transactions
in the demo · running live validation · deploying · the accuracy of the submission.

## Tooling and the grant

Claude (Anthropic) was the primary coding agent for this hardening pass. Earlier implementation
sessions used other agentic coding tools; specific attribution is not reliably recorded, so none is
claimed. The grant funds are intended to cover AI coding tool subscriptions used for this work.
