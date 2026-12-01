---
type: architecture
title: Architecture Overview
description: The high-level architecture of the OpenRouter Decisions system, including the client API, decision processing, and store components.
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

`tr-plugin-decision` is a white-label Total Recall plugin that returns *typed* answers — a choice, a yes/no (`noul`), or a numeric `score` — from a remote decision model, applies confidence gates, falls back deterministically when the provider cannot answer, and records every outcome as a native SSSS decision event.

The runtime is small and layered. `cli.mjs` is the only entrypoint; it composes four focused modules:

1. **CLI handler** (`cli.mjs`) — argument parsing, configuration resolution, credential lookup, orchestration and exit codes.
2. **Provider client** (`src/client.mjs`) — request shaping, HTTP transport with timeout, and response translation for the OpenRouter and OpenAI Decisions APIs.
3. **Gate evaluator** (`src/gates.mjs`) — per-question confidence thresholds that decide whether to act or abstain.
4. **Question-set store** (`src/store.mjs`, `src/ssss-store.mjs`) — validation, serialization and parsing of `decision_questions` documents plus the append-only decision ledger.

`src/decision.mjs` is not a processor of its own: it holds the `Decision` result container that the client constructs and the CLI, gate evaluator and ledger all read. The layout/UI composition path (`decision compose`) is a thin proxy into the Total Recall host API rather than a local component.

## Main Components

### Provider client (`src/client.mjs`)

The client is pure and zero-dependency apart from `Decision`. `requestDecision(options)` is the single entrypoint and dispatches by provider:

- `openrouter` (default) POSTs to `DEFAULT_ENDPOINT` (`https://openrouter.ai/api/alpha/decisions`) with the documented body shape — `{ model, state, questions }`, no `messages`/`temperature`/`max_tokens`. A malformed body is answered with HTTP 400, so the request shape matters.
- `openai` delegates to `requestOpenAiDecision`, which POSTs `{ model, input, questions }` to `OPENAI_DECISIONS_ENDPOINT` (`https://api.openai.com/v1/decisions`) and maps the plugin's own question format onto OpenAI's `predicate`/`choice`/`score` shapes via `toOpenAiQuestions`.
- Any other provider name is rejected outright; decisions never run on Anthropic or Google.

Transport behaviour: each attempt uses an `AbortController` with `timeoutMs` (default `DEFAULT_TIMEOUT_MS` = 30000) and `redirect: 'error'`, and records latency, model, cost and token counts into the `Decision` meta. If the primary OpenRouter attempt fails with a bad body or status 404/405/410/502, and the fallback endpoint shares the origin, one retry goes to `FALLBACK_ENDPOINT` (`https://openrouter.ai/api/v1/systemone`).

`normalizeQuestions` reshapes plugin question definitions into the documented criteria shapes (`noul` → object with exactly `true`/`false`; `choice` → option-name map; `score` → ordered array lowest-first) and accepts a plain `criteria` string as `instructions`. `extractAnswers`/`fromOpenAiAnswers` do the reverse translation and are deliberately strict: an unrecognised type, a missing key, prose, truncated JSON or a refusal yields *no* answer for that question rather than a confident default, which lets the deterministic fallback run. A choice that was never offered is discarded.

### Decision container (`src/decision.mjs`)

`Decision` wraps a parsed `{ answers, usage, model, ... }` payload and exposes typed accessors — `choice(key)`, `score(key)`, `noul(key)`, `probability(key)` and `confidence(key)` — each with a caller-supplied default. `confidence` defaults to `1.0` when absent, and `probability` prefers a provider-reported probability, otherwise reconstructing it from the boolean and its confidence. It also carries run metadata: `modelVersion`, `latencyMs`, `cost`, `endpointUsed`, `inputTokens`.

### Gate evaluator (`src/gates.mjs`)

`applyGates(decision, gates)` compares each answered question's confidence against its threshold and returns `{ ok, act, evaluations }`. The threshold for a question key is `gates[key]` when present, otherwise the `gates['*']` default (0.7). `act` is true only when *every* answered question passes; a single miss makes the run abstain. Each evaluation records the value, confidence, threshold and its own `act` flag.

### Question-set store (`src/store.mjs`, `src/ssss-store.mjs`)

`validateQuestionSet` enforces the `decision_questions` contract: required `type`, `id`, `questions`, `gates`, `fallback`, `owner`; `id` matching `^[a-z0-9_-]+$`; each question typed `choice`/`noul`/`score` with a string `criteria`; `choice` questions carrying at least two distinct non-empty `options`; gate thresholds in `[0, 1]`; and optional `record_state` (boolean) and `questions_sha256` (string). `parseQuestionSet` and `serializeQuestionSet` round-trip those documents as SSSS Markdown with strict YAML frontmatter.

Persistence goes through the native host contract: `src/ssss-store.mjs` resolves `total-recall-brain`'s `src/core/plugin-state-store.mjs` (via `TR_PACKAGE_ROOT`, an installed dependency, a checkout, or the cwd) and refuses to bind anything whose package name is not `total-recall-brain`. `recordDecisionEvent` appends a `decision_made` record with a generated `event_id` and timestamp to `<vault>/.events/decisions.jsonl`, rejecting records missing `decision_id`, `model` or `act`; `readDecisionEvents` reads them back with `--set`, `--since` and `limit` filters. `providerDecisionEvent` and `fallbackDecisionEvent` are the two ledger row shapes — a provider-answered row carries the real model and `endpoint_used` (which the host connection report uses as its connected receipt), while a fallback row is marked `model: 'deterministic-fallback'`, `endpoint_used: 'fallback'`, `act: false`, zero cost and latency. `hashState` produces a recursive, key-sorted SHA-256 of the state object so the ledger can record which state produced a decision without storing raw content.

## Component relationships

The CLI is the composition root. It resolves configuration and credentials, loads a question set (or inline `--questions`), calls the provider client, feeds the returned `Decision` through the gate evaluator, and writes the resulting ledger row through the store. The store never calls the provider and the client never touches the filesystem.

<!-- openwiki: mermaid parse failed and this diagram was converted to a text fence so it does not break rendering. Fix the diagram source and restore the mermaid fence. Parser error: Heuristic: an unescaped angle bracket inside a label breaks rendering; rephrase the label. -->
```text
graph TD
    CLI["cli.mjs"] -->|resolveConfig / auth| Auth["Auth secret store"]
    CLI -->|requestDecision| Client["src/client.mjs"]
    Client -->|Decision| Container["src/decision.mjs"]
    CLI -->|applyGates| Gates["src/gates.mjs"]
    CLI -->|loadQuestionSet / recordDecisionEvent| Store["src/store.mjs"]
    Store --> Native["ssss-store.mjs -> host PluginStateStore"]
    Native --> Ledger[".events/decisions.jsonl"]
    CLI -->|compose| HostApi["Host dashboard API"]
```

## Decision flow

1. The CLI resolves provider, model, endpoint and credential name; an invalid provider, endpoint or timeout is rejected before any request.
2. Questions come from `--set <id>` (validated `decision_questions` frontmatter) or from `--questions` JSON/file; state comes from `--state` or defaults to `{}`.
3. The client posts to the provider with a timeout and translates the response into a `Decision`. Anything unrecognised counts as no answer.
4. `applyGates` evaluates per-question confidence; the run `act`s only if all gates pass.
5. The outcome is appended to the decision ledger: a provider row on success, or the fallback row when the request failed and the set declares a `fallback`.
6. Results are printed as JSON (`--json`) or text, and the exit code reports the outcome.

Exit codes are part of the contract: `0` success, `1` usage error, `2` not configured (missing model or credential), `3` provider failure with no fallback, `4` abstained or deterministic fallback applied. Callers should inspect `act` and `outcome` rather than assume an answer exists.

## Extension points and configuration

- **Provider** — `DECISION_PROVIDERS` is `['openai', 'openrouter']`; adding one means extending the dispatch in `requestDecision` plus question/answer translation.
- **Question sets** — new sets are plain `decision_questions` SSSS documents under `vault/decisions/<set-id>.md`; no code change is needed, and `decision sets validate` checks them.
- **Credentials** — the OpenRouter path reads `DECISION_MODEL_API_KEY` (or `OPENROUTER_API_KEY` when the saved credential source is `openrouter`); the OpenAI path reads a caller-named Auth key defaulting to `OPENAI_API_KEY`. Secrets come from the host Auth owner, never from configuration files.
- **Configuration** — `DECISION_MODEL`, `DECISION_PROVIDER`, `DECISION_ENDPOINT`, `DECISION_TIMEOUT`, `DECISION_VAULT` and host-injected `TR_PLUGIN_CONFIG`/`TR_PACKAGE_ROOT`. Endpoint overrides are constrained: an OpenRouter override must stay inside the configured provider, and the OpenAI provider refuses `--endpoint` entirely.

## Failure semantics

The plugin is designed to fail toward abstention rather than toward a confident default. A missing model or credential exits `2` without a request. A provider error, timeout, or unparseable body produces no `Decision`; with a set-level `fallback` the CLI records the deterministic fallback row and exits `4`, otherwise it exits `3`. A valid response whose confidences miss the gates also exits `4` and is labelled `abstained`. In all these cases `act` is false, so a consumer that checks it will not act on a guess.
