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

`tr-plugin-decision` is a white-label Total Recall plugin (`id: decision`, version `0.4.5`, [plugin.json](../plugin.json)) that turns typed questions into gated decisions: it asks a decision model on the OpenAI Decisions API or OpenRouter for a `choice`, a `noul` (yes/no) or a `score`, checks each answer against a confidence gate, falls back deterministically when no provider can answer, and appends every outcome to a native SSSS decision ledger.

This page is a routing map for the rest of the wiki plus the shortest path to a working install.

## Reading map

| Area | Page | What it covers |
| --- | --- | --- |
| Architecture | [Architecture](architecture.md) | Index of the architecture pages |
| Architecture | [Overview](architecture/overview.md) | Layered runtime: `cli.mjs`, target resolution, provider client, gates, store and ledger |
| Architecture | [Client](architecture/client.md) | `src/client.mjs`, `src/config.mjs`, `src/failures.mjs` and `auth-client.mjs` |
| Concepts | [Decision Model](concepts/decision-model.md) | Question sets, run path, gates, ledger, connection reporting |
| Operations | [API Operations](operations/api.md) | Provider endpoints, request and response formats, error handling |
| Operations | [Credit Alerts](operations/credit-alerts.md) | How exhausted provider credit is reported through AI Models |
| Operations | [Failure Codes](operations/failure-codes.md) | Stable `error_code` values and exit codes |
| Workflows | [Run a Decision](workflows/run-a-decision.md) | Validate a set, run it, read the result and the log |

## What the plugin owns

- A CLI command `decision` (handler `./cli.mjs`) with subcommands `status`, `run`, `sets`, `compose`, `log` and `test`, plus `help` ([cli.mjs:86-351](../cli.mjs)).
- Typed evaluation: `choice`, `noul` and `score` questions evaluated with per-question confidence gates and a declarative fallback.
- Storage: `decision_questions` SSSS documents under `vault/decisions/<set-id>.md` and an append-only decision ledger at `<vault>/.events/decisions.jsonl`.
- A native Home element `tr-decision-home` (`ui/home.js`) and six portable SSSS UI blocks under `ui/chunks/` (`compose`, `log`, `run`, `sets`, `status`, `test`).
- Connection reporting through the `connections` runtime module ([src/connections.mjs](../src/connections.mjs)) that the host Settings page reads.

It owns no raw commands; `plugin.json` reuses `total-recall auth secret` and `total-recall ai-models profile`.

## Install and configure

```bash
total-recall plugin install <git URL of this repository>
```

The model comes from the AI Models `decision/default` profile unless you name one explicitly:

```bash
total-recall ai-models profile set --app decision --use default --provider openrouter --model <model-id>
```

- With no explicit model, `run`, `test` and `status` read `total-recall ai-models profile get --app decision --use default --json` and try the primary target, then each fallback, in order ([src/config.mjs](../src/config.mjs)). A missing, invalid or unreadable profile fails with `profile_missing`, `profile_invalid` or `profile_unavailable` ([Failure Codes](operations/failure-codes.md)).
- An explicit model (`--model`, the saved `model` field, or `DECISION_MODEL`) bypasses the profile and uses a single target.
- Credentials live in Auth. OpenRouter reads `DECISION_MODEL_API_KEY`, then `OPENROUTER_API_KEY`; OpenAI reads `OPENAI_API_KEY`. `--credential <NAME>` or the saved `credential` field names a different Auth key.
- `DECISION_ENDPOINT` points the OpenRouter provider at an alternate HTTPS endpoint; `DECISION_TIMEOUT` (default 30000 ms, range 1 to 300000) bounds each attempt; `DECISION_PROVIDER` picks the provider when no profile target applies.
- `DECISION_VAULT` overrides the vault directory (otherwise `./vault`, then `.agent/skills/total-recall/memory-vault`, else `./vault`) ([cli.mjs:20-27](../cli.mjs)).

`plugin.json` also exposes these choices as configuration fields `provider` (`openrouter` default, or `openai`), `model`, `credentialSource` (`dedicated` or `openrouter`) and `credential`.

## Common commands

```bash
total-recall decision status                 # Configuration, profile chain, key presence
total-recall decision run --set <id> --state '{"k":"v"}'   # Run a decision (also --questions <json|file>)
total-recall decision sets list              # List question sets in the vault
total-recall decision sets show <id>         # Show one set
total-recall decision sets validate [file|id] # Validate one set, or all sets in the vault
total-recall decision log --set <id> --since <iso> --limit <n>   # Read the ledger
total-recall decision test                   # Live smoke test
total-recall decision help                   # Usage text
```

Flags `--json`, `--model`, `--endpoint`, `--timeout`, `--provider` and `--credential` apply to every subcommand; each of the last five needs a value. `decision compose --plugin decision --intent "..."` uses Jev to pick SSSS blocks for a dashboard page:

```bash
total-recall decision compose --plugin decision --intent "Summarize release verification" \
  --brain global --page release-verification --title "Release verification" --json
```

## Interpreting results

Exit codes are part of the contract, and two distinct outcomes share one code:

- `0` - the decision passed every gate (`act` is true).
- `1` - usage error (bad arguments, unknown set, invalid question set, an option missing its value).
- `2` - not configured or a setup failure (no profile, no credential, Auth unavailable, unknown subcommand, unexpected error).
- `3` - the provider request failed and no fallback was configured.
- `4` - a recorded abstention (a gate failed) or a deterministic fallback was applied.

Always inspect `act` and `outcome` in the JSON result instead of trusting the exit status alone. With `--json`, a failure prints `{ ok: false, error, error_code, diagnostic? }` ([cli.mjs:70-79](../cli.mjs)). `decision status` reports the model, provider, profile chain, endpoint, vault, set count and whether a credential is listed in Auth (unavailable Auth metadata is reported distinctly from a missing key); `decision log` reads the ledger back with `--set`, `--since` and `--limit`.

## Development

```bash
npm test              # Run all tests (see package.json)
node cli.mjs          # Direct CLI invocation
npm run validate      # ssss conformance check for the engine
```

Source tests cover canonical question parsing, recursive state hashing and native SSSS decision records; provider and consumer acceptance is tracked under `docs/projects/`. See [Architecture Overview](architecture/overview.md) for module responsibilities and [Decision Model](concepts/decision-model.md) for the full run path.
