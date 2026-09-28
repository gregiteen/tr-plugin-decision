---
type: project_document
title: DECISION_PLUGIN — Architecture
description: Components, data model and boundaries of the Total Recall decision plugin.
timestamp: 2026-09-28T00:00:00Z
tags: [project-management, architecture, total-recall, plugins, decision, jev]
---

# DECISION_PLUGIN — Architecture

> **Project Prefix**: `DECISION_PLUGIN`
> **Kanban State**: 🚧 In progress
> **Author**: Claude (Opus 5.5) with Greg Iteen
> **Date**: 2026-09-28

```mermaid
flowchart LR
  subgraph Plugin[tr-plugin-decision]
    CLI[cli.mjs: status/run/test/compose/model/sets/log/eval/find]
    Core[src/client.mjs + decision.mjs + gates.mjs + store.mjs]
    Comp[src/composer.mjs: layout blueprints]
    Gen[templates: client.py, client.mjs]
    Sets[vault: decision_questions docs]
  end
  TR[Total Recall: secrets, plugin dispatch, app cli/ui generators]
  OR[(OpenRouter Decisions API)]
  App[Host app: generated client + own key resolver]
  Vault[(App or brain SSSS vault: decision events)]
  CLI --> Core --> OR
  Core --> Vault
  TR --> CLI
  Gen --> App --> OR
  App --> Vault
  Comp --> Core
  Designer[frontend-designer plugin: catalog + rendering] --> Comp
```

## Components

- **Client (`src/client.mjs`, `src/decision.mjs`).** Zero dependencies (Node 18+ `fetch`). Build request, POST with timeout, validate `answers`, return `Decision` (typed accessors as in the reference app) or `null`. Pure except for an injected `fetch` and key resolver, so tests never hit the network.
- **Gate evaluator.** `applyGates(decision, set.gates)` → per question `{value, confidence, act: true|false}`; below gate → `act: false` (abstain). Callers run their fallback on `null` or `act: false`.
- **Composer (`src/composer.mjs`).** Input: SSSS documents (frontmatter + body sections) and a component catalog (component, props schema, slots). Candidates are built in code from content that exists; Jev chooses inclusion, order and placement in batched questions within the 32k context; the result is validated against the catalog (no unknown components, required props present, depth/size limits) and exported as `html`, `json-render` spec or `ssss-app` page. No model → deterministic template.
- **Recorder (`src/store.mjs`).** Appends a `decision_made` SSSS event through the host's operation path: set id, answers (label/confidence/probabilities), model version, cost, latency, sha256 of the state. Raw state only when the set says `record_state: true`.
- **Settings.** Plugin `config.schema.json`: `model` (string, required to enable), `endpoint` (default: Decisions API), `timeout_ms` (10000), `cost_ceiling_usd` (0.01), `key_ref` (secrets store ref, default: provider tag `openrouter`).
- **Generated clients.** `total-recall app cli`-style templates render a dependency-free Python (urllib) and Node (fetch) client into a host app, with the app's own key resolver hook (the reference app's per-user keys and spend records plug in here).
- **CLI.** Thin layer over the core; every command supports `--json`; exit 0 ok, 1 usage, 2 not configured, 3 API failure, 4 abstained.

## Data model (SSSS)

- `decision_questions` document (`vault/decisions/<set-id>.md`): frontmatter `id`, `questions` (Jev shape: `choice` criteria map, `score` ordered list, `noul` statement), `gates` (outcome → threshold, `*` default), `fallback` (text for humans), `record_state` (bool), `owner` (plugin/app id). Body: when to use it.
- `decision_made` event: as in Recorder above.
- `layout_blueprint` record (`vault/layouts/<id>.md`): source documents, catalog digest, tree, model version, latency; `layout_composed` event.
- Extension schema: `registry/extensions/decision.json` declares these types.
- `decision_eval` document: suite id, questions ref, cases `{id, state, expect}`; results appended as `decision_eval_run` events.

## Boundaries

- No text generation; no chat endpoints.
- No brand/app names or personal paths in shipped code (white-label gate).
- Keys never leave the resolver: not in events, logs, argv or errors.
- Scheduled decision jobs are declared through the plugin runtime contract once core supports it; until then callers own scheduling.

## Endpoint

Both OpenRouter endpoints accept the same body and return the same answers (verified live 2026-09-28). Default: `POST https://openrouter.ai/api/alpha/decisions`, the path OpenRouter documents for plain HTTP and the one the reference app runs in production. Because it is alpha, the client retries once on `POST https://openrouter.ai/api/v1/systemone` when the default answers 404/405/410 or returns a body without `answers`, and records which endpoint answered. `endpoint` stays configurable.
