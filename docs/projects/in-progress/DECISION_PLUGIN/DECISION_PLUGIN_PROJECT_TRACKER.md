# DECISION_PLUGIN — Project Tracker

> **Project Prefix**: `DECISION_PLUGIN`  
> **Kanban State**: 🏗️ In Progress  
> **Author**: Greg Iteen / Antigravity  
> **Date**: 2026-09-28  

---

## ⏳ Phase 1: Client & Core Primitives
Goal: Pure Node ESM client for TypeSafe Jev via OpenRouter with zero external dependencies.

- [x] Audit Dabber CRM working Jev implementation ([`decision_model.py`](file:///Users/greg/Github/moogie_crm/decision_model.py))
- [ ] Implement `src/client.mjs` (fetch, timeout, cost calculation, error boundary)
- [ ] Implement `src/decision.mjs` (`choice`, `noul`, `score` typed accessors)
- [ ] Write unit tests in `test/client.test.mjs` with mock responses

## ⏳ Phase 2: SSSS Schema & Event Persistence
Goal: Standard SSSS records for decision and layout tracking.

- [ ] Create `registry/extensions/decision.json`
- [ ] Implement `src/store.mjs` for logging decisions to `vault/decisions/`
- [ ] Validate schema compliance with SSSS CLI

## ⏳ Phase 3: Composable CLI Verbs
Goal: CLI interface for operator and agent execution.

- [ ] Implement `cli.mjs` subcommands (`status`, `test`, `run`, `compose`)
- [ ] Wire Total Recall secrets retrieval for `OPENROUTER_API_KEY`
- [ ] Connect CLI status report and help docs

## ⏳ Phase 4: Generative UI & Layout Composer
Goal: Sub-second site composition from SSSS frontmatter.

- [ ] Implement `src/composer.mjs` for component catalog evaluation
- [ ] Benchmark composition speed (verify <1 second execution)
- [ ] Add unit test with synthetic SSSS page fixtures

## ⏳ Phase 5: Verification & Gate Pass
Goal: 100% clean test suite and remote gate pass on Mac mini.

- [ ] Ship tree to Mac mini mesh node and run `npm test`
- [ ] Live probe verification (`node cli.mjs test`)
- [ ] White-label scan clean (no private paths or hardcoded secrets)

---

## Verification Log
- 2026-09-28: Scaffolding complete; project UUID assigned (`79c7d5a5-3a7a-4d9d-918e-98a95aa5fbd9`); registered in global `project-registry.json`. Audit, PRD, Architecture, Dev Plan, and Tracker created.
