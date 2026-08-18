# AGENTS.md — rules for AI agents working in this repository

Project: **AgentPay** — "APIs that AI agents can pay for."
A Solana Devnet gateway that answers HTTP 402 with machine-readable payment requirements and
verifies settlement on-chain before releasing a resource.

Read `docs/ARCHITECTURE.md` before changing anything in `lib/`.

---

## Non-negotiable

1. **Never fabricate a transaction, signature, confirmation or explorer URL.** Not in code, not in
   tests, not in documentation, not in a commit message. If a payment cannot be made, fail loudly
   and leave the resource locked. A simulated payment presented as settlement invalidates the entire
   premise of this project.

2. **Never claim something is verified unless you ran it and observed the result.** Use the status
   vocabulary — VERIFIED / INFERRED / UNTESTED / NOT APPLICABLE — and prefer UNTESTED to a
   flattering guess. An unsupported claim is a defect here, exactly like a crash.

3. **Never trust the client.** Amount, recipient, mint, network, expiry and reference come from the
   server's HMAC-signed requirement token, never from a request body or header. If you are reading a
   payment term out of client input, you have introduced a vulnerability.

4. **Never handle private keys server-side.** No environment variable, no request field, no log
   line, no UI rendering. Signing happens in the browser — ephemeral keypair or wallet adapter.

5. **No float maths on money.** Use `toBaseUnits` / `fromBaseUnits` from `lib/solana/amount.ts`.
   Both the transaction builder and the verifier must use the same function so they cannot disagree.

## Verification requirements

6. **Server-side verification is independent.** The verifier calls `getGenesisHash`,
   `getSignatureStatuses` and `getParsedTransaction` itself. Client-reported success is never read.

7. **Preserve the verification order** in `lib/solana/verifier.ts`: expiry → replay pre-check →
   cluster identity → confirmation → transaction fetch → signer → credit → reference → burn. Cheap
   local checks precede network calls, and the replay burn is a check-and-set that happens last.

8. **Compute credit from balance deltas**, not by pattern-matching parsed instructions. What matters
   is that the recipient's balance actually increased by enough.

9. **Every new rejection path needs a test.** `tests/gateway-integration.test.ts` is a list of
   attacks; add yours to it.

## Working practice

10. **Run `npm run test:all` and `npm run build` before declaring anything complete.** Both must
    pass. Never disable a lint rule, loosen an assertion, or add a type cast to make a check pass —
    if something fails, find out why first.

11. **Do not rewrite working code for style.** This repository has a working architecture. Make the
    smallest correct change.

12. **Protocol logic lives in one place.** All paid endpoints route through `handlePaidDemoGet`. Do
    not reimplement the payment decision in a route file.

13. **Mobile first.** No horizontal overflow from 360px up. Addresses and signatures must wrap.

14. **UI must show real state.** Never hardcode a value in the UI that duplicates something the
    server returns. A panel showing `0.01 USDC` while the transaction is `0.001 SOL` is
    indistinguishable from fabrication to a reviewer.

15. **Describe the project accurately.** It is a Devnet MVP and developer-infrastructure prototype.
    It is not production payment infrastructure, it has not been audited, and `x402-solana-v1` is
    this project's own scheme name — no conformance with any external specification is claimed.
