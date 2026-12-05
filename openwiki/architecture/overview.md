---
type: architecture
title: Architecture Overview
description: The high-level architecture of the Decision plugin, including target resolution, the provider client, gates and the ledger store.
tags: [architecture, API, decision-making]
sources:
  - id: openwiki-source-6e6e0516c7e2cc93dd718b69
    resource: repo://cli.mjs
  - id: openwiki-source-23775c3de52f3ab95a13cb8b
    resource: repo://README.md
  - id: openwiki-source-d37be9122ad5139329023edd
    resource: repo://src/client.mjs
  - id: openwiki-source-177fb2895d7cc400c3313823
    resource: repo://src/decision.mjs
  - id: openwiki-source-98d6aa7a30f970132c400ab2
    resource: repo://src/gates.mjs
  - id: openwiki-source-761d6a17e0ddbd8a252914ff
    resource: repo://src/ssss-store.mjs
  - id: openwiki-source-311fe7b79104413c3108535c
    resource: repo://src/store.mjs
generated: { by: "openwiki/0.7.3", at: "2026-11-13T04:00:51.841Z" }
verified:
  - by: openwiki/0.7.3
    at: 2026-11-13T04:00:51.841Z
---

## Overview

`tr-plugin-decision` (version `0.4.5`) is a white-label Total Recall plugin that returns *typed* answers (a choice, a yes/no `noul`, or a numeric `score`) from a decision model on the OpenAI Decisions API or OpenRouter, applies confidence gates, falls back deterministically when no provider target can answer, and records every outcome as a native SSSS decision event.

`cli.mjs` is the only entrypoint; it composes these modules:

1. **CLI handler** ([cli.mjs](../../cli.mjs)): argument parsing, vault resolution, question-set loading, orchestration, output and exit codes.
2. **Target and credential resolution** ([src/config.mjs](../../src/config.mjs)): turns options, saved config and the AI Models `decision/default` profile into an ordered list of provider targets and looks credentials up in Auth. See [Client and target resolution](client.md).
3. **Provider client** ([src/client.mjs](../../src/client.mjs)): request shaping, HTTP transport with timeout, response translation and credit-failure reporting.
4. **Failure catalogue** ([src/failures.mjs](../../src/failures.mjs)): `DecisionFailure` with stable codes ([Failure Codes](../operations/failure-codes.md)).
5. **Gate evaluator** ([src/gates.mjs](../../src/gates.mjs)): per-question confidence thresholds that decide whether to act or abstain.
6. **Question-set store** ([src/store.mjs](../../src/store.mjs), [src/ssss-store.mjs](../../src/ssss-store.mjs)): validation, parsing and serialization of `decision_questions` documents plus the append-only ledger.

[src/decision.mjs](../../src/decision.mjs) holds the `Decision` result container the client builds and the CLI, gates and ledger read. [src/connections.mjs](../../src/connections.mjs) is a read-only runtime module for the host Settings page. `decision compose` is a thin proxy into the host API (`POST /api/ui-chunks/compose`), not a local component.

## Main Components

### Provider client (`src/client.mjs`)

- `requestConfiguredDecision` walks the ordered targets from `resolveConfigs` and returns the first `Decision` a provider answers. `requestDecision` is the programmatic wrapper (no `model` means the same chain).
- `openrouter` POSTs `{ model, state, questions }` to `https://openrouter.ai/api/alpha/decisions`; on a bad body or status 404/405/410/502 it retries once on `https://openrouter.ai/api/v1/systemone` when that shares the origin.
- `openai` POSTs `{ model, input, questions }` to `https://api.openai.com/v1/decisions`, mapping questions to `predicate`/`choice`/`score` shapes.
- Any other provider is rejected; decisions never run on Anthropic or Google. Each attempt uses an `AbortController` with `timeoutMs` (default 30000) and `redirect: 'error'`.
- `normalizeQuestions` and `toOpenAiQuestions` shape questions; `extractAnswers` and `fromOpenAiAnswers` are strict: an unrecognised type, missing key, refusal, prose or an option never offered yields *no* answer for that question.
- Credit-exhaustion failures are reported through AI Models ([Credit Alerts](../operations/credit-alerts.md)).

### Decision container (`src/decision.mjs`)

`Decision` wraps `{ answers, usage, model, ... }` and exposes `choice(key)`, `score(key)`, `noul(key)`, `probability(key)` and `confidence(key)` (default `1.0` when absent), plus `modelVersion`, `latencyMs`, `cost`, `endpointUsed` and `inputTokens`.

### Gate evaluator (`src/gates.mjs`)

`applyGates(decision, gates)` compares each answered question's confidence with `gates[key]`, else `gates['*']`, else `0.7`, and returns `{ ok, act, evaluations }`. `act` is true only when every answered question passes.

### Question-set store (`src/store.mjs`, `src/ssss-store.mjs`)

`validateQuestionSet` enforces the `decision_questions` contract (see [Decision Model](../concepts/decision-model.md)). `recordDecisionEvent` appends a `decision_made` record with a generated `event_id` and timestamp to `<vault>/.events/decisions.jsonl`, rejecting rows missing `decision_id`, `model` or `act`; `readDecisionEvents` filters by `set`, `since` and `limit` (default 100). `providerDecisionEvent` and `fallbackDecisionEvent` build the two row shapes. `hashState` is a recursive, key-sorted SHA-256 of the state.

`src/ssss-store.mjs` binds the host's `PluginStateStore` from `src/core/plugin-state-store.mjs`. It tries, in order, `TR_PACKAGE_ROOT`, a resolvable `total-recall-brain` dependency, a sibling `total-recall` checkout and the working directory, accepts only a package named `total-recall-brain`, and throws at import when none is found.

## Component relationships

```text
cli.mjs -> src/config.mjs (resolveConfigs, credentials) -> ai-models profile / Auth
cli.mjs -> src/client.mjs (requestConfiguredDecision) -> provider -> src/decision.mjs
cli.mjs -> src/gates.mjs (applyGates)
cli.mjs -> src/store.mjs (loadQuestionSet, recordDecisionEvent) -> src/ssss-store.mjs -> .events/decisions.jsonl
cli.mjs -> host dashboard API (compose)
```

The store never calls a provider; the client never touches the vault.

## Decision flow

1. `run` parses options. `--set <id>` loads and validates a question set; otherwise `--questions` supplies inline JSON or a file; `--state` defaults to `{}`. Bad input fails with `question_set_missing`, `questions_json_invalid`, `state_json_invalid`, `questions_invalid` or `state_invalid` (exit 1).
2. `requestConfiguredDecision` resolves targets and credentials, then tries each target in order.
3. If a `Decision` returns, `applyGates` evaluates it and a provider row is appended to the ledger.
4. If no target answered and the set declares `fallback`, a fallback row is appended and the run reports `outcome: fallback` (exit 4). Without a fallback the run fails `provider_failed` (exit 3).
5. A ledger write failure raises `ledger_write_failed`.

Exit codes: `0` success, `1` usage error, `2` not configured or any other thrown failure, `3` provider failure with no fallback, `4` abstained or fallback applied. Inspect `act` and `outcome`, not only the exit status.

## Extension points and configuration

- **Provider.** `DECISION_PROVIDERS` is `['openai', 'openrouter']`; adding one means extending `requestTarget`, `targetConfig` and the question and answer translation.
- **Question sets.** Plain `decision_questions` documents under `vault/decisions/<set-id>.md`; `decision sets validate` checks them.
- **Model routing.** The ordered primary and fallback targets live in the AI Models `decision/default` profile, not in this plugin.
- **Credentials.** Auth only; see [Client and target resolution](client.md).
- **Environment.** `DECISION_MODEL`, `DECISION_PROVIDER`, `DECISION_ENDPOINT`, `DECISION_TIMEOUT`, `DECISION_VAULT`, `TOTAL_RECALL_BIN`, and host-injected `TR_PLUGIN_CONFIG`, `TR_PLUGIN_ID` and `TR_PACKAGE_ROOT`.

## Failure semantics

The plugin fails toward abstention rather than a confident default. Setup failures (no profile, no credential, Auth unavailable, invalid config) exit `2` and, when no target was attempted, no provider request is made. A provider error, timeout or unparseable body from every target produces no `Decision`; with a set-level `fallback` the CLI records the fallback row and exits `4`, otherwise exits `3`. A valid response whose confidences miss the gates exits `4` and is labelled `abstained`.
