---
type: project_document
title: DECISION_PLUGIN — Audit
description: What exists today for typed model decisions (TypeSafe Jev) across the reference app, the global skill and Total Recall core, and what the plugin must carry over.
timestamp: 2026-09-28T00:00:00Z
tags: [project-management, audit, total-recall, plugins, decision, jev]
---

# DECISION_PLUGIN — Audit

> **Project Prefix**: `DECISION_PLUGIN`
> **Kanban State**: 🚧 In progress
> **Author**: Claude (Opus 5.5) with Greg Iteen
> **Date**: 2026-09-28

Read from source on 2026-09-28. Planning docs may name the apps they audit; shipped plugin code may not.

## 1. Reference implementation: Dabber CRM (`moogie_crm`)

Jev is integrated, live and tested there. This plugin generalizes it.

| Piece | Where | What it does |
|---|---|---|
| Client | `decision_model.py` (668 lines) | `call()` POSTs `{model, state, questions}` to the OpenRouter Decisions API (`/api/alpha/decisions`), 10 s timeout, returns a `Decision` (answers, model version, `usage.cost`, latency, input tokens) or `None` on any failure |
| Accessors | `Decision.choice/noul/score` | typed reads; missing answers read as `""`/`0.0` |
| Key + spend | `decide()` | acting rep's OpenRouter connection first, then any other connected rep; `can_spend(0.01)` before, `record_spend(cost)` after |
| Model id | Market Intel settings `llm.decision_model` | never a literal; unset → every feature keeps its old path; set via `dabber market decision-model` |
| Question sets | 13 module constants | newsletter reply intent, copy guardrails, claim support, outlet type, same store, social promo (4 questions), signal scoring, intake email, touch outcome, buying signals, inbound email, CSV column, file type, command guard |
| Gates | helper functions | per-outcome thresholds in code (e.g. same store ≥0.95, CSV column ≥0.80, touch outcome ≥0.65; command guard falls to `ask` below 0.70) |
| Call sites | 15 across 10 modules | CLI guard, drip replies, outlet import/dedupe, touch pre-fill and signals, inbound Gmail triage, file typing, CSV import, market scoring, social collectors, newsletter reply/guardrails/fact check |
| Tests | `tests/test_jev_decisions.py` (11), `tests/test_jev_drip.py` (10), plus endpoint assertion in `test_crm_service.py` | the API is mocked; act, low-confidence and failure paths covered |
| Eval | `scripts/jev_eval.py` + `tests/jev_eval/cases.json` | live edge-case suites (negation, sarcasm, other languages) scored against expected labels |
| Skill | `.agent/skills/dabber-jev` overlay | decision-point table, key/model/test rules for that repo |

What is Dabber-specific and must not ship in the plugin: the rep-connection key store, Market Intel settings, the domain question sets and thresholds, the `HTTP-Referer`/`X-Title` values.

## 2. Global skill `typesafe-jev` (`~/.agent/skills/typesafe-jev`)

Method, API reference (`references/jev-api.md`), rules (keys, model id as config, gates in code, fallback, fan-out, small state, record decisions, mocked tests), `evals/evals.json`, a `find-decision-points` audit subagent and `scripts/jev_probe.py`.

Endpoint check (live, 2026-09-28): the global probe defaults to `POST /api/v1/systemone`, the reference app to `POST /api/alpha/decisions`. OpenRouter documents both: the Decisions API (alpha) for plain HTTP and the OpenRouter SDKs, the System One API (v1) for the TypeSafe SDK wire format. The same request to `typesafe/jev-1.13` on each returned identical answers, 358 input tokens and $0.000015. Not a bug; two valid paths.

## 3. Total Recall core

No decision-model client exists in core (`src/` has no Jev/System One code; the "decision" hits are the memory category). Plugin infrastructure this plugin can use today: `plugin install` (git/path/share/peer), plugin `cli` dispatch, generated `app_cli` (Node and Python), `ui` elements with design tokens, the secrets store (`secret get`, provider tags), SSSS events. Not yet available: plugin runtime (jobs/daemons), untrusted-plugin grants, the default plugin lock.

## 4. Second job: UI composition

This plugin is also the engine that composes sites and app screens: SSSS frontmatter documents are the state, a component catalog (installed plugins' `ui` elements) supplies the candidates, Jev picks/orders/places them and the result is a validated layout blueprint. Published prior art: json-render `experimental_composeSpec` (candidates in, validated spec out; defaults 32 elements, depth 8) and CopilotKit panel selection. The composer lives in this plugin (`decision compose`); the frontend-designer plugin supplies catalogs and renders blueprints.

## 5. Findings

1. The client, gate pattern, fallback and tests are proven in one app and portable as-is; only key resolution and settings are app-specific.
2. Question sets are data, not code: they belong in SSSS documents so apps and plugins declare them and the CLI can run them.
3. Decisions are not yet recorded as SSSS events anywhere; Dabber stores label/confidence/model in feature records. Tuning thresholds needs one queryable log.
4. Two languages are needed from day one: Node (Total Recall, Next hosts) and Python (Flask hosts like the reference app).
5. Two valid endpoints with the same wire format today (section 2); the alpha one may change.
