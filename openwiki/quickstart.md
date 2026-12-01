---
type: guide
title: Quickstart
description: A high-level overview of the repository and guide to the most relevant documentation pages.
tags: [intro, overview, guide]
sources:
  - id: openwiki-source-6e6e0516c7e2cc93dd718b69
    resource: repo://cli.mjs
  - id: openwiki-source-2ce721d3119927128e317e53
    resource: repo://INSTRUCTIONS.md
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
  - id: openwiki-source-4fac6d67bc4ae44403aedb90
    resource: repo://plugin.json
  - id: openwiki-source-23775c3de52f3ab95a13cb8b
    resource: repo://README.md
  - id: openwiki-source-4c0ccd92c4c37b5174bd80a9
    resource: repo://src/connections.mjs
  - id: openwiki-source-761d6a17e0ddbd8a252914ff
    resource: repo://src/ssss-store.mjs
  - id: openwiki-source-311fe7b79104413c3108535c
    resource: repo://src/store.mjs
  - id: openwiki-source-15efb624465c80e0990f0785
    resource: repo://ui/chunks/run.md
  - id: openwiki-source-430410181b8dc3a279166e42
    resource: repo://vault/decisions/smoke-test.md
generated: { by: "openwiki/0.7.3", at: "2026-11-13T04:00:51.841Z" }
verified:
  - by: openwiki/0.7.3
    at: 2026-11-13T04:00:51.841Z
---

# Quickstart

`tr-plugin-decision` is a white-label Total Recall plugin (`id: decision`, version `0.4.0`) that turns typed questions into gated decisions: it asks a remote System One decision model for a `choice`, a `noul` (yes/no) or a `score`, checks each answer against a confidence gate, falls back deterministically when the provider cannot answer, and appends every outcome to a native SSSS decision ledger.

This page is a routing map for the rest of the wiki plus the shortest path to a working install.

## Reading map

| Area | Page | What it covers |
| --- | --- | --- |
| Architecture | [Architecture](architecture.md) | Index of the architecture pages |
<!-- openwiki: broken internal link [../architecture/overview.md] file "../architecture/overview.md" does not exist. Fix the href or restore the target, then delete this comment. -->
| Architecture | [Overview](../architecture/overview.md) | Layered runtime: `cli.mjs`, provider client, gates, store/ledger |
<!-- openwiki: broken internal link [../architecture/client.md] file "../architecture/client.md" does not exist. Fix the href or restore the target, then delete this comment. -->
| Architecture | [Client](../architecture/client.md) | Provider request shaping, transport, response translation |
<!-- openwiki: broken internal link [../concepts/decision-model.md] file "../concepts/decision-model.md" does not exist. Fix the href or restore the target, then delete this comment. -->
| Concepts | [Decision Model](../concepts/decision-model.md) | Question sets, run path, gates, ledger, connection reporting |
<!-- openwiki: broken internal link [../operations/api.md] file "../operations/api.md" does not exist. Fix the href or restore the target, then delete this comment. -->
| Operations | [API Operations](../operations/api.md) | Endpoints, request/response formats, error handling |

## What the plugin owns

- A CLI command `decision` (handler `./cli.mjs`) with subcommands `status`, `run`, `sets`, `compose`, `log` and `test`.
- Typed evaluation: `choice`, `noul` and `score` questions evaluated with per-outcome confidence gates and a declarative fallback.
- Storage: `decision_questions` SSSS documents under `vault/decisions/<set-id>.md` and an append-only decision ledger at `<vault>/.events/decisions.jsonl`.
- A native Home element `tr-decision-home` (`ui/home.js`) and six portable SSSS UI blocks under `ui/chunks/`.
- Connection reporting through a `connections` runtime module (`src/connections.mjs`) that the host Settings page reads.

It owns no raw commands and reuses `total-recall auth secret`.

## Install and configure

```bash
total-recall plugin install <git URL of this repository>
```

Then set the model and credentials through the host, not through files:

- `DECISION_MODEL` (or `--model`) selects the decision model — required, otherwise `run` exits `2`.
- `DECISION_MODEL_API_KEY` supplies OpenRouter inference; `OPENAI_API_KEY` (or a caller-named credential via `--credential`) is used by the `openai` provider. Both are stored by the host Auth owner.
- `DECISION_ENDPOINT` points the OpenRouter provider at a compatible HTTPS endpoint; `DECISION_TIMEOUT` (default 30000 ms) bounds each attempt.
- `DECISION_VAULT` overrides the vault directory (otherwise `./vault`, then `.agent/skills/total-recall/memory-vault`).

`plugin.json` also exposes the same choices as configuration fields `provider` (`openrouter` default, or `openai`), `model`, `credentialSource` and `credential`.

## Common commands

```bash
npx total-recall decision status        # Show configuration and status
npx total-recall decision run           # Run a decision with --state, --questions, or --set
npx total-recall decision sets list     # List question sets in vault
npx total-recall decision sets show <id> # Show details of a question set
npx total-recall decision sets validate # Validate question set documents
npx total-recall decision log           # View decision event log
npx total-recall decision test          # Live smoke test
```

Add `--json` for structured results. The write path is `decision run --set <id>` (or inline `--questions`); `decision compose --plugin decision --intent "..."` uses Jev to pick SSSS blocks for a dashboard page:

```bash
total-recall decision compose --plugin decision --intent "Summarize release verification" \
  --brain global --page release-verification --title "Release verification" --json
```

## Interpreting results

Exit codes are part of the contract, and two distinct outcomes share one code:

- `0` — the decision passed every gate (`act` is true).
- `1` — usage error (bad arguments, unknown set, invalid question set).
- `2` — not configured (no model, no credential, unknown subcommand).
- `3` — the provider request failed and no fallback was configured.
- `4` — a recorded abstention (a gate failed) or a deterministic fallback was applied.

Always inspect `act` and `outcome` in the JSON result instead of trusting the exit status alone; a consumer that checks `act` will never act on a guess. `decision status` reports the model, endpoint, vault, set count and whether the credential is listed in Auth (unavailable Auth metadata is reported distinctly from a missing key), while `decision log` reads the ledger back with `--set`, `--since` and `--limit`.

## Development

```bash
npm test              # Run all tests (node --test test/*.test.mjs)
node cli.mjs          # Direct CLI invocation
npm run validate      # ssss conformance check for the engine
```

<!-- openwiki: broken internal link [../architecture/overview.md] file "../architecture/overview.md" does not exist. Fix the href or restore the target, then delete this comment. -->
<!-- openwiki: broken internal link [../concepts/decision-model.md] file "../concepts/decision-model.md" does not exist. Fix the href or restore the target, then delete this comment. -->
Source tests cover canonical question parsing, recursive state hashing and native SSSS decision records; provider and consumer acceptance is tracked under `docs/projects/`. See [Architecture Overview](../architecture/overview.md) for module responsibilities and [Decision Model](../concepts/decision-model.md) for the full run path.
