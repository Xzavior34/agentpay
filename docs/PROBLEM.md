# Problem

## Human-shaped billing does not fit machine-shaped consumption

Every step of the standard API commercial flow assumes a person:

- **Sign up** — a form, an email, a human identity.
- **API key** — a long-lived bearer credential, meant to be stored carefully by someone who
  understands what "carefully" means.
- **Subscription** — a monthly commitment, priced for predictable human usage.
- **Invoice** — reconciled by a person against a budget.

An autonomous agent has no identity to register, no card, and no budget cycle. Worse, the shape is
wrong: an agent might call an endpoint four times while answering one question and never again.
Charging it $49/month is nonsense in both directions — the agent overpays or the provider is
uncompensated.

## The workarounds are all bad

- **Give the agent the operator's API key.** Now a long-lived credential is inside an autonomous
  process making unpredictable calls. Blast radius is the whole account.
- **Proxy every call through a human-owned billing account.** Reintroduces the bottleneck the agent
  was supposed to remove, and the operator carries all the cost risk.
- **Make everything free and rate-limit.** Providers of genuinely expensive data will not do this.
- **Pre-negotiate a contract per provider.** Does not scale to an agent that discovers a resource at
  runtime.

## What is actually missing

There is no widely-deployed way for a server to say, in a form a program can act on:

> *"This costs 0.001. Pay here. Come back with proof."*

HTTP has reserved a status code for exactly this since HTTP/1.1 — `402 Payment Required` — and it
has sat unused for thirty years, because until recently there was no settlement layer with fees low
enough to price one API call and confirmation fast enough to sit inside a request/response cycle.

That constraint no longer holds.
