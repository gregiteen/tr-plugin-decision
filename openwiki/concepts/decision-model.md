---
title: Decision model
description: Decision validates typed question sets, gates provider answers, and records CLI outcomes in the native SSSS ledger.
type: concept
tags: [decision, question-sets, gates, ssss]
---

# Decision model

A `choice` selects an option, a `noul` represents yes/no, and a `score` holds a numeric answer. Both provider adapters produce a `Decision` containing keyed answers. The CLI applies confidence gates and records the outcome of `run`. See the [provider client](../../src/client.mjs), [result container](../../src/decision.mjs), and [CLI handler](../../cli.mjs).

## Question sets

`decision_questions` is a structural SSSS document type. The store parses and serializes Markdown with YAML front matter and validates these fields:

- `type: decision_questions` and an `id` matching `^[a-z0-9_-]+$`.
- A non-empty `questions` map. Each question needs a supported `type` and non-empty `criteria` string. A `choice` requires at least two distinct non-blank string `options`.
- A `gates` map with finite thresholds from `0` through `1`.
- String fields `fallback` and `owner`, plus optional `record_state` (boolean) and `questions_sha256` (string).

`vault/decisions/smoke-test.md` has internal ID `smoke_test`, `system_ready` at `0.7`, and fallback `human_review`. The CLI resolves `DECISION_VAULT` first, then an existing `./vault`, then an existing `.agent/skills/total-recall/memory-vault`, and defaults to `./vault` if neither exists. Lookup by `--set` checks filenames `<vault>/decisions/<id>.md`, `./<id>.md`, and `./vault/decisions/<id>.md` in order. The ledger uses the loaded document's internal ID. `sets list` scans Markdown files in the selected vault's `decisions/` directory and skips invalid sets. See the [sample](../../vault/decisions/smoke-test.md), [extension registry](../../registry/extensions/decision.json), [store](../../src/store.mjs), and [CLI handler](../../cli.mjs).

## Gates and outcomes

The configured request path stops at the first target with at least one parsed answer. The CLI compares only the answers returned by that target against the per-key threshold, then `gates['*']`, then `0.7`. A confidence equal to the threshold passes. A provider result has `act: true` if every returned answer passes. An unanswered question does not lower the aggregate `act`. Provider-result JSON marks each requested question with `answered`, so consumers should require `answered: true` for values they use. Accessor defaults can populate unanswered entries. See the [client](../../src/client.mjs), [gate evaluation](../../src/gates.mjs), and [CLI handler](../../cli.mjs).

When provider attempts yield no usable answers and the set has a non-empty `fallback`, `run` records and returns the fallback label with `act: false` and null per-question confidence. If there is no set fallback, the provider failure exits `3` without a record. Configuration and Auth failures before the request path exit `2`. A provider result below a gate is recorded as an abstention. See [run outcomes](../operations/diagnostics.md#run-outcomes) and the [CLI handler](../../cli.mjs).

## Decision ledger

`run` writes provider answers, including abstentions, or a deterministic fallback to `<vault>/.events/decisions.jsonl`. Each `decision_made` record carries a generated `event_id` and ISO timestamp, plus `decision_id`, `model` and `act`. The store appends through the host's `PluginStateStore` using the generated event ID as the idempotency key. Inline runs use `decision_id: inline`. See the [event store](../../src/store.mjs) and [host adapter](../../src/ssss-store.mjs).

Provider rows carry `cost_usd`, `latency_ms`, `input_tokens`, `endpoint_used`, `state_hash` and gate `evaluations`. Fallback rows carry `model: deterministic-fallback`, `endpoint_used: fallback`, `act: false`, the fallback label and zero cost, latency and input tokens. The SHA-256 state hash sorts object keys recursively and preserves array order. Although the question-set validator accepts `record_state`, the CLI's event builders persist the hash without the raw state. `decision log` reads in ledger order and returns the first matching entries up to `--limit` (default `100`), with optional `--set` and `--since`. See the [event builders and reader](../../src/store.mjs) and [CLI handler](../../cli.mjs).

## Connection receipts

The host can read the `connections` runtime module separately from `decision status`. It reads the tail of up to 25 rows from each eligible project `vault` and brain `memory-vault` ledger with a sibling `.ssss` marker. The newest qualifying receipt sets `connected` for a provider row with a model and HTTPS endpoint, or `failed` with `request-failed` for a deterministic fallback. With no qualifying receipt, status is `unknown`. A row needs `type: decision_made`, a parseable timestamp, a non-empty decision ID, and boolean `act`. The module reads ledger data without using Auth or calling a provider. See the [connection reporter](../../src/connections.mjs) and [connection tests](../../test/connections.test.mjs).
