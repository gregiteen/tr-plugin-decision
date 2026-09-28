---
type: project_document
title: DECISION_PLUGIN — Project Tracker
description: Task checklist for the Total Recall decision plugin.
timestamp: 2026-09-28T00:00:00Z
tags: [project-management, tracker, total-recall, plugins, decision, jev]
---

# DECISION_PLUGIN — Project Tracker

> **Project Prefix**: `DECISION_PLUGIN`
> **Kanban State**: 🚧 In progress
> **Author**: Claude (Opus 5.5) with Greg Iteen
> **Date**: 2026-09-28

---

## ✅ Phase D: Discovery
- [x] [Audit](DECISION_PLUGIN_AUDIT.md) — reference app client, 15 call sites, tests, eval suite, global skill, core gaps (S)
- [x] [PRD](DECISION_PLUGIN_PRD.md) (S)
- [x] [Architecture](DECISION_PLUGIN_ARCHITECTURE.md) (S)
- [x] [Development plan](DECISION_PLUGIN_DEVELOPMENT_PLAN.md) (S)
- [x] Repo scaffold: SSSS vault + conformance test, `plugin.json`, honest CLI stub, skill, push skill, project brain (S)

## ⏳ Phase 1: Core client (Node)
- [ ] `core/client.mjs`: request, 10 s timeout, answers validation, `Decision` accessors, `null` on any failure (M)
- [ ] Gate evaluator (`act`/abstain per outcome, `*` default) (S)
- [ ] `config.schema.json`: model, endpoint, timeout_ms, cost_ceiling_usd, key_ref (S)
- [ ] Default endpoint Decisions API; one retry on System One API when the default is gone (404/405/410) or malformed; record which answered (S)
- [ ] Key resolution from the Total Recall secrets store (provider tag `openrouter`); never printed (S)
- [ ] Contract tests: answer, low confidence, HTTP error, timeout, bad body, no model, no key (M)
- [ ] `decision test` live smoke test (S)

## ⏳ Phase 2: Question sets and records
- [ ] `decision_questions` SSSS type + validation (criteria shapes, gates, owner) (M)
- [ ] `decision_made` event through the host operation path; state hash, no raw state by default (M)
- [ ] `registry/extensions/decision.json` declaring `decision_questions`, `decision_made`, `layout_blueprint`, `decision_eval` (S)
- [ ] `decision status|run|sets list|show|validate|log`, `--json`, exit codes 0–4 (M)

## ⏳ Phase 3: Python client and adoption
- [ ] Generated dependency-free Python client with key-resolver hook (M)
- [ ] Reference app decision tests pass against it (S4) (M)

## ⏳ Phase 4: Evals and discovery
- [ ] `decision eval` over the reference `cases.json` format; agreement per suite (M)
- [ ] `decision find` from the `find-decision-points` audit (S)
- [x] Endpoint check: both `/api/alpha/decisions` and `/api/v1/systemone` answer identically (live, 2026-09-28); no drift to fix (S)

## ⏳ Phase 5: Composer
- [ ] `src/composer.mjs`: candidates from real SSSS content, batched placement decisions within 32k context, catalog validation (M)
- [ ] `decision compose --from --catalog --target html|json-render|ssss-app`, `layout_blueprint` record + event (M)
- [ ] Deterministic template fallback with no model (S)
- [ ] Benchmark on a real vault page: valid blueprint, under 1 s live (S7) (S)

## ⏳ Phase 6: Release
- [ ] White-label scan, manifest install check, version, tag, push (S)

---

## Verification Log
- 2026-09-28: Scaffolded (project id `79c7d5a5-3a7a-4d9d-918e-98a95aa5fbd9`). Two sessions wrote the discovery docs in parallel; merged into this set, composer kept in this plugin.
