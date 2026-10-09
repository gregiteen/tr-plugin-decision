---
type: project_document
title: DECISION_PLUGIN — Project Tracker
description: Task checklist for the Total Recall decision plugin.
timestamp: 2026-09-30T00:00:00Z
tags: [project-management, tracker, total-recall, plugins, decision, jev]
---

# DECISION_PLUGIN — Project Tracker

> **Project Prefix**: `DECISION_PLUGIN`
> **Kanban State**: 🚧 In progress — corrections and acceptance pending
> **Author**: Claude (Opus 5.5) with Greg Iteen
> **Date**: 2026-09-28

---

## ✅ Phase D: Discovery
- [x] [Audit](DECISION_PLUGIN_AUDIT.md) — reference app client, 15 call sites, tests, eval suite, global skill, core gaps (S)
- [x] [PRD](DECISION_PLUGIN_PRD.md) (S)
- [x] [Architecture](DECISION_PLUGIN_ARCHITECTURE.md) (S)
- [x] [Development plan](DECISION_PLUGIN_DEVELOPMENT_PLAN.md) (S)
- [x] Repo scaffold: SSSS vault + conformance test, `plugin.json`, honest CLI stub, skill, push skill, project brain (S)

## ✅ Phase 1: Core client (Node)
- [x] `core/client.mjs`: request, 10 s timeout, answers validation, `Decision` accessors, `null` on any failure (M)
- [x] Gate evaluator (`act`/abstain per outcome, `*` default) (S)
- [x] `config.schema.json`: model, endpoint, timeout_ms, cost_ceiling_usd, key_ref (S)
- [x] Default endpoint Decisions API; one retry on System One API when the default is gone (404/405/410) or malformed; record which answered (S)
- [x] Key resolution from the Total Recall secrets store (provider tag `openrouter`); never printed (S)
- [x] Contract tests: answer, low confidence, HTTP error, timeout, bad body, no model, no key (M)
- [x] `decision test` live smoke test (S)

## ⏳ Phase 2: Question sets and records — acceptance reopened 2026-09-30
- [ ] `decision_questions` full SSSS parser and validation acceptance; code exists but PIC-046 remains open (M)
- [ ] `decision_made` event through the host operation path; current direct JSONL writer and shallow state hash require PIC-044/PIC-045 corrections (M)
- [x] `registry/extensions/decision.json` declaring `decision_questions`, `decision_made`, `layout_blueprint`, `decision_eval` (S)
- [x] `decision status|run|sets list|show|validate|log`, `--json`, exit codes 0–4 (M)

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
- 2026-09-30: Earlier Phase 2 implementation report (acceptance reopened by the reconciliation below). Enhanced `validateQuestionSet` with full criteria shapes, gate threshold validation, id format and question type enforcement. `recordDecisionEvent` now validates required fields and throws on missing. `readDecisionEvents` supports `set`, `since`, `limit` filters. `hashState()` for deterministic SHA-256 of state. Registry extension updated with `decision_eval`, `decision_eval_run`, `layout_composed`, `config_properties`, `optional_fields`. CLI implemented: `status`, `run` (--state, --questions, --set), `sets list|show|validate`, `log` (--set, --since, --limit), `test`. All 27 tests pass.

## 2026-09-30 evidence and correction scope

This reconciliation supersedes earlier readiness claims wherever they conflict. The five canonical documents remain tracked in this repository. Source inspection covered the manifest, CLI, relevant modules and tests at HEAD `a30a25d` plus the current worktree; pre-existing concurrent implementation edits were preserved. No implementation changed and no external-repository tests ran during this documentation review. An implementation checkbox means code exists, not that live behavior has been certified.

The Total Recall host owns discovery, installation and dispatch; this repository owns the capability implementation, extension declarations and functional UI. Central static previews are currently unwired; their fabricated displays must not be attributed to a working plugin runtime. No product mock, stub, placeholder, fixed success or simulated metric is an acceptable delivered capability. Synthetic fixtures remain appropriate inside tests. Missing configuration and unavailable services must report non-success explicitly.

Coordination: [Total Recall correction tracker](/Users/greg/Github/total-recall/docs/projects/in-progress/PLUGIN_IMPLEMENTATION_CORRECTIONS/PLUGIN_IMPLEMENTATION_CORRECTIONS_PROJECT_TRACKER.md). Host showcase UI ownership is coordinated through the [showcase tracker](/Users/greg/Github/total-recall/docs/projects/in-progress/PLUGIN_SHOWCASE_UI/PLUGIN_SHOWCASE_UI_PROJECT_TRACKER.md); the correction tracker above is the canonical cross-repository handoff.

### Active correction work

- [ ] **PIC-044 (P1)** Register owned extension primitives in the live host and persist decisions via validated SSSS operations with authorization, idempotency and audit. Verify: Real decision produces a queryable validated event once; denied/malformed operation writes nothing; restart and replay preserve results.
- [ ] **PIC-045 (P1)** Use canonical recursive serialization preserving all nested values and array ordering. Verify: Different nested values produce different hashes; equivalent objects with reordered keys produce identical hashes; arrays retain order.
- [ ] **PIC-046 (P1)** Use the canonical SSSS frontmatter parser and full schema validation; reject null maps, non-finite thresholds and invalid choice options. Reconcile package/manifest version mismatch. Verify: Documented nested YAML round-trips unchanged; malformed maps/options/gates return validation errors without throws or persistence; package and manifest agree.
- [ ] **PIC-047 (P1)** Build UI from real question sets, decisions, gates and recorded outcomes; finish composer/Python/eval scope before claiming overall completion. Verify: Actual model response confidence and abstention render with provenance; unavailable model stays unavailable; validated blueprint contains only supplied content; mocked HTTP tests remain test-only and live probe evidence is separate.

### Final verification and release closure

- [ ] Export this exact worktree to the Mac mini and run `npm test` plus configured conformance/quality gates as bounded background jobs; retain command, revision, counts and failure evidence.
- [ ] Install in a clean brain and verify declared commands/UI and extension registration against real host dispatch and persistence.
- [ ] Walk through actual UI actions, failure/recovery, state persistence after restart and real output provenance; eliminate central fake preview dependencies.
- [ ] Record any live provider probe separately from synthetic unit tests; verify durable records and remove synthetic runtime artifacts.
- [ ] Reconcile manifest/package/docs, document rollback and packaging excludes, and check each correction only after its acceptance evidence exists.

Verification log, 2026-09-30: source/doc inventory only; no fresh external HEAD suite or live certification.
