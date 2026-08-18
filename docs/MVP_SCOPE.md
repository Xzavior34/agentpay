# MVP scope

The scope was chosen so that one thing works completely rather than five things working partially.

## In scope — and built

- HTTP 402 with a machine-readable JSON body and `X-Payment-*` headers, CORS-exposed.
- Tamper-proof, stateless payment requirements (HMAC-signed tokens).
- Native SOL settlement, and Devnet USDC (SPL) settlement.
- Independent server-side verification against Solana RPC:
  cluster identity, confirmation status, signer, recipient credit, asset, exact amount,
  reference correlation, expiry, replay.
- Typed verification failure codes, surfaced in the API response and the UI.
- An agent runner with two real signing modes and **no simulated path**.
- A reviewer demo where every visual state maps to real application state.
- A developer dashboard reporting only genuinely verified payments.
- 50 automated tests, weighted towards attacks that must be refused.
- Documentation with a status against every claim.

## Deliberately out of scope

| Not built | Why |
| --- | --- |
| Mainnet | Real value demands hardening this MVP does not have. |
| Fund custody / escrow | Payments go payer → recipient directly. Custody is a regulatory and security problem, not an MVP one. |
| Multi-tenant control plane with auth | The dashboard demonstrates developer experience, not a product. |
| Durable database | The one place state is genuinely needed (replay) is called out as the top limitation rather than half-solved. |
| Trading, DeFi, tokenomics, DAO, ZK, bridges | None of it is required by the thesis. Adding it would dilute a demo that has to be checkable in two minutes. |
| A real market-data product | AgentPay is the payment layer. The payloads are labelled synthetic fixtures. |
| Conformance with an external x402 specification | Not verified against any external spec, so not claimed. `x402-solana-v1` is this project's own scheme name. |

## Definition of "shipped" for the second tranche

1. Repository public (or shared with the reviewer), building and passing tests.
   **Complete, pre-grant.**
2. A deployed URL where `/demo` runs the real lifecycle. **Milestone 5, post-grant.**
3. At least one real Devnet transaction signature, independently confirmable on Solana Explorer,
   recorded in the evidence ledger. **Milestone 2, post-grant.**

Item 1 was delivered before any funding. Items 2 and 3 are what the grant funds; see
[`../IMPLEMENTATION_PLAN.md`](../IMPLEMENTATION_PLAN.md) and
[`grant-evidence.md`](grant-evidence.md) §G–§H.
