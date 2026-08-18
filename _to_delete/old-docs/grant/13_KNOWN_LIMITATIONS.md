# Known limitations

The complete list, 15 entries: [`../KNOWN_LIMITATIONS.md`](../KNOWN_LIMITATIONS.md).

The five a reviewer should weigh most heavily:

1. **The replay registry is in-memory and per-instance.** It resets on restart, and on a scaled
   deployment each instance has its own — so one signature could unlock the resource once per
   instance. The check-and-set only closes the race *within* one instance. This is not
   production-grade and is not described as such anywhere.
2. **No live Devnet transaction has been produced yet.** The authoring environment has no RPC
   egress. The test exists and is one command; until it runs, every live-chain claim is UNTESTED.
3. **Not deployed.** No live URL is claimed.
4. **Browser wallet and live USDC settlement are untested** against a real extension / a real SPL
   transfer, respectively. Agent-keypair mode with native SOL is the demonstrated path.
5. **`confirmed`, not `finalized`.** Fast enough for an inline demo; not the right choice for real
   value.

Also worth stating: the protected payloads are synthetic fixtures and say so in the response body;
`x402-solana-v1` is this project's own scheme name and conformance with any external x402
specification is neither verified nor claimed; and there has been no security audit.
