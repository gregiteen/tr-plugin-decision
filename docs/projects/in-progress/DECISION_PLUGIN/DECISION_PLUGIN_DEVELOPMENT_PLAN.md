---
type: project_document
title: DECISION_PLUGIN — Development Plan
description: Phased plan for the Total Recall decision plugin.
timestamp: 2026-09-28T00:00:00Z
tags: [project-management, development-plan, total-recall, plugins, decision, jev]
---

# DECISION_PLUGIN — Development Plan

> **Project Prefix**: `DECISION_PLUGIN`
> **Kanban State**: 🚧 In progress
> **Author**: Claude (Opus 5.5) with Greg Iteen
> **Date**: 2026-09-28

All tests and gates run on the Mac mini. Tests mock HTTP; one live probe per phase with a real key from the secrets store.

1. **Phase 1 — Core client (Node).** Port the reference client: request/response, typed accessors, timeout, `null` on failure, gates, settings schema, key resolution from the secrets store. Contract tests for every failure path. **Done when:** S1 (Node half) passes and `decision probe` answers live.
2. **Phase 2 — Question sets and records.** `decision_questions` type + validation, `decision_made` events, `decision ask`, `decision sets`, `decision log`. **Done when:** S2 and S3 pass.
3. **Phase 3 — Python client and adoption.** Generated Python client with a key-resolver hook; run the reference app's decision tests against it. **Done when:** S1 (Python half) and S4 pass. Switching the reference app over is its own change in that repo.
4. **Phase 4 — Evals and discovery.** `decision eval` on the reference suite format; `decision find` packaging the `find-decision-points` audit. **Done when:** S5 passes.
5. **Phase 5 — Composer.** `src/composer.mjs` and `decision compose`: candidates from real SSSS content, batched placement decisions within the 32k context, catalog validation, `html`/`json-render`/`ssss-app` export, deterministic fallback, `layout_blueprint` records. **Done when:** S7 passes on a real vault page and the frontend-designer plugin renders the blueprint.
6. **Phase 6 — Release.** White-label scan, manifest install check, version bump, tag, push per the repo push skill. **Done when:** S6 passes and `plugin install <git url>` works in a clean brain.
