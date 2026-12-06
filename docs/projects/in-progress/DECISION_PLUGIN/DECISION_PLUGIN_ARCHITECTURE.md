---
type: project_document
title: DECISION_PLUGIN — Architecture
description: Components, data model and boundaries of the Total Recall decision plugin.
timestamp: 2026-09-30T00:00:00Z
tags: [project-management, architecture, total-recall, plugins, decision, jev]
---

# DECISION_PLUGIN — Architecture

> **Project Prefix**: `DECISION_PLUGIN`
> **Kanban State**: 🚧 In progress — corrections and acceptance pending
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

## 2026-09-30 evidence and correction scope

This reconciliation supersedes earlier readiness claims wherever they conflict. The five canonical documents remain tracked in this repository. Source inspection covered the manifest, CLI, relevant modules and tests at HEAD `a30a25d` plus the current worktree; pre-existing concurrent implementation edits were preserved. No implementation changed and no external-repository tests ran during this documentation review. An implementation checkbox means code exists, not that live behavior has been certified.

The Total Recall host owns discovery, installation and dispatch; this repository owns the capability implementation, extension declarations and functional UI. Central static previews are currently unwired; their fabricated displays must not be attributed to a working plugin runtime. No product mock, stub, placeholder, fixed success or simulated metric is an acceptable delivered capability. Synthetic fixtures remain appropriate inside tests. Missing configuration and unavailable services must report non-success explicitly.

The September handoff and showcase work are archived in Total Recall under `docs/projects/archived/consolidated-into-tr-core-plugin-split/PLUGIN_IMPLEMENTATION_CORRECTIONS/` and `PLUGIN_SHOWCASE_UI/`. Current host coordination lives in `docs/projects/in-progress/TOTAL_RECALL_LAUNCH_PLAN/`.

### Actual versus required topology

- **Current PIC-044:** src/store.mjs:183 appends decisions.jsonl directly despite tracker claim that records use the host operation path.
- **Required PIC-044:** Register owned extension primitives in the live host and persist decisions via validated SSSS operations with authorization, idempotency and audit.
- **Current PIC-045:** src/store.mjs:220 hashes state with a root-key JSON replacer, excluding nested keys absent from the root key list.
- **Required PIC-045:** Use canonical recursive serialization preserving all nested values and array ordering.
- **Current PIC-046:** src/store.mjs:141 parses one line per key and JSON values rather than general YAML, while the skill documents nested YAML question sets.
- **Required PIC-046:** Use the canonical SSSS frontmatter parser and full schema validation; reject null maps, non-finite thresholds and invalid choice options. Reconcile package/manifest version mismatch.
- **PIC-047:** The September review found a fixed-confidence host preview. Native Home acceptance uses verified CLI results. Composer, Python client and eval CLI retain their separate gates.
- **Required PIC-047:** Build UI from real question sets, decisions, gates and recorded outcomes; finish composer/Python/eval scope before claiming overall completion.

Required UI data flow: host plugin registry → plugin-owned authenticated UI → capability handler → validated SSSS operation or actual runtime/provider → result with provenance → UI. Secrets resolve server-side; the browser receives no credential values. Generic host adapters render declared UI rather than hardcoded capability-specific React demonstrations. Test fixtures must never be imported by shipped runtime modules.

## Decision CLI and provider acceptance — 2026-11-05

Keep question parsing, canonical hashing and gates in the owner. Use the configured provider and the Auth owner for credentials. Route writes through native SSSS operations with idempotency and an auditable decision event. Separate a deterministic fallback from the confidence of an observed provider response. Native Home consumes the typed result and provenance.

Resolve the host credential once through Auth. Permit the documented endpoints or the configured HTTPS endpoint. A retry may use the compatible endpoint on the same approved origin. Bind query/record access to the verified native state adapter.

- Read model and credential source from the host plugin record. Shared OpenRouter mode uses the fixed official endpoint and the existing Auth store. Preserve the dedicated key mode for compatible custom providers.

## Native Home and SSSS blocks — 2026-11-08

```
plugin.json ui.home = "home" ──► ui/home.js <tr-decision-home> (kind: panel)
                                    │ host.run(op, args)  (host adds --json)
                                    ▼
                         cli.mjs status | sets | log      (on open)
                         cli.mjs run | test | compose     (on click only)
                         cli.mjs sets validate            (on click)
plugin.json ui.design_tokens = "DESIGN.md" ──► CSS custom properties (--colors-*, --typography-*, --rounded-*, --spacing-*)
ui/chunks/<op>.md ──► scriptless SSSS blocks, panel: home, for Jev composition
```

- **Result normalisation.** `read(op, args)` returns `{phase:'ready', data}` on exit 0. On rejection it tries `JSON.parse(error.message)`; a parsed body becomes `{phase:'ready', data, exited:true}` so abstention (exit 4) and `{ok:false,error}` bodies render as themselves. Anything else is `{phase:'unavailable', error}`.
- **Outcome classes.** `decision` (provider answer, all gates met), `abstained` (provider answer, a gate missed), `fallback` (no provider answer, set fallback applied, confidence null), `failed` (`ok:false`). Logged events classify the same way from `fallback`, `endpoint_used === 'fallback'` and `act`.
- **Gate meter.** For provider evaluations the Home draws confidence against threshold. Fallback rows carry no meter because no confidence was observed.
- **Privacy.** The Home never renders `model`, `endpoint`, `vault_dir` contents beyond the path, or credential values. Provenance is "decision provider" or "set fallback".
- **Double-load guard.** `connectedCallback` sets `data-loaded` before reading, so the frame's `element.load()` call does not repeat the reads.
- **Owner dependencies.** Native Home and the chunks share the declared `home` panel. The retired module has no shared code. The manifest records `total-recall auth secret` for credential lookup while the existing composition handler sends page requests through the host.

## Registered brain targets

Decision forwards the selector to the authenticated host as `brainId`. The host owns registry resolution, credentials and access checks.

## Named workspace pages

The existing CLI handler accepts the named destination as two optional string flags and requires both with an explicit brain. It forwards them as `pageId` and `pageTitle` in the existing authenticated compose request. The host owns ID and title validation, persistence, authorization and link construction.

PW-30. Retain the contextual Decision path and reuse the authorized workspace pool and saved page store. The Creator may place explicitly ordered blocks through the host when the operator specifies an exact layout.

## Default typed decisions

The installed host resolves the plugin, reads `system/plugins/decision.md` through `readPluginRecord()`, and serializes the `configuration` field into `TR_PLUGIN_CONFIG` in `src/core/plugin-runner.mjs`. Dashboard Settings and the existing `total-recall api plugins configuration-put decision --data '{"values":{...}}'` command use the authenticated host route. The route validates manifest field types and options, persists through `patchPluginRecord()` and emits a settings event. This existing CLI writer avoids a second store or Decision command.

The Decision CLI calls the AI Models `profile get` command for the primary target only when the explicit model chain is empty. Profile storage belongs to the global AI Models plugin. The profile provider travels with its model. Credential selection uses explicit Auth names first, then the source selection or a compatible legacy key, then the provider default. Keep OpenRouter's shared credential restricted to official OpenRouter endpoints. The exported request client keeps its explicit caller contract.

When the standalone adapter discovers an installed host, resolve its exported native storage module to find the package root. Keep the package-name and file checks before binding.

## Exported Decision defaults and safe failure follow-up

Share configuration and Auth resolution between the CLI and the model-less client invocation. Keep the explicit transport dependency-free and load runtime configuration only for the default path. A caller without a model uses the selected Auth key. Constrain its fallback to the plugin-owned System One endpoint or no fallback. Use a fixed Decision-owned failure catalog for configuration, input, provider and ledger failures, keeping unexpected exceptions out of `decision run` diagnostics.

## Decision profile fallback chain

Share ordered model resolution and execution between the SDK and CLI. Resolve each target's endpoint and Auth credential before attempting it. If no request reaches a provider, report the first target's setup failure. If a credentialed request yields no answer and no later target answers, retain the provider failure and existing question-set fallback behavior. The SDK continues returning null for those failures and can report a safe reason to its caller.

## AI Models integration AIM-13

Pass the Auth credential name with the provider target and call the registered AI Models module at the shared response boundary. Pass status and the structured error code. Preserve the original provider failure when alert delivery fails.

## Partial Responses and Action Eligibility — 2026-12-06

**D-B04 decision.** Provider adapters retain valid partial answers but represent absent or invalid confidence as null. `Decision.confidence()` does not supply a positive default. Gate evaluation accepts the requested keys as well as the returned answer map, creates an explicit failed evaluation for each missing key, and fails any answer whose confidence is not a finite number in range. The CLI passes all requested question keys so aggregate `act` cannot be true when the provider omitted a requested answer or confidence.

The public response keeps partial provider values for inspection. Each missing answer has `answered: false`, null value fields and `act: false`; an answer with no confidence retains its value, reports `confidence: null`, and has `act: false`. Consumers that commit a mutation must require every mutation-critical answer to be present and eligible. No confidence is inferred from an absent field.

The shipped `skills/decision/SKILL.md` mirrors this response and consumer contract. Verification uses offline adapter fixtures and the public `decision run --json` boundary. It covers partial responses, missing choice/score confidence from both providers, and an all-present eligible result. The implementation remains within the Decision owner repository and does not change provider endpoints or request formats.
