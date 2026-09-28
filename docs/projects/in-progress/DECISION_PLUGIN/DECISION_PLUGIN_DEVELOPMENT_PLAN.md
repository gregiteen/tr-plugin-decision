# DECISION_PLUGIN — Development Plan

> **Project Prefix**: `DECISION_PLUGIN`  
> **Kanban State**: 🏗️ In Progress  
> **Author**: Greg Iteen / Antigravity  
> **Date**: 2026-09-28  

---

## Phase 1: Client & Core Primitives
- [ ] Port OpenRouter Decisions client to Node ESM (`src/client.mjs`).
- [ ] Implement `Decision` wrapper with `.choice()`, `.noul()`, `.score()`.
- [ ] Unit tests for client with mocked network responses.

## Phase 2: SSSS Schema & Event Persistence
- [ ] Define SSSS extension in `registry/extensions/decision.json`.
- [ ] Implement vault persistence for decision audit records.
- [ ] Verify SSSS document round-trip via `npm test`.

## Phase 3: Composable CLI Verbs
- [ ] Wire `cli.mjs` with subcommands: `status`, `test`, `run`, `compose`.
- [ ] Integrate Total Recall secrets resolution (`OPENROUTER_API_KEY`).
- [ ] Implement command exit codes (0 success, 1 failure, 2 usage).

## Phase 4: Generative UI & Layout Composer
- [ ] Implement `src/composer.mjs` for constrained component selection.
- [ ] Test layout composition on real SSSS markdown frontmatter in <1 second.
- [ ] Support export targets: `html`, `json-render`, `ssss-app`.

## Phase 5: Verification & Gate Pass
- [ ] Run full test suite on Mac mini mesh node.
- [ ] Verify live probe against OpenRouter Jev model.
- [ ] White-label scan and release readiness check.
