# Grant evidence

The authoritative status ledger — every claim with a VERIFIED / INFERRED / UNTESTED / NOT APPLICABLE
status, and the command or artefact behind it — lives at
[`../grant-evidence.md`](../grant-evidence.md).

It is kept as a single file so it cannot drift out of sync with itself.

## Summary at ledger date (2026-08-18)

| Category | VERIFIED | INFERRED | UNTESTED | N/A |
| --- | --- | --- | --- | --- |
| Product | 6 | 0 | 1 | 0 |
| Solana | 9 | 1 | 3 | 1 |
| AI engineering | 3 | 0 | 1 | 0 |
| Testing | 5 | 0 | 1 | 1 |
| Deployment | 4 | 0 | 1 | 0 |
| Security | 6 | 0 | 0 | 2 |
| Documentation | 6 | 0 | 0 | 0 |

## The two blocking items

**No Devnet transaction signature is recorded anywhere in this repository, because none has been
produced.** The environment this work was performed in has no network egress to any Solana RPC host:

```
Error: 403 Forbidden: Host not in allowlist: api.devnet.solana.com.
```

Fabricating one would have been trivial and would have been fraud. Instead the live path is
implemented, opt-in and reproducible in one command, and every dependent claim is marked UNTESTED.

**No deployment exists**, so no live URL is claimed.

Both take minutes on a machine with ordinary internet access. Neither can honestly be completed
from the authoring environment, and neither has been faked to look complete.

## What is in the ledger

Nothing in this repository contains a fabricated transaction signature, explorer URL, usage
statistic, user count, testimonial, partnership or benchmark. The demo API payloads are static
fixtures and declare themselves as such in the response body (`_dataSource:
"SYNTHETIC_DEMO_FIXTURE"`).
